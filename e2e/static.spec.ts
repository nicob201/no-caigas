import { expect, test, type Page, type TestInfo } from '@playwright/test'

// The permanent version of GitHub Pages: built in "static" mode, with no AWS behind it.

const site = 'http://localhost:4174/no-caigas/'
test.use({ baseURL: site })

const isPhone = (testInfo: TestInfo) => testInfo.project.name === 'phone'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name })

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0 // the grandson is always number A
  })
})

async function openQuestions(page: Page, testInfo: TestInfo) {
  if (!isPhone(testInfo)) return page.getByRole('complementary')
  const dialog = page.getByRole('dialog', { name: 'Preguntas' })
  if (!(await dialog.isVisible())) await button(page, 'Preguntar').click()
  return dialog
}

async function openChat(page: Page) {
  await page.goto('./')
  await button(page, 'Empezar').click()
  await button(page, 'Empezar el nivel 1').click()
  await button(page, 'Ver los mensajes').click()
}

async function askThreeQuestions(page: Page, testInfo: TestInfo) {
  for (let i = 0; i < 3; i++) {
    const questions = await openQuestions(page, testInfo)
    // The first one not asked yet; it waits until the previous answers are written out.
    await questions.locator('button.question:not([aria-disabled])').first().click()
    await expect(button(page, 'Ir a decidir')).not.toHaveAttribute('aria-disabled', 'true')
  }
}

test('plays a level with no free question and no request outside the page', async ({ page }, testInfo) => {
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))

  await page.goto('./')
  await button(page, 'Empezar').click()
  await expect(page.getByText('Elegí 3 preguntas. Les llegan a los dos, así podés comparar.')).toBeVisible()
  await expect(page.getByRole('note')).toHaveText('Esta historia es ficticia.')
  await button(page, 'Empezar el nivel 1').click()
  await button(page, 'Ver los mensajes').click()

  const questions = await openQuestions(page, testInfo)
  await expect(questions.getByRole('heading', { name: 'Preguntales a los dos' })).toBeVisible()
  await expect(questions.getByRole('textbox')).toHaveCount(0)
  await expect(page.getByText('Tu propia pregunta')).toHaveCount(0)
  await askThreeQuestions(page, testInfo)

  await button(page, 'Ir a decidir').click()
  await expect(title(page, '¿A quién ayudás?')).toBeVisible()
  for (const [contact, choice] of [
    ['A', 'Ayudar'],
    ['B', 'Bloquear'],
  ]) {
    if (isPhone(testInfo)) await page.getByRole('tab', { name: new RegExp(`Número ${contact}`) }).click()
    await page.getByRole('group', { name: `¿Qué hacés con el Número ${contact}?` }).getByRole('radio', { name: choice }).check()
  }
  await button(page, 'Confirmar mi decisión').click()

  await expect(title(page, 'Lo resolviste')).toBeVisible()
  await expect(page.getByText(/% de las partidas/)).toHaveCount(0)
  expect(requests.filter((url) => !url.startsWith(site) && !url.startsWith('data:'))).toEqual([])
})

test('ignores the preview hashes', async ({ page }) => {
  await page.goto('./#chat')

  await expect(title(page, 'No caigas')).toBeVisible()
})

test('keeps the focus in the panel after the third question', async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo), 'on a phone the questions are in a dialog')
  await openChat(page)
  const questions = page.getByRole('complementary')

  for (let i = 0; i < 3; i++) {
    const next = questions.locator('button.question:not([aria-disabled])').first()
    await next.focus()
    await page.keyboard.press('Enter')
    await expect(button(page, 'Ir a decidir')).not.toHaveAttribute('aria-disabled', 'true')
  }

  await expect(questions.getByRole('heading', { name: 'Preguntales a los dos' })).toBeFocused()
})

test('plays the saved voice', async ({ page }) => {
  // The button says "Detener" before the browser has played anything, so wait for the audio itself.
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener('playing', () => (document.body.dataset.playing = this.currentSrc))
      return play.call(this)
    }
  })
  await openChat(page)

  await page.getByRole('region', { name: 'Conversación con el Número A' }).getByRole('button', { name: 'Escuchar' }).first().click()

  await expect(page.locator('body')).toHaveAttribute('data-playing', /\/no-caigas\/assets\/.+\.mp3$|^data:audio\//)
})
