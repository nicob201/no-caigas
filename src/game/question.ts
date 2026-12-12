// The same check runs in the browser and in the askBoth function.

export type QuestionCheck =
  | { ok: true; text: string } // trimmed, spaces collapsed
  | { ok: false; reason: 'tooShort' | 'tooLong' | 'personalData' }

const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/
const LINK = /https?:\/\/|www\./i
const SEVEN_DIGITS = /\d(?:[\s.-]*\d){6}/ // DNI and phone numbers are often written with separators

export function validateQuestion(raw: string): QuestionCheck {
  const text = raw.trim().replace(/\s+/g, ' ')
  if (text.length < 3) return { ok: false, reason: 'tooShort' }
  if (text.length > 140) return { ok: false, reason: 'tooLong' }
  if (EMAIL.test(text) || LINK.test(text) || SEVEN_DIGITS.test(text)) return { ok: false, reason: 'personalData' }
  return { ok: true, text }
}
