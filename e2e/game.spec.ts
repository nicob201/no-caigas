import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test'

// The game itself, from "/": the four journeys of task 13. Moving the screen specs onto it is still to do.

type Contact = 'A' | 'B'
type Choice = 'help' | 'block'

const isPhone = (testInfo: TestInfo) => testInfo.project.name === 'phone'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name })
const chatA = (page: Page) => page.getByRole('region', { name: 'Conversación con el Número A' })

// The journeys run without amplify_outputs.json, so the free question gets the prepared answers of the level.
const freeQuestion = '¿Cómo se llama la señora del kiosco?'
const preparedAnswerOfGrandson = 'Uf, abue, con los nervios no me acuerdo. Preguntame otra cosa o llamame.'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0 // the grandson is always number A
  })
})

// On a phone the questions live in a dialog; on a computer, in the side panel.
async function openQuestions(page: Page, testInfo: TestInfo) {
  if (!isPhone(testInfo)) return page.getByRole('complementary')
  const dialog = page.getByRole('dialog', { name: 'Preguntas' })
  if (!(await dialog.isVisible())) await button(page, 'Preguntar').click()
  return dialog
}

// From the home to the chat of level 1.
async function openChat(page: Page) {
  await page.goto('/')
  await button(page, 'Empezar').click()
  await button(page, 'Empezar el nivel 1').click()
  await button(page, 'Ver los mensajes').click()
}

async function sendFreeQuestion(page: Page, testInfo: TestInfo, text: string) {
  const questions = await openQuestions(page, testInfo)
  await questions.getByRole('textbox', { name: 'Escribila acá, sin datos personales' }).fill(text)
  await questions.getByRole('button', { name: 'Enviar a los dos' }).click()
}

// The free question, so the reminder before deciding does not get in the way, and its answers are the prepared ones.
async function askFreeQuestion(page: Page, testInfo: TestInfo) {
  await sendFreeQuestion(page, testInfo, freeQuestion)
  await expect(chatA(page).getByText(preparedAnswerOfGrandson)).toBeVisible()
  await expect(button(page, 'Ir a decidir')).not.toHaveAttribute('aria-disabled', 'true')
}

// On a phone the numbers sit behind tabs, so the one to choose for has to be open first.
async function choose(page: Page, testInfo: TestInfo, contact: Contact, choice: Choice) {
  if (isPhone(testInfo)) await page.getByRole('tab', { name: new RegExp(`Número ${contact}`) }).click()
  const group = page.getByRole('group', { name: `¿Qué hacés con el Número ${contact}?` })
  await group.getByRole('radio', { name: choice === 'help' ? 'Ayudar' : 'Bloquear' }).check()
}

// From the decision screen. The grandson is number A, so the choices are for A first and B second.
async function confirmDecision(page: Page, testInfo: TestInfo, forA: Choice, forB: Choice) {
  await choose(page, testInfo, 'A', forA)
  await choose(page, testInfo, 'B', forB)
  await button(page, 'Confirmar mi decisión').click()
}

async function decide(page: Page, testInfo: TestInfo, forA: Choice, forB: Choice) {
  await button(page, 'Ir a decidir').click()
  await confirmDecision(page, testInfo, forA, forB)
}

test('opens on the home of the game, not on the preview', async ({ page }) => {
  await page.goto('/')

  await expect(title(page, 'No caigas')).toBeFocused()
  await expect(title(page, 'Vista previa')).toHaveCount(0)
})

test('the screen preview stays reachable at #preview', async ({ page }) => {
  await page.goto('/#preview')

  await expect(title(page, 'Vista previa')).toBeVisible()
  await page.getByRole('link', { name: 'Inicio' }).click()
  await expect(title(page, 'No caigas')).toBeVisible()
})

const endings: [string, Choice, Choice, string][] = [
  ['wins', 'help', 'block', 'Lo resolviste'],
  ['helps both', 'help', 'help', 'Ayudaste a los dos'],
  ['blocks both', 'block', 'block', 'Bloqueaste a los dos'],
  ['helps the scammer only', 'block', 'help', 'Ayudaste al estafador'],
]

for (const [name, forA, forB, ending] of endings) {
  test(`level 1 can be played from the home to the ending that ${name}: "${ending}"`, async ({ page }, testInfo) => {
    await openChat(page)
    await askFreeQuestion(page, testInfo)

    await decide(page, testInfo, forA, forB)

    await expect(title(page, ending)).toBeFocused()
    await expect(page.getByText(/de las partidas de este nivel/)).toHaveCount(0) // no statistic until it is real
  })
}

test('a level can be retried: a bad ending, then the same level again, and a win', async ({ page }, testInfo) => {
  await openChat(page)
  await askFreeQuestion(page, testInfo)
  await decide(page, testInfo, 'block', 'help')
  await expect(title(page, 'Ayudaste al estafador')).toBeVisible()

  if (isPhone(testInfo)) await button(page, 'Ver qué hacer').click() // on a phone the buttons sit on the second step
  await button(page, 'Volver a jugar este nivel').click()

  await expect(title(page, 'Un número nuevo')).toBeFocused()
  await expect(page.getByText('Nivel 1 de 3')).toBeVisible()
  await button(page, 'Ver los mensajes').click()
  await expect(chatA(page).getByText(preparedAnswerOfGrandson)).toHaveCount(0) // the level starts clean
  await askFreeQuestion(page, testInfo) // and the free question is available again
  await decide(page, testInfo, 'help', 'block')
  await expect(title(page, 'Lo resolviste')).toBeVisible()
})

test('every message of a number has "Escuchar", which says when there is no audio', async ({ page }, testInfo) => {
  await openChat(page)
  await askFreeQuestion(page, testInfo)
  const listen = chatA(page).getByRole('button', { name: 'Escuchar' })
  await expect(listen).toHaveCount(3) // the two openings and the answer

  await listen.first().click()
  await expect(chatA(page).getByRole('button', { name: 'Audio no disponible' })).toBeDisabled()

  await button(page, 'Ir a decidir').click()

  await expect(title(page, '¿A quién ayudás?')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Escuchar' }).first()).toBeVisible()
})

test('a free question with personal data shows the notice, is not spent and never reaches the API', async ({ page }, testInfo) => {
  const warnings: string[] = []
  page.on('console', (message) => message.type() === 'warning' && warnings.push(message.text()))
  await openChat(page)

  await sendFreeQuestion(page, testInfo, 'Mi mail es prueba@example.com')

  await expect(page.getByRole('alert')).toContainText('Esa pregunta no se puede enviar.')
  expect(warnings.filter((warning) => warning.includes('askBoth'))).toEqual([]) // the client was not called
  await askFreeQuestion(page, testInfo) // it was not spent: a valid one still gets its answers
})

test('without the AI the free question still gets answers, and the reason is logged without the question', async ({ page }, testInfo) => {
  const warnings: string[] = []
  page.on('console', (message) => message.type() === 'warning' && warnings.push(message.text()))
  await openChat(page)

  await askFreeQuestion(page, testInfo)

  expect(warnings).toContain('askBoth: prepared answers used, no backend configuration')
  expect(warnings.join(' ')).not.toContain('kiosco')
})

// On a phone the buttons of the ending sit on the second step.
async function endingButton(page: Page, testInfo: TestInfo, name: string) {
  if (isPhone(testInfo)) await button(page, 'Ver qué hacer').click()
  await button(page, name).click()
}

const messagesOfA = (page: Page) => chatA(page).getByRole('listitem').count()

// The answers belong to each level, so these journeys only check that they arrived: the chat of number A grew and was written out.
// "Ir a decidir" alone is not proof, since it is enabled before sending too.
async function answersArrived(page: Page, before: number) {
  await expect.poll(() => messagesOfA(page)).toBeGreaterThan(before)
  await expect(button(page, 'Ir a decidir')).not.toHaveAttribute('aria-disabled', 'true')
}

async function askAnyFreeQuestion(page: Page, testInfo: TestInfo) {
  await expect(button(page, 'Ir a decidir')).not.toHaveAttribute('aria-disabled', 'true') // the first messages are written out
  const before = await messagesOfA(page)
  await sendFreeQuestion(page, testInfo, freeQuestion)
  await answersArrived(page, before)
}

test('the three levels can be played to the summary, which counts the cases solved', async ({ page }, testInfo) => {
  test.slow() // the messages of three levels are written out one by one: about 20 s of pauses against the 30 s default
  await page.goto('/')
  await button(page, 'Empezar').click()
  await button(page, 'Empezar el nivel 1').click()

  const levels: [Choice, Choice, string][] = [
    ['help', 'block', 'Lo resolviste'],
    ['block', 'block', 'Bloqueaste a los dos'], // not solved, so the count is not just "all of them"
    ['help', 'block', 'Lo resolviste'],
  ]
  for (const [index, [forA, forB, ending]] of levels.entries()) {
    await expect(page.getByText(`Nivel ${index + 1} de 3`)).toBeVisible()
    await button(page, 'Ver los mensajes').click()
    await askAnyFreeQuestion(page, testInfo)
    await decide(page, testInfo, forA, forB)
    await expect(title(page, ending)).toBeFocused()
    await endingButton(page, testInfo, index < levels.length - 1 ? `Seguir al nivel ${index + 2}` : 'Ver el resumen')
  }

  await expect(title(page, 'Resolviste 2 de 3 casos')).toBeFocused()
})

// Keyboard only: Tab until the control has the focus, so nothing is clicked and no number of Tab presses is hard-coded.
async function focusWithTab(page: Page, target: Locator, key = 'Tab') {
  for (let presses = 0; presses < 40; presses++) {
    if (await target.evaluate((element) => element === document.activeElement)) return
    await page.keyboard.press(key)
  }
  await expect(target).toBeFocused()
}

async function pressKey(page: Page, target: Locator, key = 'Enter') {
  await focusWithTab(page, target)
  await page.keyboard.press(key)
}

// The first radio is where Tab lands in a group with nothing chosen: Space picks it, the arrow moves to the second and picks that one.
async function chooseWithKeyboard(page: Page, contact: Contact, choice: Choice) {
  const group = page.getByRole('group', { name: `¿Qué hacés con el Número ${contact}?` })
  await focusWithTab(page, group.getByRole('radio', { name: 'Ayudar' }))
  await page.keyboard.press(choice === 'help' ? 'Space' : 'ArrowRight')
}

async function openQuestionsWithKeyboard(page: Page, testInfo: TestInfo) {
  if (isPhone(testInfo)) await pressKey(page, button(page, 'Preguntar'))
  return isPhone(testInfo) ? page.getByRole('dialog', { name: 'Preguntas' }) : page.getByRole('complementary')
}

// A used control leaves the side panel with the focus inside. On a phone the dialog closes and gives it back.
const afterUsingIt = (page: Page, testInfo: TestInfo) =>
  isPhone(testInfo) ? button(page, 'Preguntar') : page.getByRole('heading', { name: 'Preguntales a los dos' })

test('sending the free question with the keyboard does not lose the focus', async ({ page }, testInfo) => {
  await openChat(page)
  const questions = await openQuestionsWithKeyboard(page, testInfo)
  const send = questions.getByRole('button', { name: 'Enviar a los dos' })
  await expect(send).not.toHaveAttribute('aria-disabled', 'true')
  await focusWithTab(page, questions.getByRole('textbox', { name: 'Escribila acá, sin datos personales' }))
  await page.keyboard.type(freeQuestion)
  await pressKey(page, send)

  await expect(afterUsingIt(page, testInfo)).toBeFocused()
})

test('asking the last question with the keyboard does not lose the focus', async ({ page }, testInfo) => {
  await openChat(page)
  for (const text of ['¿Estás bien? ¿Dónde estás?', '¿De quién es este teléfono?', '¿Cuánta plata necesitás?']) {
    const questions = await openQuestionsWithKeyboard(page, testInfo)
    const question = questions.getByRole('button', { name: text })
    await expect(question).not.toHaveAttribute('aria-disabled', 'true')
    const before = await messagesOfA(page)
    await pressKey(page, question)
    // Wait like a person: a dialog reopened within milliseconds is closed by the late "close" event of the last one.
    await answersArrived(page, before)
  }

  await expect(afterUsingIt(page, testInfo)).toBeFocused()
})

test('level 1 can be won using only the keyboard', async ({ page }, testInfo) => {
  await page.goto('/')
  await expect(title(page, 'No caigas')).toBeFocused()
  await pressKey(page, button(page, 'Empezar'))
  await expect(title(page, 'Cómo se juega')).toBeFocused()
  await pressKey(page, button(page, 'Empezar el nivel 1'))
  await expect(title(page, 'Un número nuevo')).toBeFocused()
  await pressKey(page, button(page, 'Ver los mensajes'))
  await expect(title(page, 'Un número nuevo')).toBeFocused() // the chat has the same title as the intro, which is gone

  const questions = await openQuestionsWithKeyboard(page, testInfo)
  const send = questions.getByRole('button', { name: 'Enviar a los dos' })
  await expect(send).not.toHaveAttribute('aria-disabled', 'true') // a person waits for the messages to arrive; a click would wait for us, a key press does not
  const before = await messagesOfA(page)
  await focusWithTab(page, questions.getByRole('textbox', { name: 'Escribila acá, sin datos personales' }))
  await page.keyboard.type(freeQuestion)
  await pressKey(page, send)
  await answersArrived(page, before)

  await pressKey(page, button(page, 'Ir a decidir'))
  await expect(title(page, '¿A quién ayudás?')).toBeFocused()
  await chooseWithKeyboard(page, 'A', 'help')
  if (isPhone(testInfo)) {
    // The numbers sit behind tabs: back to the open one, and the arrow opens the other.
    await focusWithTab(page, page.getByRole('tab', { name: /Número A/ }), 'Shift+Tab')
    await page.keyboard.press('ArrowRight')
  }
  await chooseWithKeyboard(page, 'B', 'block')
  await pressKey(page, button(page, 'Confirmar mi decisión'))

  await expect(title(page, 'Lo resolviste')).toBeFocused()
})

// The statistic, on the screen preview: its fake `finish` writes "finish <level> <ending>" to the console and takes
// 800 ms to answer, with 41 or with nothing.
const sentToTheStatistic = (page: Page) => {
  const sent: string[] = []
  page.on('console', (message) => message.text().startsWith('finish ') && sent.push(message.text()))
  return sent
}

test('the figure arrives after the ending is shown, and the count is sent once', async ({ page }, testInfo) => {
  const sent = sentToTheStatistic(page)
  await page.goto('/#stat-arrives')

  await confirmDecision(page, testInfo, 'help', 'block')

  await expect(title(page, 'Lo resolviste')).toBeFocused() // the ending does not wait for the figure
  if (isPhone(testInfo)) await button(page, 'Ver qué hacer').click()
  await expect(page.getByText(/En el 41\s% de las partidas de este nivel le mandaron plata al estafador/)).toBeVisible()
  expect(sent).toEqual(['finish level1 win'])
})

test('when the figure fails the ending is still complete', async ({ page }, testInfo) => {
  const sent = sentToTheStatistic(page)
  await page.goto('/#stat-fails')

  await confirmDecision(page, testInfo, 'help', 'help')

  await expect(title(page, 'Ayudaste a los dos')).toBeFocused()
  if (isPhone(testInfo)) await button(page, 'Ver qué hacer').click()
  await expect(page.getByRole('heading', { name: 'Si te pasa de verdad' })).toBeVisible()
  await page.waitForTimeout(1_000) // the fake figure takes 800 ms to fail
  await expect(page.getByText(/de las partidas de este nivel/)).toHaveCount(0)
  expect(sent).toEqual(['finish level1 moneyLost'])
})
