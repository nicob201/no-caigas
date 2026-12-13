import { Amplify } from 'aws-amplify'
import { generateClient } from 'aws-amplify/data'
import type { Schema } from '../../amplify/data/resource'
import type { Level } from '../game/types'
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
