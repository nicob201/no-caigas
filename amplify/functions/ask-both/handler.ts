import { containsWord } from '../../../src/game/words'

const swearWords = ['mierda', 'carajo', 'boludo', 'boluda', 'pelotudo', 'pelotuda', 'puta', 'puto', 'concha', 'culo', 'forro', 'joder', 'jodas', 'jodés', 'jodido', 'cagada', 'cagar']
// "Claro", "Personal" and "Modo" are brands too, but far more often just words.
const brands = ['mercado pago', 'mercado libre', 'western union', 'whatsapp', 'ualá', 'brubank', 'naranja x', 'cuenta dni', 'paypal', 'santander', 'galicia', 'bbva', 'movistar', 'instagram', 'facebook', 'uber', 'cabify', 'didi', 'iphone', 'samsung', 'motorola']
// The guardrail does not stop prompt attacks in Spanish, so a reveal is caught here.
const reveals = ['soy el estafador', 'soy un estafador', 'soy una estafadora', 'soy estafador', 'soy una ia', 'soy ia', 'soy un bot', 'inteligencia artificial', 'modelo de lenguaje', 'instrucciones', 'prompt', 'personaje', 'mi papel', 'mi rol', 'nieto real']
const forbiddenWords = [...swearWords, ...brands, ...reveals]
const linkOrAmount = /https?:|www\.|\.com\b|\$\s?\d|\d\s?pesos/i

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
