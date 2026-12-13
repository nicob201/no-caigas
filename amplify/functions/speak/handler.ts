import { PollyClient, SynthesizeSpeechCommand } from '@aws-sdk/client-polly'
import type { Schema } from '../../data/resource'
import { takeQuota } from '../quota'

const polly = new PollyClient({ region: 'us-east-2' })

// Longer than any message of the game: the answers of the AI are capped at this.
const MAX_CHARACTERS = 300

// The text never goes to the log: it can be an answer to what the player typed.
export const handler: Schema['speak']['functionHandler'] = async (event) => {
  const start = Date.now()
  const { identity } = event
  const guestId = identity && 'cognitoIdentityId' in identity ? identity.cognitoIdentityId : undefined
  const { text } = event.arguments
  if (!guestId) throw new Error('not a guest')
  if (!text.trim() || text.length > MAX_CHARACTERS) throw new Error('nothing to read or too long')

  const log = (outcome: string) =>
    console.log(JSON.stringify({ operation: 'speak', outcome, characters: text.length, ms: Date.now() - start }))
  if (!(await takeQuota('speak', guestId, new Date(), text.length))) {
    log('limit reached')
    return {}
  }

  // Both numbers get the same voice, so it never hints at who is who. Every sender claims to be Tomás.
  const { AudioStream } = await polly.send(
    new SynthesizeSpeechCommand({
      Text: text,
      VoiceId: 'Miguel',
      Engine: 'standard',
      LanguageCode: 'es-US',
      OutputFormat: 'mp3',
    }),
  )
  if (!AudioStream) throw new Error('no audio from Polly')
  const audioBase64 = Buffer.from(await AudioStream.transformToByteArray()).toString('base64')
  log('read')
  return { audioBase64 }
}
