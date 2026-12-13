import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { cutOff, doubleTap, isTiny, pageOverflow, phones, sideOverflow, sizes, zoomed } from './sizes.js'

// shortcut: these drive the screen preview; task 13 moves them onto the real game once task 6 wires it.

const isPhone = (testInfo: TestInfo) => testInfo.project.name === 'phone'
const title = (page: Page) => page.getByRole('heading', { level: 1, name: 'Cómo se juega' })
const begin = (page: Page) => page.getByRole('button', { name: 'Empezar el nivel 1' })
const notice = (page: Page) => page.getByRole('note')

test('the title takes the focus when the screen opens', async ({ page }) => {
  await page.goto('/#how-it-works')

  await expect(title(page)).toBeFocused()
})

test('lists the three steps in order', async ({ page }) => {
  await page.goto('/#how-it-works')
  const steps = page.getByRole('listitem')

  await expect(steps).toHaveText([
    'Te escriben dos números. Los dos dicen ser Tomás.',
    'Elegí 3 preguntas y escribí una tuya. Les llegan a los dos, así podés comparar.',
    'Decidí a quién ayudar y a quién bloquear.',
  ])
})

test('says there is no clock', async ({ page }) => {
  await page.goto('/#how-it-works')

  await expect(page.getByText('No hay reloj. Tomate el tiempo que necesites.')).toBeVisible()
})

test('shows the notice that the story is made up and that an AI writes some answers', async ({ page }) => {
  await page.goto('/#how-it-works')

  await expect(notice(page)).toHaveText(
    'Esta historia es ficticia. Algunas respuestas las escribe una inteligencia artificial. No escribas datos personales reales.',
  )
})

test('"Empezar el nivel 1" opens the intro of level 1', async ({ page }) => {
  await page.goto('/#how-it-works')

  await begin(page).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Un número nuevo' })).toBeFocused()
  await expect(page.getByText('Nivel 1 de 3')).toBeVisible()
})

test.describe('on a phone', () => {
  test.skip(({ isMobile }) => !isMobile, 'a double tap is a phone thing')

  // The intro has its button where "Empezar el nivel 1" was, so a hurried second tap would skip the intro.
  for (const [width, height] of phones) {
    test(`a double tap on "Empezar el nivel 1" still shows the intro at ${width}×${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/#how-it-works')

      await doubleTap(page, begin(page))

      await expect(page.getByRole('heading', { level: 1, name: 'Un número nuevo' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Ver los mensajes' })).toBeVisible()
    })
  }
})

for (const [width, height] of sizes) {
  test(`does not scroll the page at ${width}×${height}, and the button stays in view, with nothing cut off`, async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo), 'the sizes are set by the test, so one project is enough')
    await page.setViewportSize({ width, height })
    await page.goto('/#how-it-works')

    await expect.poll(() => pageOverflow(page)).toBeLessThanOrEqual(0)
    await expect(begin(page)).toBeInViewport()
    if (!isTiny(width)) expect(await cutOff(page)).toBeLessThanOrEqual(0) // nothing is left to scroll to
  })
}

// The notice is mandatory, so it must not hide below a scroll on any phone this tall or taller, an iPhone SE included.
for (const [width, height] of [
  [412, 915],
  [390, 844],
  [360, 640],
  [390, 664],
  [375, 548],
]) {
  test(`the notice is in view at ${width}×${height}`, async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo), 'the sizes are set by the test, so one project is enough')
    await page.setViewportSize({ width, height })
    await page.goto('/#how-it-works')

    await expect(notice(page)).toBeInViewport({ ratio: 1 })
  })
}

test('at 200% zoom the page scrolls instead, never sideways, and the notice and the button can be reached', async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo), 'the size is set by the test, so one project is enough')
  await page.setViewportSize(zoomed)
  await page.goto('/#how-it-works')

  expect(await sideOverflow(page)).toBeLessThanOrEqual(0)
  expect(await cutOff(page)).toBeLessThanOrEqual(0) // the page scrolls, not the body
  await notice(page).scrollIntoViewIfNeeded()
  await expect(notice(page)).toBeInViewport({ ratio: 1 })
  await begin(page).scrollIntoViewIfNeeded()
  await expect(begin(page)).toBeInViewport()
})
