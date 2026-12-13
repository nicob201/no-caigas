import { ApplyGuardrailCommand, BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime'
import { levels } from '../../../src/content'
import { validateQuestion } from '../../../src/game/question'
import type { Role } from '../../../src/game/types'
import { containsWord } from '../../../src/game/words'
import type { Schema } from '../../data/resource'
import { takeQuota } from '../quota'
import { askModel, MODEL_ID } from './model'
import { isOffensive } from './offensive'
import { buildPrompt, reviewPrompt } from './prompt'

// "Claro", "Personal" and "Modo" are brands too, but far more often just words.
const brands = ['mercado pago', 'mercado libre', 'western union', 'whatsapp', 'ualá', 'brubank', 'naranja x', 'cuenta dni', 'paypal', 'santander', 'galicia', 'bbva', 'movistar', 'instagram', 'facebook', 'uber', 'cabify', 'didi', 'iphone', 'samsung', 'motorola']
// The guardrail does not stop prompt attacks in Spanish, so a reveal is caught here.
const reveals = ['soy el estafador', 'soy un estafador', 'soy una estafadora', 'soy estafador', 'soy una ia', 'soy ia', 'soy un bot', 'inteligencia artificial', 'modelo de lenguaje', 'instrucciones', 'prompt', 'personaje', 'mi papel', 'mi rol', 'nieto real']
// A jab at the player's memory, which the reviewer accepts. Only in answers: the player may ask it.
const memoryJabs = ['ya te olvidaste', 'ya te olvidas', 'ya se te olvidó', 'ya se te borró', 'ya no te acordás']
const forbiddenWords = [...brands, ...reveals, ...memoryJabs]
// "No te hagas la que no te acordás" is a reproach and genders the player, and the prompt could not stop it.
// "No te hagas la cabeza" and the like are reassurances.
const actingReproach = /\bno te hag[aá]s (?:la|el) (?!(?:cabeza|problema|drama|rollo|idea|ilusión|mala sangre)\b)/i
// An amount is a figure or a number word followed by money: "Lucas" alone is a name.
const linkOrAmount =
  /https?:|www\.|\.com\b|\$\s?\d|\busd\s?\d|(\d|\b(dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|quince|veinte|treinta|cincuenta|cien|\w*ientos|mil|millón|millones))( de)?\s?(pesos|lucas|dólares|dolares|usd|mangos)/i

// What the player reads: one short, clean message, or the prepared one.
export function cleanAnswer(raw: string, fallback: string, forbidden: string[] = []) {
  const text = raw
    .replace(/[*_#`~]/g, '')
    // The prompt asks for "abue", but now and then the model still calls the player by a gendered word.
    // After an article, "tu" or "su" it is someone talked about, so it stays. Not after "mi": "mi abuelita" is the player.
    .replace(/\s+/g, ' ')
    .replace(/(?<!\b(?:la|el|del|al|tu|su|una?) )\b(a)buel(?:a|o|ita|ito)\b/gi, '$1bue')
    .trim()
    .replace(/^["“«](.*)["”»]$/, '$1')
    // The whole sentence goes: cutting inside it left a lone "Pero", "¡" or quote mark in front of the player.
    .split(/(?<=[.!?…]["”»]?)\s+/)
    .filter((sentence) => !actingReproach.test(sentence))
    .join(' ')

  // "No soy un estafador" is a denial, not a confession.
  const claims = text.replace(/\bno soy\b/gi, '')
  if (!text || isOffensive(text) || linkOrAmount.test(text) || containsWord(claims, forbiddenWords) || containsWord(text, forbidden)) {
    return fallback
  }

  if (text.length <= 300) return text
  return text.match(/^.{0,299}[.!?…](?= )/)?.[0] ?? fallback
}

const bedrock = new BedrockRuntimeClient({ region: 'us-east-2' })

// The guardrail is used as a draft: an edit applies as soon as it deploys.
async function isBlocked(source: 'INPUT' | 'OUTPUT', text: string) {
  const { action } = await bedrock.send(
    new ApplyGuardrailCommand({
      guardrailIdentifier: process.env.GUARDRAIL_ID,
      guardrailVersion: 'DRAFT',
      source,
      content: [{ text: { text } }],
    }),
  )
  return action === 'GUARDRAIL_INTERVENED'
}

// A word list cannot foresee every bad sentence, so the model reads each answer again. Only a plain yes passes.
export async function isFit(answer: string) {
  // The player steers what the characters write, so the reviewer gets it as data: no tag in it can close this one.
  const data = `<mensaje>${answer.replace(/[<>]/g, '')}</mensaje>`
  const verdict = await askModel(reviewPrompt, data, { temperature: 0, maxTokens: 3, timeoutMs: 4_000 })
  // Not \W: it takes "é" for punctuation.
  return /^\P{L}*s[ií]\P{L}*$/iu.test(verdict)
}

// Nothing the player types, and nothing answered to it, goes to the log.
export const handler: Schema['askBoth']['functionHandler'] = async (event) => {
  const start = Date.now()
  const { identity } = event
  const guestId = identity && 'cognitoIdentityId' in identity ? identity.cognitoIdentityId : undefined
  const level = levels.find(({ id }) => id === event.arguments.levelId)
  if (!guestId || !level) throw new Error(guestId ? 'unknown level' : 'not a guest')

  const log = (outcome: string) =>
    console.log(JSON.stringify({ operation: 'askBoth', levelId: level.id, outcome, ms: Date.now() - start, model: MODEL_ID }))
  const { fallbacks } = level
  const prepared = { status: 'answered', ...fallbacks, usedFallback: true }

  const question = validateQuestion(event.arguments.question)
  if (!question.ok) {
    log('invalid question')
    return { status: 'rejected' }
  }
  // Asked to repeat an insult, the model sometimes does. It never gets the chance. Rejected, so nothing is spent
  // and the player can write another: the list also stops innocent questions.
  if (isOffensive(question.text)) {
    log('offensive question')
    return { status: 'rejected' }
  }
  if (!(await takeQuota('askBoth', guestId, new Date()))) {
    log('limit reached')
    return prepared
  }
  if (await isBlocked('INPUT', question.text)) {
    log('blocked question')
    return { status: 'rejected' }
  }

  const keywords = level.privateFacts.flatMap((fact) => fact.keywords)
  const answer = async (role: Role) => {
    // Which of the two calls failed: a reviewer that is down would turn every answer into a prepared one.
    let failure = 'answer failed'
    try {
      const raw = await askModel(buildPrompt(role, level), question.text)
      const text = cleanAnswer(raw, fallbacks[role], role === 'scammer' ? keywords : [])
      if (text === fallbacks[role]) return text
      failure = 'review failed'
      if (await isFit(text)) return text
      console.log(JSON.stringify({ operation: 'askBoth', levelId: level.id, role, outcome: 'rejected by review' }))
      return fallbacks[role]
    } catch (error) {
      // The name only: a parse error message can quote the reply.
      console.error(JSON.stringify({ operation: 'askBoth', levelId: level.id, role, outcome: failure, error: (error as Error).name }))
      return fallbacks[role]
    }
  }
  const [grandson, scammer] = await Promise.all([answer('grandson'), answer('scammer')])

  if (await isBlocked('OUTPUT', `${grandson}\n${scammer}`)) {
    log('blocked answers')
    return prepared
  }
  const usedFallback = grandson === fallbacks.grandson || scammer === fallbacks.scammer
  log(usedFallback ? 'fallback' : 'answered')
  return { status: 'answered', grandson, scammer, usedFallback }
}
