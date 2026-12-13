import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { cutOff, pageOverflow, sideOverflow, sizes, zoomed } from './sizes.js'

// shortcut: these drive the screen preview; task 13 moves them onto the real game once task 6 wires it.

const isPhone = (testInfo: TestInfo) => testInfo.project.name === 'phone'
const open = (page: Page) => page.getByRole('button', { name: 'Ver los mensajes' })

const intros: [string, string, string, string][] = [
  [
    'intro',
    'Nivel 1 de 3',
    'Un número nuevo',
    'Son las nueve de la noche. A tu nieto Tomás le robaron el celular. Te escriben dos números que no conocés, y los dos dicen ser él.',
  ],
  [
    'intro-2',
    'Nivel 2 de 3',
    'Sabe todo de vos',
    'Pasaron dos días. Tomás está bien y compró un chip nuevo. Hoy te escriben dos números, y los dos dicen ser el suyo.',
  ],
  [
    'intro-3',
    'Nivel 3 de 3',
    'No le digas a nadie',
    'Es sábado a la noche. Tomás salió y quedó en avisarte cuando llegara. Te escriben dos números que no conocés.',
  ],
]

for (const [hash, label, name, story] of intros) {
  test(`${label}: shows its number, its title and the story, with the focus on the title`, async ({ page }) => {
    await page.goto(`/#${hash}`)

    await expect(page.getByRole('heading', { level: 1, name })).toBeFocused()
    await expect(page.getByText(label)).toBeVisible()
    await expect(page.getByText(story)).toBeVisible()
  })

  for (const [width, height] of sizes) {
    test(`${label}: does not scroll the page at ${width}×${height}, and the button stays in view, with nothing cut off`, async ({ page }, testInfo) => {
      test.skip(isPhone(testInfo), 'the sizes are set by the test, so one project is enough')
      await page.setViewportSize({ width, height })
      await page.goto(`/#${hash}`)

      await expect.poll(() => pageOverflow(page)).toBeLessThanOrEqual(0)
      await expect(open(page)).toBeInViewport()
      expect(await cutOff(page)).toBeLessThanOrEqual(0) // nothing is left to scroll to
    })
  }
}

test('"Ver los mensajes" opens the chat of the level', async ({ page }) => {
  await page.goto('/#intro-2')

  await open(page).click()

  await expect(page.getByRole('button', { name: 'Ir a decidir' })).toBeVisible()
  await expect(page.getByText('Nivel 2 de 3')).toBeVisible()
})

test('at 200% zoom the page scrolls instead, never sideways, and the button can be reached', async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo), 'the size is set by the test, so one project is enough')
  await page.setViewportSize(zoomed)
  await page.goto('/#intro-3')

  expect(await sideOverflow(page)).toBeLessThanOrEqual(0)
  expect(await cutOff(page)).toBeLessThanOrEqual(0) // the page scrolls, not the body
  await open(page).scrollIntoViewIfNeeded()
  await expect(open(page)).toBeInViewport()
})
