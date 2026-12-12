import { expect, test } from 'vitest'
import { containsWord } from './words'

test('finds a word or phrase ignoring case, accents and punctuation', () => {
  expect(containsWord('¡La RADIO, abue!', ['radio'])).toBe(true)
  expect(containsWord('Se nos quemo la salsa', ['quemó'])).toBe(true)
  expect(containsWord('Mandalo por Mercado  Pago.', ['mercado pago'])).toBe(true)
})

test('does not find a word inside another one', () => {
  expect(containsWord('Me hacen una radiografía', ['radio'])).toBe(false)
  expect(containsWord('Me duele el pulgar', ['pulga'])).toBe(false)
})

test('treats ñ and n as different letters', () => {
  expect(containsWord('El año pasado', ['ano'])).toBe(false)
})
