import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { cutOff, doubleTap, pageOverflow, phones, sideOverflow, sizes, zoomed } from './sizes.js'

// shortcut: these drive the screen preview; task 13 moves them onto the real game once task 6 wires it.

const isPhone = (testInfo: TestInfo) => testInfo.project.name === 'phone'
const title = (page: Page) => page.getByRole('heading', { level: 1, name: 'No caigas' })
const start = (page: Page) => page.getByRole('button', { name: 'Empezar', exact: true })
const who = (page: Page) => page.getByRole('group', { name: '¿Con quién jugás?' })

test('the title takes the focus when the screen opens', async ({ page }) => {
  await page.goto('/#home')

  await expect(title(page)).toBeFocused()
})

test('says what the game is about', async ({ page }) => {
  await page.goto('/#home')

  await expect(page.getByText('Dos números dicen ser tu nieto. Uno miente.')).toBeVisible()
  await expect(page.getByText('Descubrí a quién ayudar y a quién bloquear.')).toBeVisible()
})

test('offers Marta and Rodolfo, and Marta is chosen to begin with', async ({ page }) => {
  await page.goto('/#home')

  await expect(who(page).getByRole('radio')).toHaveCount(2)
  await expect(who(page).getByRole('radio', { name: 'Marta' })).toBeChecked()
  await expect(who(page).getByRole('radio', { name: 'Rodolfo' })).not.toBeChecked()
})

test('the choice can change with the keyboard, and a check mark shows who is chosen', async ({ page }) => {
  await page.goto('/#home')
  const card = (name: string) => who(page).locator('label', { hasText: name })
  await expect(card('Marta').locator('svg.icon')).toBeVisible()
  await expect(card('Rodolfo').locator('svg.icon')).toBeHidden()

  await who(page).getByRole('radio', { name: 'Marta' }).focus()
  await page.keyboard.press('ArrowRight')

  await expect(who(page).getByRole('radio', { name: 'Rodolfo' })).toBeChecked()
  await expect(card('Rodolfo').locator('svg.icon')).toBeVisible()
  await expect(card('Marta').locator('svg.icon')).toBeHidden()
})

test('"Empezar" leads through how it works and the level intro to the chat of the chosen player', async ({ page }) => {
  await page.goto('/#home')
  await who(page).getByRole('radio', { name: 'Rodolfo' }).check()

  await start(page).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Cómo se juega' })).toBeFocused()
  await page.getByRole('button', { name: 'Empezar el nivel 1' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Un número nuevo' })).toBeFocused()
  await page.getByRole('button', { name: 'Ver los mensajes' }).click()

  await expect(page.getByRole('button', { name: 'Ir a decidir' })).toBeVisible()
  await expect(page.getByText('Rodolfo', { exact: true })).toBeVisible()
})

test('"Empezar" can be pressed with the keyboard', async ({ page }) => {
  await page.goto('/#home')

  await start(page).focus()
  await page.keyboard.press('Enter')

  await expect(page.getByRole('heading', { level: 1, name: 'Cómo se juega' })).toBeVisible()
})

test.describe('on a phone', () => {
  test.skip(({ isMobile }) => !isMobile, 'a double tap is a phone thing')

  // "Cómo se juega" has its button where "Empezar" was, so a hurried second tap would skip the mandatory notice.
  for (const [width, height] of phones) {
    test(`a double tap on "Empezar" still shows how it works, with its notice, at ${width}×${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/#home')

      await doubleTap(page, start(page))

      await expect(page.getByRole('heading', { level: 1, name: 'Cómo se juega' })).toBeVisible()
      await expect(page.getByRole('note')).toBeVisible()
    })
  }
})

for (const [width, height] of sizes) {
  test(`does not scroll the page at ${width}×${height}, and "Empezar" stays in view, with nothing cut off`, async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo), 'the sizes are set by the test, so one project is enough')
    await page.setViewportSize({ width, height })
    await page.goto('/#home')

    await expect.poll(() => pageOverflow(page)).toBeLessThanOrEqual(0)
    await expect(start(page)).toBeInViewport()
    expect(await cutOff(page)).toBeLessThanOrEqual(0) // nothing is left to scroll to
  })
}

test('at 200% zoom the page scrolls instead, never sideways, and "Empezar" can be reached', async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo), 'the size is set by the test, so one project is enough')
  await page.setViewportSize(zoomed)
  await page.goto('/#home')

  expect(await sideOverflow(page)).toBeLessThanOrEqual(0)
  expect(await cutOff(page)).toBeLessThanOrEqual(0) // the page scrolls, not the body
  await start(page).scrollIntoViewIfNeeded()
  await expect(start(page)).toBeInViewport()
})
