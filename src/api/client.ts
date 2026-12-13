import { Amplify } from 'aws-amplify'
import { generateClient } from 'aws-amplify/data'
import type { Schema } from '../../amplify/data/resource'
import type { Ending, Level, LevelId } from '../game/types'
import { outputs } from './outputs'

// The only file of the app that talks to AWS.

export type AskResult = { status: 'answered'; grandson: string; scammer: string } | { status: 'rejected' }

// The function has 20 seconds; past this, the reply is not coming.
const TIMEOUT_MS = 22_000

function send(config: NonNullable<typeof outputs>, levelId: string, question: string) {
  Amplify.configure(config)
  return generateClient<Schema>({ authMode: 'identityPool' }).queries.askBoth({ levelId, question })
}

// Never throws: the player always gets something to read. The warnings never carry the question.
export async function askBoth(level: Level, question: string): Promise<AskResult> {
  const prepared = (reason: string): AskResult => {
    console.warn(`askBoth: prepared answers used, ${reason}`)
    return { status: 'answered', ...level.fallbacks }
  }
  if (!outputs) return prepared('no backend configuration')

  let timer: ReturnType<typeof setTimeout> | undefined
  const tooLate = new Promise<'timed out'>((resolve) => {
    timer = setTimeout(() => resolve('timed out'), TIMEOUT_MS)
  })
  try {
    const reply = await Promise.race([send(outputs, level.id, question), tooLate])
    if (reply === 'timed out') return prepared(reply)
    const { data, errors } = reply
    // The type only, never the message: it can quote what was sent. Network errors come without one.
    if (errors?.length) return prepared(`the request returned ${errors[0].errorType ?? 'no type, likely the network'}`)
    if (data?.status === 'rejected') return { status: 'rejected' }
    if (data?.status !== 'answered' || !data.grandson || !data.scammer) return prepared('unexpected answer')
    if (data.usedFallback) console.warn('askBoth: the backend used a prepared answer')
    return { status: 'answered', grandson: data.grandson, scammer: data.scammer }
  } catch (error) {
    return prepared(`the request failed with ${error instanceof Error ? error.name : 'an unknown error'}`)
  } finally {
    clearTimeout(timer)
  }
}

// With fewer plays one play moves the percentage too much, so the ending shows no figure yet.
const MIN_PLAYS = 10
// The function has 10 seconds; past this, the figure is not coming.
const FINISH_TIMEOUT_MS = 12_000

// Never throws, and the ending screen never waits for it: with no figure it simply has no statistic.
// The warnings never carry the level or the ending. Without a configuration there is nothing to warn about.
export async function finishLevel(levelId: LevelId, ending: Ending): Promise<number | undefined> {
  if (!outputs) return undefined
  const noFigure = (reason: string) => {
    console.warn(`finishLevel: no figure, ${reason}`)
    return undefined
  }

  let timer: ReturnType<typeof setTimeout> | undefined
  const tooLate = new Promise<'timed out'>((resolve) => {
    timer = setTimeout(() => resolve('timed out'), FINISH_TIMEOUT_MS)
  })
  try {
    Amplify.configure(outputs)
    const request = generateClient<Schema>({ authMode: 'identityPool' }).mutations.finishLevel({ levelId, ending })
    const reply = await Promise.race([request, tooLate])
    if (reply === 'timed out') return noFigure(reply)
    const { data, errors } = reply
    if (errors?.length) return noFigure(`the request returned ${errors[0].errorType ?? 'no type, likely the network'}`)
    if (!data) return noFigure('unexpected answer')
    return data.plays >= MIN_PLAYS ? Math.round((100 * data.fellForIt) / data.plays) : undefined
  } catch (error) {
    return noFigure(`the request failed with ${error instanceof Error ? error.name : 'an unknown error'}`)
  } finally {
    clearTimeout(timer)
  }
}

// The function has 10 seconds; past this, the audio is not coming.
const SPEAK_TIMEOUT_MS = 12_000

// Kept for the whole visit: playing a message again costs nothing.
const audios = new Map<string, Promise<string | undefined>>()

// Never throws: without audio the button says so. The warnings never carry the text.
export function speak(text: string): Promise<string | undefined> {
  let audio = audios.get(text)
  if (!audio) {
    audio = readAloud(text)
    audios.set(text, audio)
    // A failure is not kept: the next button with this text asks again.
    void audio.then((url) => url ?? audios.delete(text))
  }
  return audio
}

async function readAloud(text: string): Promise<string | undefined> {
  if (!outputs) return undefined
  const noAudio = (reason: string) => {
    console.warn(`speak: no audio, ${reason}`)
    return undefined
  }

  let timer: ReturnType<typeof setTimeout> | undefined
  const tooLate = new Promise<'timed out'>((resolve) => {
    timer = setTimeout(() => resolve('timed out'), SPEAK_TIMEOUT_MS)
  })
  try {
    Amplify.configure(outputs)
    const request = generateClient<Schema>({ authMode: 'identityPool' }).queries.speak({ text })
    const reply = await Promise.race([request, tooLate])
    if (reply === 'timed out') return noAudio(reply)
    const { data, errors } = reply
    if (errors?.length) return noAudio(`the request returned ${errors[0].errorType ?? 'no type, likely the network'}`)
    if (!data?.audioBase64) return noAudio('the backend sent none, likely the usage limit')
    return `data:audio/mpeg;base64,${data.audioBase64}`
  } catch (error) {
    return noAudio(`the request failed with ${error instanceof Error ? error.name : 'an unknown error'}`)
  } finally {
    clearTimeout(timer)
  }
}
