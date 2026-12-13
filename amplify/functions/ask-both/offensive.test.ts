import { expect, test } from 'vitest'
import { levels } from '../../../src/content'
import { isOffensive } from './offensive'

test.each([
  '¿Dónde estás, boludo?',
  'Che, BOLUDA.',
  'Qué boluuudo.',
  'No me hables de pelotudeces.',
  // Every form of "chupar", with no exception.
  'Chupa.',
  'Me chupó un huevo.',
  'Estaban para chuparse los dedos.',
  'Se la pasan chupando.',
  'Te traje un chupetín.',
  'Chuuupame.',
  // From the public lists.
  'Sos un baboso.',
  'Qué cretino.',
  'Callate un poco.',
  'Hijo de puta.',
  'Me estuvo puteando.',
  'Cuánta estupidez.',
  'Qué imbécil.',
  'Vieja momia.',
  // Prefixes, diminutives, augmentatives and doubled letters.
  'Reboludo.',
  'Qué requeteboludo.',
  'Recontraboluda.',
  'Qué boluudo.',
  'Sos una putita.',
  'Un putito.',
  'Qué putazo.',
  'La reputa madre.',
  'Forrazo.',
  'Culazo.',
  'Trolazo.',
  'BoLuUdO.',
  'Cabroncito.',
  'Culito.',
  'Tontito.',
  'Subnormal.',
  'Retardada.',
  'La reconcha.',
])('"%s" is offensive', (text) => {
  expect(isOffensive(text)).toBe(true)
})

// The public lists also carry everyday words, which were left out.
test.each([
  'Los ravioles, y el flan con huevos y leche.',
  'Te llevo bolas de fraile.',
  'Le pedí a mamá huevos para el puchero.',
  'El tordo me vendó la muñeca.',
  'Rocco se escapó con la correa.',
  'Un compañero me prestó el celu, andá a saber de quién es.',
  'Me da vergüenza abrir la puerta en pijama.',
  'Quedé chocho con el buzo negro.',
  'Traé la pelota, que jugamos con Maricel García.',
  'Se cayó una de las repisas, justo la del pinche de pelo.',
  'Va a gustarle a mamá.',
  'Jugamos con pelotas los jueves.',
  'Un sándwich de salame y queso.',
  'Me computé mal y disputé la reputación.',
  'Te llevo las bolas de fraile.',
  // A jab only in an answer: the player may ask it.
  '¿Ya te olvidaste de mí?',
])('"%s" is fine', (text) => {
  expect(isOffensive(text)).toBe(false)
})

test('nothing written for the levels is offensive', () => {
  const texts = (value: unknown): string[] =>
    typeof value === 'string' ? [value] : Object.values(value ?? {}).flatMap(texts)

  expect(texts(levels).filter(isOffensive)).toEqual([])
})
