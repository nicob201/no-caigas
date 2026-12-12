import { expect, test } from 'vitest'
import html from '../index.html?raw'

test('the page is in Argentine Spanish and titled "No caigas"', () => {
  expect(html).toContain('<html lang="es-AR">')
  expect(html).toContain('<title>No caigas</title>')
})
