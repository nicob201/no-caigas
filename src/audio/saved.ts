import { fileName } from './messages'

// The voice of the permanent version: one saved Polly file per fixed message.
const files = import.meta.glob<string>('./*.mp3', { eager: true, query: '?url', import: 'default' })

export async function savedAudio(text: string): Promise<string | undefined> {
  return files[`./${await fileName(text)}`]
}
