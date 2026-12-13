// Captures the pictures of the README from the real game, with the prepared answers (no backend).
//
//   npm run build && npm run preview          # in one terminal
//   node scripts/screenshots.mjs              # in another; or pass a base URL and an output folder
//
// Defaults: http://localhost:4173/ and docs/img. The grandson is always number A (the draw is fixed),
// so the winning decision is "help A, block B". Run it again whenever a screen changes.
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const base = process.argv[2] ?? 'http://localhost:4173/'
const out = process.argv[3] ?? 'docs/img'

const button = (page, name) => page.getByRole('button', { name, exact: true })

// The messages are written out one by one: "Ir a decidir" turns on when all of them are there.
const waitForMessages = (page) =>
  page.waitForFunction(() => {
    const decide = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Ir a decidir')
    return decide && decide.getAttribute('aria-disabled') !== 'true'
  })

async function ask(page, phone, question) {
  if (phone) await button(page, 'Preguntar').click()
  const panel = phone ? page.getByRole('dialog', { name: 'Preguntas' }) : page.getByRole('complementary')
  await panel.getByRole('button', { name: question }).click()
  await page.waitForTimeout(400)
  await waitForMessages(page)
}

// The free question is not used here, so the game reminds the player once.
async function decide(page, phone, forA, forB) {
  await button(page, 'Ir a decidir').click()
  await page.waitForTimeout(500)
  const reminder = page.getByRole('dialog', { name: 'Todavía tenés tu pregunta libre' })
  if (await reminder.isVisible()) {
    await reminder.getByRole('button', { name: 'Decidir igual' }).click()
    await page.waitForTimeout(500)
  }
  for (const [contact, choice] of [['A', forA], ['B', forB]]) {
    if (phone) await page.getByRole('tab', { name: new RegExp(`Número ${contact}`) }).click()
    await page.getByRole('group', { name: `¿Qué hacés con el Número ${contact}?` }).getByRole('radio', { name: choice }).check()
  }
  if (phone) await page.getByRole('tab', { name: /Número A/ }).click()
}

async function play(browser, kind) {
  const phone = kind === 'movil'
  const context = await browser.newContext(
    phone
      ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
      : { viewport: { width: 1280, height: 800 } },
  )
  const page = await context.newPage()
  await page.addInitScript(() => {
    Math.random = () => 0
  })
  const shot = (name) => page.screenshot({ path: `${out}/${kind}-${name}.png` })
  const next = (name) => button(page, name).click().then(() => page.waitForTimeout(900))

  await page.goto(base)
  await page.waitForTimeout(900)
  await shot('01-inicio')
  await next('Empezar')
  await shot('02-como-se-juega')
  await next('Empezar el nivel 1')
  await shot('03-intro')
  await next('Ver los mensajes')
  await waitForMessages(page)
  await shot('04-chat')
  if (phone) {
    await button(page, 'Preguntar').click()
    await page.waitForTimeout(500)
    await shot('05-preguntas')
    await page.keyboard.press('Escape')
    await page.waitForTimeout(400)
  }
  await ask(page, phone, '¿Te puedo llamar a este número?')
  await ask(page, phone, '¿Le avisaste a tu mamá?')
  await page.waitForTimeout(900) // the last message slides in and the chat scrolls to it
  await shot('06-chat-numero-a')
  if (phone) {
    await page.getByRole('tab', { name: /Número B/ }).click()
    await page.waitForTimeout(500)
    await shot('07-chat-numero-b')
    await page.getByRole('tab', { name: /Número A/ }).click()
  }
  await decide(page, phone, 'Ayudar', 'Bloquear')
  await shot('08-decision')
  await button(page, 'Confirmar mi decisión').click()
  await page.waitForTimeout(1200)
  await shot('09-final')
  if (phone) {
    await next('Ver qué hacer')
    await shot('10-final-leccion')
  }
  // The other two levels, only to reach the summary.
  for (const level of [2, 3]) {
    if (phone && !(await button(page, `Seguir al nivel ${level}`).isVisible())) await button(page, 'Ver qué hacer').click()
    await next(`Seguir al nivel ${level}`)
    await next('Ver los mensajes')
    await waitForMessages(page)
    await decide(page, phone, 'Ayudar', 'Bloquear')
    await button(page, 'Confirmar mi decisión').click()
    await page.waitForTimeout(1000)
    if (phone) await button(page, 'Ver qué hacer').click()
  }
  await next('Ver el resumen')
  await shot('11-resumen')
  if (phone) {
    await next('Ver qué recordar')
    await shot('12-resumen-recordar')
  }
  await context.close()
}

// Pictures side by side on a warm background, for the top of the README.
async function compose(browser, name, files, width) {
  const images = await Promise.all(
    files.map(async (file) => `<img src="data:image/png;base64,${(await readFile(`${out}/${file}.png`)).toString('base64')}">`),
  )
  const gap = 40
  const margin = 56
  const height = Math.round((width * 844) / 390) // the pictures are phone screens of 390 x 844
  const page = await browser.newPage({
    viewport: { width: images.length * width + (images.length - 1) * gap + 2 * margin, height: height + 2 * margin },
  })
  await page.setContent(`<style>
    body { margin: 0; padding: ${margin}px; box-sizing: border-box; height: 100vh; background: #efe6d3; display: flex; gap: ${gap}px; }
    img { width: ${width}px; height: ${height}px; border-radius: 28px; box-shadow: 0 12px 32px rgb(42 32 26 / 0.22); }
  </style>${images.join('')}`)
  await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 90 })
  await page.close()
}

await mkdir(out, { recursive: true })
const browser = await chromium.launch()
await play(browser, 'movil')
await play(browser, 'escritorio')
await compose(browser, 'portada', ['movil-01-inicio', 'movil-06-chat-numero-a', 'movil-08-decision', 'movil-09-final'], 360)
await compose(browser, 'dos-respuestas', ['movil-06-chat-numero-a', 'movil-07-chat-numero-b'], 400)
await browser.close()
console.log(`Pictures saved in ${out}`)
