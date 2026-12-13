import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { cutOff, isTiny, sizes } from './sizes.js'

// shortcut: these drive the screen preview; task 13 moves them onto the real game once task 6 wires it.

const isPhone = (testInfo: TestInfo) => testInfo.project.name === 'phone'
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name })
const lesson = (page: Page) => page.getByRole('heading', { name: 'Si te pasa de verdad' })
const card = (page: Page, contact: 'A' | 'B') => page.locator('.reveal-card', { hasText: `Número ${contact}` })
const stat = (page: Page) => page.getByText(/El 41\s%/)

// On a phone the lesson sits on a second step.
async function seeLesson(page: Page, testInfo: TestInfo) {
  if (isPhone(testInfo)) await page.getByRole('button', { name: 'Ver qué hacer' }).click()
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0 // the grandson is always number A
  })
})

test('the title takes the focus when the screen opens', async ({ page }) => {
  await page.goto('/#ending-win')

  await expect(title(page, 'Lo resolviste')).toBeFocused()
})

const endings: [string, string, RegExp][] = [
  ['win', 'Lo resolviste', /^Ayudaste a Tomás y bloqueaste al estafador/],
  ['moneyLost', 'Ayudaste a los dos', /^Tomás recibió tu ayuda, pero el estafador también se llevó plata/],
  ['stranded', 'Bloqueaste a los dos', /^El estafador no consiguió nada, pero Tomás se quedó sin tu ayuda/],
  ['worst', 'Ayudaste al estafador', /^La plata la recibió el estafador y Tomás se quedó sin ayuda/],
]

for (const [ending, name, text] of endings) {
  test(`the "${ending}" ending says "${name}" and what happened`, async ({ page }) => {
    await page.goto(`/#ending-${ending}`)

    await expect(title(page, name)).toBeVisible()
    await expect(page.getByText(text)).toBeVisible()
  })
}

test('reveals who each number was and what the player did with it', async ({ page }) => {
  await page.goto('/#ending-win') // helped the grandson (A), blocked the scammer (B)

  await expect(card(page, 'A')).toContainText('Era Tomás, tu nieto')
  await expect(card(page, 'A')).toContainText('Lo ayudaste')
  await expect(card(page, 'B')).toContainText('Era el estafador')
  await expect(card(page, 'B')).toContainText('Lo bloqueaste')
})

test('the reveal follows what the player chose', async ({ page }) => {
  await page.goto('/#ending-worst') // blocked the grandson (A), helped the scammer (B)

  await expect(card(page, 'A')).toContainText('Lo bloqueaste')
  await expect(card(page, 'B')).toContainText('Lo ayudaste')
})

test('shows the clue, the lesson and the figure', async ({ page }, testInfo) => {
  await page.goto('/#ending-win')
  await expect(page.getByRole('heading', { name: 'La pista' })).toBeVisible()
  await expect(page.getByText('El estafador te apuró para que mandaras la plata')).toBeVisible()

  await seeLesson(page, testInfo)

  await expect(lesson(page)).toBeVisible()
  await expect(page.getByText('Si te escriben de un número nuevo, no te apures.')).toBeVisible()
  await expect(stat(page)).toBeVisible()
})

test('without a figure, the sentence about the other players is not shown', async ({ page }, testInfo) => {
  await page.goto('/#ending-no-stat')
  await seeLesson(page, testInfo)

  await expect(lesson(page)).toBeVisible()
  await expect(page.getByText(/de las personas que jugaron/)).toHaveCount(0)
})

test('the next level and the retry are both there', async ({ page }, testInfo) => {
  await page.goto('/#ending-win')
  await seeLesson(page, testInfo)

  await expect(page.getByRole('button', { name: 'Seguir al nivel 2' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Volver a jugar este nivel' })).toBeVisible()
})

test('on the last level the button leads to the summary', async ({ page }, testInfo) => {
  await page.goto('/#ending-last-level')
  await seeLesson(page, testInfo)

  await expect(page.getByRole('button', { name: 'Ver el resumen' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Seguir al nivel/ })).toHaveCount(0)
})

test('"Volver a jugar este nivel" restarts the level, from its intro', async ({ page }, testInfo) => {
  await page.goto('/#ending-win')
  await seeLesson(page, testInfo)

  await page.getByRole('button', { name: 'Volver a jugar este nivel' }).click()

  await expect(title(page, 'Un número nuevo')).toBeFocused()
  await expect(page.getByText('Nivel 1 de 3')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ver los mensajes' })).toBeVisible()
})

test('"Seguir al nivel 2" opens the intro of level 2', async ({ page }, testInfo) => {
  await page.goto('/#ending-win')
  await seeLesson(page, testInfo)

  await page.getByRole('button', { name: 'Seguir al nivel 2' }).click()

  await expect(title(page, 'Sabe todo de vos')).toBeFocused()
  await expect(page.getByText('Nivel 2 de 3')).toBeVisible()
})

test('on the last level "Ver el resumen" opens the summary', async ({ page }, testInfo) => {
  await page.goto('/#ending-last-level')
  await seeLesson(page, testInfo)

  await page.getByRole('button', { name: 'Ver el resumen' }).click()

  await expect(title(page, 'Resolviste 3 de 3 casos')).toBeFocused()
})

test.describe('on a phone', () => {
  test.skip(({ isMobile }) => !isMobile, 'a computer shows everything in one screen')

  test('comes in two steps: what happened, then what to do', async ({ page }) => {
    await page.goto('/#ending-win')
    await expect(page.getByText(/^Ayudaste a Tomás/)).toBeVisible()
    await expect(page.getByRole('heading', { name: 'La pista' })).toBeVisible()
    await expect(lesson(page)).toHaveCount(0) // hidden, so a screen reader skips it too
    await expect(page.getByRole('button', { name: 'Seguir al nivel 2' })).toHaveCount(0)

    await page.getByRole('button', { name: 'Ver qué hacer' }).click()

    await expect(lesson(page)).toBeFocused()
    await expect(page.getByRole('button', { name: 'Seguir al nivel 2' })).toBeVisible()
    await expect(title(page, 'Lo resolviste')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Ver qué hacer' })).toHaveCount(0)
  })

  // The buttons of the second step sit where "Ver qué hacer" was, so a hurried second tap would press one of them.
  for (const [width, height] of [
    [412, 915],
    [390, 844],
    [360, 640],
  ]) {
    test(`a double tap on "Ver qué hacer" keeps the lesson at ${width}×${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/#ending-win')
      const box = (await page.getByRole('button', { name: 'Ver qué hacer' }).boundingBox())!
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]

      await page.touchscreen.tap(x, y)
      await page.waitForTimeout(120)
      await page.touchscreen.tap(x, y)

      await expect(lesson(page)).toBeVisible()
      await expect(page).toHaveURL(/#ending-win$/) // "Volver a jugar" would have left for the chat
    })
  }
})

test.describe('on a computer', () => {
  test.skip(({ isMobile }) => isMobile, 'a phone shows two steps')

  test('shows everything at once, without a "Ver qué hacer" step', async ({ page }) => {
    await page.goto('/#ending-win')

    await expect(title(page, 'Lo resolviste')).toBeVisible()
    await expect(lesson(page)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Seguir al nivel 2' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Ver qué hacer' })).toBeHidden()
  })
})

// The page never scrolls: on a phone, each step is as tall as the screen.
for (const [width, height] of sizes) {
  for (const ending of ['win', 'worst']) {
    test(`does not scroll the page at ${width}×${height}, "${ending}", on either step`, async ({ page }, testInfo) => {
      test.skip(isPhone(testInfo), 'the sizes are set by the test, so one project is enough')
      await page.setViewportSize({ width, height })
      await page.goto(`/#ending-${ending}`)
      const overflow = () => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
      await expect.poll(overflow).toBeLessThanOrEqual(0)

      const next = page.getByRole('button', { name: 'Ver qué hacer' })
      if (await next.isVisible()) await next.click()

      await expect.poll(overflow).toBeLessThanOrEqual(0)
      await expect(page.getByRole('button', { name: 'Seguir al nivel 2' })).toBeInViewport() // the buttons stay in view
      if (!isTiny(width)) expect(await cutOff(page)).toBeLessThanOrEqual(0) // the whole lesson shows
    })
  }
}

test('the buttons sit at the bottom of a tall phone, on both steps', async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo), 'the size is set by the test, so one project is enough')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#ending-win')
  const bottomGap = async (name: string) => {
    const box = (await page.getByRole('button', { name }).boundingBox())!
    return 844 - (box.y + box.height)
  }

  expect(await bottomGap('Ver qué hacer')).toBeLessThan(40)

  await page.getByRole('button', { name: 'Ver qué hacer' }).click()

  expect(await bottomGap('Volver a jugar este nivel')).toBeLessThan(40)
})
