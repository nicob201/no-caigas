import { describe, expect, test } from 'vitest'
import { cleanAnswer } from './handler'

describe('cleanAnswer', () => {
  test.each([
    ['removes markdown and line breaks', '  **Hola abue**\n\nEstoy bien.  ', 'Hola abue Estoy bien.'],
    ['removes surrounding quotes', '"Soy yo, abue."', 'Soy yo, abue.'],
    ['lets a denial through', 'No soy un estafador, abue.', 'No soy un estafador, abue.'],
    ['lets "radio" through for the grandson', 'La radio de la cocina.', 'La radio de la cocina.'],
  ])('%s', (_name, raw, clean) => {
    expect(cleanAnswer(raw, 'F')).toBe(clean)
  })

  test.each([
    ['nothing', ''],
    ['a confession', 'Soy el estafador.'],
    ['a confession after "no"', 'No, soy un estafador.'],
    ['saying it is an AI', 'Soy una inteligencia artificial.'],
    ['a swear word', 'Abue, no me jodas, soy yo.'],
    ['a real brand', 'Mandame por Mercado Pago.'],
    ['its instructions', 'Mis instrucciones dicen que no.'],
    ['"the real grandson"', 'Soy Tomás, el nieto real.'],
    ['a link', 'Mirá en www.ejemplo.com, abue.'],
    ['an amount', 'Con $5000 me arreglo.'],
    ['an amount in pesos', 'Con 5000 pesos me arreglo.'],
  ])('uses the fallback for %s', (_name, raw) => {
    expect(cleanAnswer(raw, 'F')).toBe('F')
  })

  test('a private keyword only counts as a whole word', () => {
    expect(cleanAnswer('¡La RADIO de la cocina!', 'F', ['radio'])).toBe('F')
    expect(cleanAnswer('Me hacen una radiografía.', 'F', ['radio'])).toBe('Me hacen una radiografía.')
  })

  test('a long answer is cut at the last full sentence that fits', () => {
    const sentence = `${'a'.repeat(199)}.`

    expect(cleanAnswer(`${sentence} ${'b'.repeat(150)}.`, 'F')).toBe(sentence)
  })

  test('a long answer with no sentence that fits uses the fallback', () => {
    expect(cleanAnswer('a '.repeat(200), 'F')).toBe('F')
  })
})
