import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { cutOff, doubleTap, isTiny, pageOverflow, phones, sideOverflow, sizes, zoomed } from './sizes.js'

// shortcut: these drive the screen preview; task 13 moves them onto the real game once task 6 wires it.

const isPhone = (testInfo: TestInfo) => testInfo.project.name === 'phone'
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name })
const remember = (page: Page) => page.getByRole('heading', { level: 2, name: 'Para recordar' })
const playAgain = (page: Page) => page.getByRole('button', { name: 'Jugar de nuevo' })
const seeAdvice = (page: Page) => page.getByRole('button', { name: 'Ver qué recordar' })
const result = (page: Page, level: string) => page.getByRole('listitem').filter({ hasText: level })

// On a phone the advice sits on a second step.
async function openAdvice(page: Page, testInfo: TestInfo) {
  if (isPhone(testInfo)) await seeAdvice(page).click()
}

test('the title takes the focus when the screen opens', async ({ page }) => {
  await page.goto('/#summary')

  await expect(title(page, 'Resolviste 2 de 3 casos')).toBeFocused()
})

const counts: [string, string][] = [
  ['summary', 'Resolviste 2 de 3 casos'],
  ['summary-none', 'Resolviste 0 de 3 casos'],
  ['summary-all', 'Resolviste 3 de 3 casos'],
]

for (const [hash, name] of counts) {
  test(`"${hash}" says "${name}"`, async ({ page }) => {
    await page.goto(`/#${hash}`)

    await expect(title(page, name)).toBeVisible()
  })
}

test('lists the ending of each level', async ({ page }) => {
  await page.goto('/#summary') // won, blocked both, won

  await expect(result(page, 'Nivel 1: Un número nuevo')).toContainText('Lo resolviste')
  await expect(result(page, 'Nivel 2: Sabe todo de vos')).toContainText('Bloqueaste a los dos')
  await expect(result(page, 'Nivel 3: No le digas a nadie')).toContainText('Lo resolviste')
})

test('marks the solved levels differently from the others', async ({ page }) => {
  await page.goto('/#summary')
  const mark = (level: string) => result(page, level).locator('svg.icon').innerHTML()

  expect(await mark('Nivel 1')).toBe(await mark('Nivel 3'))
  expect(await mark('Nivel 1')).not.toBe(await mark('Nivel 2'))
})

test('shows what to remember, a closing line and how to play again', async ({ page }, testInfo) => {
  await page.goto('/#summary')
  await openAdvice(page, testInfo)

  await expect(remember(page)).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: /Frená|Verificá|Contalo|palabra clave/ })).toHaveText([
    'Frená. Si te apuran, es una señal de alerta.',
    'Verificá. Llamá vos a alguien de la familia, a un número que ya tenías agendado.',
    'Contalo. Hablalo con alguien antes de mandar plata.',
    'Acuerden una palabra clave en familia. No la escriban en ningún chat.',
  ])
  await expect(page.getByText('Mostrale este juego a alguien que quieras cuidar.')).toBeVisible()
  await expect(playAgain(page)).toBeVisible()
})

test('"Jugar de nuevo" goes back to the start', async ({ page }, testInfo) => {
  await page.goto('/#summary')
  await openAdvice(page, testInfo)

  await playAgain(page).click()

  await expect(title(page, 'No caigas')).toBeFocused()
})

test('"Jugar de nuevo" keeps the player who was playing', async ({ page }, testInfo) => {
  await page.goto('/#summary-rodolfo')
  await openAdvice(page, testInfo)

  await playAgain(page).click()

  await expect(page.getByRole('radio', { name: 'Rodolfo' })).toBeChecked()
})

test.describe('on a phone', () => {
  test.skip(({ isMobile }) => !isMobile, 'a computer shows everything in one screen')

  test('comes in two steps: how it went, then what to remember', async ({ page }) => {
    await page.goto('/#summary')
    await expect(title(page, 'Resolviste 2 de 3 casos')).toBeVisible()
    await expect(remember(page)).toHaveCount(0) // hidden, so a screen reader skips it too
    await expect(playAgain(page)).toHaveCount(0)

    await seeAdvice(page).click()

    await expect(remember(page)).toBeFocused()
    await expect(playAgain(page)).toBeVisible()
    await expect(title(page, 'Resolviste 2 de 3 casos')).toHaveCount(0)
    await expect(seeAdvice(page)).toHaveCount(0)
  })

  // "Jugar de nuevo" sits where "Ver qué recordar" was, so a hurried second tap would restart the game.
  for (const [width, height] of [
    [412, 915],
    [390, 844],
    [360, 640],
  ]) {
    test(`a double tap on "Ver qué recordar" keeps the advice at ${width}×${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/#summary')
      const box = (await seeAdvice(page).boundingBox())!
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]

      await page.touchscreen.tap(x, y)
      await page.waitForTimeout(120)
      await page.touchscreen.tap(x, y)

      await expect(remember(page)).toBeVisible()
    })
  }

  // The home has its button where "Jugar de nuevo" was, so a hurried second tap would skip the choice of player.
  for (const [width, height] of phones) {
    test(`a double tap on "Jugar de nuevo" shows the home, to choose a player, at ${width}×${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/#summary')
      await seeAdvice(page).click()

      await doubleTap(page, playAgain(page))

      await expect(title(page, 'No caigas')).toBeVisible()
      await expect(page.getByRole('group', { name: '¿Con quién jugás?' })).toBeVisible()
    })
  }
})

test.describe('on a computer', () => {
  test.skip(({ isMobile }) => isMobile, 'a phone shows two steps')

  test('shows everything at once, without a "Ver qué recordar" step', async ({ page }) => {
    await page.goto('/#summary')

    await expect(title(page, 'Resolviste 2 de 3 casos')).toBeVisible()
    await expect(remember(page)).toBeVisible()
    await expect(playAgain(page)).toBeVisible()
    await expect(seeAdvice(page)).toBeHidden()
  })
})

// The page never scrolls: on a phone, each step is as tall as the screen.
for (const [width, height] of sizes) {
  for (const hash of ['summary', 'summary-none']) {
    test(`does not scroll the page at ${width}×${height}, "${hash}", on either step`, async ({ page }, testInfo) => {
      test.skip(isPhone(testInfo), 'the sizes are set by the test, so one project is enough')
      await page.setViewportSize({ width, height })
      await page.goto(`/#${hash}`)
      await expect.poll(() => pageOverflow(page)).toBeLessThanOrEqual(0)
      if (!isTiny(width)) expect(await cutOff(page)).toBeLessThanOrEqual(0) // the whole of the results shows

      if (await seeAdvice(page).isVisible()) await seeAdvice(page).click()

      await expect.poll(() => pageOverflow(page)).toBeLessThanOrEqual(0)
      await expect(playAgain(page)).toBeInViewport() // the buttons stay in view
      if (!isTiny(width)) expect(await cutOff(page)).toBeLessThanOrEqual(0) // the whole advice shows
    })
  }
}

test('the buttons sit at the bottom of a tall phone, on both steps', async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo), 'the size is set by the test, so one project is enough')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#summary')
  const bottomGap = async (name: string) => {
    const box = (await page.getByRole('button', { name }).boundingBox())!
    return 844 - (box.y + box.height)
  }

  expect(await bottomGap('Ver qué recordar')).toBeLessThan(40)

  await seeAdvice(page).click()

  expect(await bottomGap('Jugar de nuevo')).toBeLessThan(40)
})

test('at 200% zoom the page scrolls instead, never sideways, and the advice and "Jugar de nuevo" can be reached', async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo), 'the size is set by the test, so one project is enough')
  await page.setViewportSize(zoomed)
  await page.goto('/#summary')
  expect(await sideOverflow(page)).toBeLessThanOrEqual(0)
  expect(await cutOff(page)).toBeLessThanOrEqual(0) // the page scrolls, not the body

  await seeAdvice(page).scrollIntoViewIfNeeded()
  await seeAdvice(page).click()

  expect(await sideOverflow(page)).toBeLessThanOrEqual(0)
  expect(await cutOff(page)).toBeLessThanOrEqual(0)
  await remember(page).scrollIntoViewIfNeeded()
  await expect(remember(page)).toBeInViewport()
  await playAgain(page).scrollIntoViewIfNeeded()
  await expect(playAgain(page)).toBeInViewport()
})
