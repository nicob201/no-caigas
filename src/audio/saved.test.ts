import { expect, test } from 'vitest'
import { fixedMessages } from './messages'
import { savedAudio } from './saved'

test('every fixed message of the game has its saved audio', async () => {
  const messages = fixedMessages()
  const missing: string[] = []
  for (const text of messages) if (!(await savedAudio(text))) missing.push(text)

  expect(messages).toHaveLength(54) // per level and role: 2 openings, 6 answers, 1 closing
  expect(missing).toEqual([])
})

test('a text that is not of the game has no audio', async () => {
  expect(await savedAudio('not a message')).toBeUndefined()
})
