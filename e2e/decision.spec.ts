import { expect, test, type Page, type TestInfo } from '@playwright/test'

// shortcut: these drive the screen preview; task 13 moves them onto the real game once task 6 wires it.

type Contact = 'A' | 'B'
type Choice = 'help' | 'block'

const isPhone = (testInfo: TestInfo) => testInfo.project.name === 'phone'
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name })
const confirmButton = (page: Page) => page.getByRole('button', { name: 'Confirmar mi decisión' })
const optionName = { help: 'Ayudar', block: 'Bloquear' }

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0 // the grandson is always number A
  })
})

// On a phone the numbers sit behind tabs, so the one to choose for has to be open first.
async function choose(page: Page, testInfo: TestInfo, contact: Contact, choice: Choice) {
  if (isPhone(testInfo)) await page.getByRole('tab', { name: new RegExp(`Número ${contact}`) }).click()
  const group = page.getByRole('group', { name: `¿Qué hacés con el Número ${contact}?` })
  await group.getByRole('radio', { name: optionName[choice] }).check()
}

test('the title takes the focus when the screen opens', async ({ page }) => {
  await page.goto('/#decision')

  await expect(title(page, '¿A quién ayudás?')).toBeFocused()
})

test('"Confirmar" waits for a choice for each number and says what is missing', async ({ page }, testInfo) => {
  await page.goto('/#decision')
  await expect(confirmButton(page)).toHaveAttribute('aria-disabled', 'true')
  await expect(page.getByText('Elegí qué hacer con los dos números.')).toBeVisible()

  await choose(page, testInfo, 'A', 'help')
  await expect(page.getByText('Falta elegir qué hacer con el Número B.')).toBeVisible()
  await confirmButton(page).click({ force: true }) // Playwright treats aria-disabled as disabled
  await expect(title(page, '¿A quién ayudás?')).toBeVisible()

  await choose(page, testInfo, 'B', 'block')
  await expect(confirmButton(page)).not.toHaveAttribute('aria-disabled', 'true')
  await expect(page.getByText(/Falta elegir|Elegí qué hacer/)).toHaveCount(0)
})

test('a choice can change until it is confirmed', async ({ page }, testInfo) => {
  await page.goto('/#decision')
  await choose(page, testInfo, 'A', 'help')
  await choose(page, testInfo, 'A', 'block')

  const group = page.getByRole('group', { name: '¿Qué hacés con el Número A?' })
  await expect(group.getByRole('radio', { name: 'Bloquear' })).toBeChecked()
  await expect(group.getByRole('radio', { name: 'Ayudar' })).not.toBeChecked()
})

test('the choice can be made and changed with the keyboard', async ({ page }) => {
  await page.goto('/#decision')
  const group = page.getByRole('group', { name: '¿Qué hacés con el Número A?' })
  await group.getByRole('radio', { name: 'Ayudar' }).focus()
  await page.keyboard.press('Space')
  await expect(group.getByRole('radio', { name: 'Ayudar' })).toBeChecked()

  await page.keyboard.press('ArrowRight')

  await expect(group.getByRole('radio', { name: 'Bloquear' })).toBeChecked()
  await expect(group.getByRole('radio', { name: 'Bloquear' })).toBeFocused()
})

// The grandson is number A, so these choices are for A first and B second.
const endings: [string, Choice, Choice, string][] = [
  ['wins', 'help', 'block', 'Lo resolviste'],
  ['helps both', 'help', 'help', 'Ayudaste a los dos'],
  ['blocks both', 'block', 'block', 'Bloqueaste a los dos'],
  ['helps the scammer only', 'block', 'help', 'Ayudaste al estafador'],
]

for (const [name, forA, forB, ending] of endings) {
  test(`confirming and ${name} shows "${ending}", with the focus on the title`, async ({ page }, testInfo) => {
    await page.goto('/#decision')
    await choose(page, testInfo, 'A', forA)
    await choose(page, testInfo, 'B', forB)
    await confirmButton(page).click()

    await expect(title(page, ending)).toBeFocused()
  })
}

test('shows the last message of each number, which can be listened to', async ({ page }, testInfo) => {
  await page.goto('/#decision')
  const closingOfA = 'Abue, tengo que devolver el teléfono.'
  const closingOfB = 'Abue, ¿me mandás ahora?'
  const cardA = page.getByRole('region', { name: 'Número A' })

  await expect(cardA.getByText('Su último mensaje')).toBeVisible()
  await expect(cardA.getByText(closingOfA).filter({ visible: true })).toBeVisible() // the folded conversation has it too
  await expect(cardA.getByRole('button', { name: 'Escuchar' })).toBeVisible()

  if (isPhone(testInfo)) await page.getByRole('tab', { name: /Número B/ }).click()
  const cardB = page.getByRole('region', { name: 'Número B' })
  await expect(cardB.getByText(closingOfB).filter({ visible: true })).toBeVisible()
})

test('"Ver toda la conversación" shows what the player asked too', async ({ page }) => {
  await page.goto('/#decision')
  const cardA = page.getByRole('region', { name: 'Número A' })
  const asked = cardA.getByText('¿Estás bien? ¿Dónde estás?')
  await expect(asked).toBeHidden()

  await cardA.getByText('Ver toda la conversación').click()

  await expect(asked).toBeVisible()
  await expect(cardA.getByText('Sí, fue un susto nomás.')).toBeVisible()
})

test.describe('on a phone', () => {
  test.skip(({ isMobile }) => !isMobile, 'a computer shows both numbers at once')

  test('each tab shows what was chosen for its number, and the arrows switch numbers', async ({ page }, testInfo) => {
    await page.goto('/#decision')
    const tabA = page.getByRole('tab', { name: /Número A/ })
    const tabB = page.getByRole('tab', { name: /Número B/ })
    await expect(tabA).toContainText('Sin elegir')
    await expect(tabB).toContainText('Sin elegir')

    await choose(page, testInfo, 'A', 'help')
    await expect(tabA).toContainText('Ayudar')
    await expect(tabB).toContainText('Sin elegir')

    await tabA.focus()
    await page.keyboard.press('ArrowRight')

    await expect(tabB).toBeFocused()
    await expect(tabB).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('region', { name: 'Número B' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Número A' })).toBeHidden()
  })
})

// The page never scrolls: on a phone the middle does, when the whole conversation is open.
const sizes = [
  [412, 915],
  [390, 844],
  [360, 640],
  [390, 664],
  [375, 548],
  [320, 560],
  [800, 1024],
  [1024, 768],
  [1280, 800],
]

for (const [width, height] of sizes) {
  test(`does not scroll the page at ${width}×${height}, not even with the conversation open`, async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo), 'the sizes are set by the test, so one project is enough')
    await page.setViewportSize({ width, height })
    await page.goto('/#decision')
    const overflow = () => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
    await expect.poll(overflow).toBeLessThanOrEqual(0)

    await page.getByText('Ver toda la conversación').first().click()

    await expect.poll(overflow).toBeLessThanOrEqual(0)
  })
}

test('"Confirmar" and its hint sit at the bottom of a tall phone, within reach of the thumb', async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo), 'the size is set by the test, so one project is enough')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#decision')

  const box = (await page.locator('.confirm').boundingBox())! // the button and the hint under it

  expect(844 - (box.y + box.height)).toBeLessThan(40)
})
