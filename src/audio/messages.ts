import { levels } from '../content'

// No Vite features here: scripts/generate-audio.mjs bundles this file too.

const roles = ['grandson', 'scammer'] as const

// Everything a contact says when there is no free question.
export function fixedMessages() {
  const texts = levels.flatMap((level) =>
    roles.flatMap((role) => [...level.openings[role], ...level.questions.map((q) => q.answers[role]), level.closings[role]]),
  )
  return [...new Set(texts)]
}

// The name follows the text, so a changed message has no audio until it is generated again.
export async function fileName(text: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  const hex = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 16)}.mp3`
}
