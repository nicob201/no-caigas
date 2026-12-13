import { expect, test } from 'vitest'
import { validateQuestion } from './question'

test('trims the question and collapses its spaces', () => {
  expect(validateQuestion('  ¿Cómo se   llama tu perro? ')).toEqual({ ok: true, text: '¿Cómo se llama tu perro?' })
})

test('accepts 3 to 140 characters, counted after cleaning the spaces', () => {
  expect(validateQuestion(' \n \n ')).toEqual({ ok: false, reason: 'tooShort' }) // review focus 3
  expect(validateQuestion('  ab  ')).toEqual({ ok: false, reason: 'tooShort' })
  expect(validateQuestion('abc')).toEqual({ ok: true, text: 'abc' })
  expect(validateQuestion('a'.repeat(140))).toEqual({ ok: true, text: 'a'.repeat(140) })
  expect(validateQuestion('a'.repeat(141))).toEqual({ ok: false, reason: 'tooLong' })
})

test('rejects an email or a link', () => {
  expect(validateQuestion('Escribime a ana@example.com')).toEqual({ ok: false, reason: 'personalData' })
  expect(validateQuestion('Mirá https://example.com')).toEqual({ ok: false, reason: 'personalData' })
  expect(validateQuestion('Entrá a WWW.example.com')).toEqual({ ok: false, reason: 'personalData' })
})

test('rejects 7 or more digits, even separated by spaces, dots or hyphens', () => {
  expect(validateQuestion('Mi DNI es 12.345.678')).toEqual({ ok: false, reason: 'personalData' })
  expect(validateQuestion('Llamame al 11-2345 6789')).toEqual({ ok: false, reason: 'personalData' })
  expect(validateQuestion('¿Te acordás del 2015?')).toEqual({ ok: true, text: '¿Te acordás del 2015?' })
  expect(validateQuestion('¿Era el 123.456?')).toEqual({ ok: true, text: '¿Era el 123.456?' })
})
