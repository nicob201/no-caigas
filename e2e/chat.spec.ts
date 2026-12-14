import { expect, test, type Page, type TestInfo } from '@playwright/test'

// shortcut: these drive the screen preview; task 13 moves them onto the game.

const firstQuestion = '¿Estás bien? ¿Dónde estás?'
const grandsonAnswer = 'Sí, fue un susto nomás.'
const freeQuestion = '¿Cómo se llama la señora del kiosco?'
const rejectedNotice = 'Esa pregunta no se puede enviar.'

const isPhone = (testInfo: TestInfo) => testInfo.project.name === 'phone'
const chatA = (page: Page) => page.getByRole('region', { name: 'Conversación con el Número A' })
const freeBox = 'Escribila acá, sin datos personales'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0 // the grandson is always number A
  })
})

async function waitUntilIdle(page: Page) {
  await expect(page.getByRole('button', { name: 'Ir a decidir' })).not.toHaveAttribute('aria-disabled', 'true')
}

// On a phone the questions live in a dialog; on a computer, in the side panel.
async function openQuestions(page: Page, testInfo: TestInfo) {
  if (!isPhone(testInfo)) return page.getByRole('complementary')
  const dialog = page.getByRole('dialog', { name: 'Preguntas' })
  if (!(await dialog.isVisible())) await page.getByRole('button', { name: 'Preguntar', exact: true }).click()
  return dialog
}

async function sendFreeQuestion(page: Page, testInfo: TestInfo) {
  const questions = await openQuestions(page, testInfo)
  await questions.getByRole('textbox', { name: freeBox }).fill(freeQuestion)
  await questions.getByRole('button', { name: 'Enviar a los dos' }).click()
}

test('a question shows "Enviado", then the typing, then the answer', async ({ page }, testInfo) => {
  await page.goto('/#chat')
  await waitUntilIdle(page)
  const questions = await openQuestions(page, testInfo)
  await questions.getByRole('button', { name: firstQuestion }).click()

  await expect(chatA(page).getByText('Enviado')).toBeVisible()
  await expect(chatA(page).getByText('Número A está escribiendo')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ir a decidir' })).toHaveAttribute('aria-disabled', 'true')
  await expect(chatA(page).getByText(grandsonAnswer)).toBeVisible()
  await expect(chatA(page).getByText('Leído')).toBeVisible()
})

test('a free question the AI rejects comes back with the notice', async ({ page }, testInfo) => {
  await page.goto('/#chat-ai-rejects')
  await waitUntilIdle(page)
  await sendFreeQuestion(page, testInfo)

  await expect(page.getByRole('alert')).toContainText(rejectedNotice)
  const box = page.getByRole('textbox', { name: freeBox })
  await expect(box).toHaveValue(freeQuestion)
  await expect(box).toBeFocused()
})

test('after a rejection, the next answer still shows "Enviado" and the typing', async ({ page }, testInfo) => {
  await page.goto('/#chat-ai-rejects')
  await waitUntilIdle(page)
  await sendFreeQuestion(page, testInfo)
  await expect(chatA(page).getByText(freeQuestion)).toBeVisible()
  await expect(chatA(page).getByText(freeQuestion)).toHaveCount(0) // the rejected question is taken out

  const questions = await openQuestions(page, testInfo)
  await questions.getByRole('button', { name: firstQuestion }).click()

  await expect(chatA(page).getByText('Enviado')).toBeVisible()
  await expect(chatA(page).getByText('Número A está escribiendo')).toBeVisible()
  await expect(chatA(page).getByText(grandsonAnswer)).toBeVisible()
})

test('"Hacer mi pregunta" moves the focus to the text box, even from inside the questions', async ({
  page,
}, testInfo) => {
  await page.goto('/#chat')
  await waitUntilIdle(page)
  const questions = await openQuestions(page, testInfo)
  await questions.getByRole('button', { name: 'Ir a decidir' }).click()
  await page.getByRole('button', { name: 'Hacer mi pregunta' }).click()

  await expect(questions.getByRole('textbox', { name: freeBox })).toBeFocused()
})

test('stopping an audio before it starts leaves "Escuchar" ready', async ({ page }) => {
  await page.addInitScript(() => {
    // Audio still starting when it is stopped, as on a slow network: play() fails the way the browser does.
    const starting = new WeakMap<HTMLMediaElement, (error: Error) => void>()
    HTMLMediaElement.prototype.play = function () {
      return new Promise((_, reject) => starting.set(this, reject))
    }
    HTMLMediaElement.prototype.pause = function () {
      this.dispatchEvent(new Event('pause'))
      starting.get(this)?.(new DOMException('The play() request was interrupted by a call to pause().', 'AbortError'))
    }
  })
  await page.goto('/#chat')
  const listen = chatA(page).locator('.listen').first()
  await listen.click()
  await expect(listen).toHaveText('Detener')
  await listen.click()

  await expect(listen).toHaveText('Escuchar')
  await expect(listen).toBeEnabled()
})

test('a browser that asks for another tap leaves "Escuchar" ready, not unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    // A phone that waited too long for the audio to count the tap.
    HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('play() needs a user gesture', 'NotAllowedError'))
  })
  await page.goto('/#chat')
  const listen = chatA(page).locator('.listen').first()
  await listen.click()

  await expect(listen).toHaveText('Escuchar')
  await expect(listen).toBeEnabled()
})

test('a browser that refuses twice in a row makes "Escuchar" say the audio is not available', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('play() needs a user gesture', 'NotAllowedError'))
  })
  await page.goto('/#chat')
  const listen = chatA(page).locator('.listen').first()

  await listen.click()
  await expect(listen).toHaveText('Cargando…')
  await expect(listen).toHaveText('Escuchar')
  await listen.click()

  await expect(listen).toHaveText('Audio no disponible')
  await expect(listen).toBeDisabled()
})

test('a refusal after an audio that played is the first one again, not the second', async ({ page }) => {
  await page.addInitScript(() => {
    // Refused, played, refused: only the first and the third are refusals, and they are not in a row.
    let taps = 0
    HTMLMediaElement.prototype.play = () =>
      ++taps === 2 ? Promise.resolve() : Promise.reject(new DOMException('play() needs a user gesture', 'NotAllowedError'))
  })
  await page.goto('/#chat')
  const listen = chatA(page).locator('.listen').first()

  await listen.click()
  await expect(listen).toHaveText('Cargando…')
  await expect(listen).toHaveText('Escuchar')
  await listen.click()
  await expect(listen).toHaveText('Detener')
  await listen.click()
  await expect(listen).toHaveText('Escuchar')
  await listen.click()
  await expect(listen).toHaveText('Cargando…')

  await expect(listen).toHaveText('Escuchar')
  await expect(listen).toBeEnabled()
})

test('a valid free question gets both answers after the typing', async ({ page }, testInfo) => {
  await page.goto('/#chat')
  await waitUntilIdle(page)
  await sendFreeQuestion(page, testInfo)

  await expect(chatA(page).getByText('Número A está escribiendo')).toBeVisible()
  await expect(chatA(page).getByText('Uf, abue, con los nervios no me acuerdo.')).toBeVisible()
  await waitUntilIdle(page)
})

test('a free question with an email stays in its box, with the notice', async ({ page }, testInfo) => {
  await page.goto('/#chat')
  await waitUntilIdle(page)
  const questions = await openQuestions(page, testInfo)
  const box = questions.getByRole('textbox', { name: freeBox })
  await box.fill('¿Me escribís a tomi@mail.com?')
  await questions.getByRole('button', { name: 'Enviar a los dos' }).click()

  await expect(questions.getByRole('alert')).toContainText(rejectedNotice)
  await expect(box).toHaveValue('¿Me escribís a tomi@mail.com?')
  await expect(box).toBeFocused()
})

test('a slow AI shows the "taking longer" notice', async ({ page }) => {
  await page.clock.install()
  await page.goto('/#chat-waiting')
  const slow = chatA(page).getByText('Está tardando un poco más que de costumbre.')
  // In steps, so React can set the next timer between them.
  for (let step = 0; step < 8; step++) await page.clock.runFor(500)
  await expect(slow).toHaveCount(0)
  for (let step = 0; step < 8; step++) await page.clock.runFor(500)

  await expect(slow).toBeVisible()
})

test('on a phone, the closed chat says "Nuevo" and the arrows switch chats', async ({ page }, testInfo) => {
  test.skip(!isPhone(testInfo), 'a computer shows both chats at once')
  await page.goto('/#chat')
  await waitUntilIdle(page)
  const tabB = page.getByRole('tab', { name: /Número B/ })
  await expect(tabB).toContainText('Nuevo')

  await page.getByRole('tab', { name: /Número A/ }).focus()
  await page.keyboard.press('ArrowRight')

  await expect(tabB).toBeFocused()
  await expect(tabB).toHaveAttribute('aria-selected', 'true')
  await expect(tabB).not.toContainText('Nuevo')
  await expect(page.getByRole('region', { name: 'Conversación con el Número B' })).toBeVisible()
})
