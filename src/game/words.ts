// Only the acute accent and the diaeresis are dropped: the ñ stays a letter of its own.
const normalize = (text: string) => {
  const words = text
    .normalize('NFD')
    .replace(/[́̈]/g, '')
    .normalize('NFC')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
  return ` ${words.join(' ')} `
}

// Whole words or phrases only, so "radiografía" does not count as "radio".
export function containsWord(text: string, words: string[]) {
  const haystack = normalize(text)
  return words.some((word) => haystack.includes(normalize(word)))
}
