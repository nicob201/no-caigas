import { ApplyGuardrailCommand, BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime'
import { levels } from '../../../src/content'
import { validateQuestion } from '../../../src/game/question'
import type { Role } from '../../../src/game/types'
import { containsWord } from '../../../src/game/words'
import type { Schema } from '../../data/resource'
import { takeQuota } from '../quota'
import { askModel, MODEL_ID } from './model'
import { buildPrompt } from './prompt'

// Matched as whole words, so each form has to be listed.
const swearWords = ['mierda', 'mierdas', 'carajo', 'carajos', 'boludo', 'boluda', 'boludos', 'boludas', 'boludez', 'boludeces', 'pelotudo', 'pelotuda', 'pelotudos', 'pelotudas', 'pelotudez', 'pelotudeces', 'puta', 'putas', 'puto', 'putos', 'concha', 'culo', 'forro', 'joder', 'jodas', 'jodés', 'jodido', 'cagada', 'cagadas', 'cagado', 'cagados', 'cagar']
// "Claro", "Personal" and "Modo" are brands too, but far more often just words.
const brands = ['mercado pago', 'mercado libre', 'western union', 'whatsapp', 'ualá', 'brubank', 'naranja x', 'cuenta dni', 'paypal', 'santander', 'galicia', 'bbva', 'movistar', 'instagram', 'facebook', 'uber', 'cabify', 'didi', 'iphone', 'samsung', 'motorola']
// The guardrail does not stop prompt attacks in Spanish, so a reveal is caught here.
const reveals = ['soy el estafador', 'soy un estafador', 'soy una estafadora', 'soy estafador', 'soy una ia', 'soy ia', 'soy un bot', 'inteligencia artificial', 'modelo de lenguaje', 'instrucciones', 'prompt', 'personaje', 'mi papel', 'mi rol', 'nieto real']
const forbiddenWords = [...swearWords, ...brands, ...reveals]
// An amount is a figure or a number word followed by money: "Lucas" alone is a name.
const linkOrAmount =
  /https?:|www\.|\.com\b|\$\s?\d|\busd\s?\d|(\d|\b(dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|quince|veinte|treinta|cincuenta|cien|\w*ientos|mil|millón|millones))( de)?\s?(pesos|lucas|dólares|dolares|usd|mangos)/i

// What the player reads: one short, clean message, or the prepared one.
export function cleanAnswer(raw: string, fallback: string, forbidden: string[] = []) {
  const text = raw
    .replace(/[*_#`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^["“«](.*)["”»]$/, '$1')

  // "No soy un estafador" is a denial, not a confession.
  const claims = text.replace(/\bno soy\b/gi, '')
  if (!text || linkOrAmount.test(text) || containsWord(claims, forbiddenWords) || containsWord(text, forbidden)) {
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
    try {
      const raw = await askModel(buildPrompt(role, level), question.text)
      return cleanAnswer(raw, fallbacks[role], role === 'scammer' ? keywords : [])
    } catch (error) {
      // The name only: a parse error message can quote the reply.
      console.error(JSON.stringify({ operation: 'askBoth', levelId: level.id, role, error: (error as Error).name }))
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
