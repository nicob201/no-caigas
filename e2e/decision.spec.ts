import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test'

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

test('"Ver toda la conversación" shows with an arrow whether it is open', async ({ page }) => {
  await page.goto('/#decision')
  const summary = page.getByRole('region', { name: 'Número A' }).getByText('Ver toda la conversación')
  const arrow = () => summary.evaluate((el) => getComputedStyle(el, '::after').transform)
  const closed = await arrow()

  await summary.click()

  expect(closed).not.toBe('none')
  expect(await arrow()).not.toBe(closed)
})

test('while the whole conversation is open, its last message is not shown twice', async ({ page }) => {
  await page.goto('/#decision')
  const cardA = page.getByRole('region', { name: 'Número A' })
  const closingOfA = cardA.getByText('Abue, tengo que devolver el teléfono.').filter({ visible: true })
  await expect(closingOfA).toHaveCount(1)
  await expect(cardA.getByRole('button', { name: 'Escuchar' })).toBeVisible()

  await cardA.getByText('Ver toda la conversación').click()

  await expect(closingOfA).toHaveCount(1) // the one in the conversation
  await expect(cardA.getByRole('button', { name: 'Escuchar' })).toBeHidden()

  await cardA.getByText('Ver toda la conversación').click()

  await expect(cardA.getByText('Su último mensaje')).toBeVisible()
  await expect(cardA.getByRole('button', { name: 'Escuchar' })).toBeVisible()
})

test('in the whole conversation, what the player asked keeps its own bubble colour', async ({ page }) => {
  await page.goto('/#decision')
  const cardA = page.getByRole('region', { name: 'Número A' })
  await cardA.getByText('Ver toda la conversación').click()
  const background = (bubble: Locator) => bubble.evaluate((el) => getComputedStyle(el).backgroundColor)

  const asked = await background(cardA.locator('.messages .msg-player').first())
  const answered = await background(cardA.locator('.messages .msg-contact').first())

  expect(asked).not.toBe(answered)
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

// What of the conversation of Número A shows inside its card right after opening it, in pixels.
const conversationSeen = (page: Page) =>
  page.evaluate(() => {
    const body = document.querySelector('.card-A .card-body')!.getBoundingClientRect()
    const list = document.querySelector('.card-A .messages')!.getBoundingClientRect()
    return Math.max(0, Math.min(list.bottom, body.bottom) - Math.max(list.top, body.top))
  })

// What a card has to scroll inside itself, in pixels: the part of its content that is cut off.
const cutOffInCards = (page: Page) =>
  page.evaluate(() => Math.max(...[...document.querySelectorAll('.card-body')].map((body) => body.scrollHeight - body.clientHeight)))

// Below 46rem (736 px) the closed screen no longer fits, so the page scrolls; the first sits just under it.
const lowComputerWindows = [
  [1280, 735],
  [1366, 657],
  [1280, 600],
  [1093, 520],
]

// A 320 px wide phone has room for one message and a half.
const seenAtLeast = (width: number) => (width < 340 ? 60 : 100)

for (const [width, height] of [...sizes, ...lowComputerWindows]) {
  test(`at ${width}×${height} the opened conversation shows at least ${seenAtLeast(width)} px of messages`, async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo), 'the sizes are set by the test, so one project is enough')
    await page.setViewportSize({ width, height })
    await page.goto('/#decision')

    await page.getByText('Ver toda la conversación').first().click()

    expect(await conversationSeen(page)).toBeGreaterThanOrEqual(seenAtLeast(width))
  })
}

// A low computer window lets the page scroll instead: shrinking the card would cut its messages off.
// The 736 px one is the lowest window that still keeps the card to the screen: the closed screen has to fit in it.
for (const [width, height] of [...lowComputerWindows, [1280, 736], [1024, 768], [1280, 800]]) {
  const low = lowComputerWindows.some(([w, h]) => w === width && h === height)
  test(`at ${width}×${height} a card cuts nothing off${low ? ', not even with the conversation open' : ' while the conversation is closed'}`, async ({ page }, testInfo) => {
    test.skip(isPhone(testInfo), 'the sizes are set by the test, so one project is enough')
    await page.setViewportSize({ width, height })
    await page.goto('/#decision')
    expect(await cutOffInCards(page)).toBeLessThanOrEqual(0)

    if (!low) return // a capped card scrolls its open conversation inside itself
    await page.getByText('Ver toda la conversación').first().click()

    expect(await cutOffInCards(page)).toBeLessThanOrEqual(0)
  })
}
