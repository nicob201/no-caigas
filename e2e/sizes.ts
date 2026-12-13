import type { Locator, Page } from '@playwright/test'

// Phones from tall to low, then a tablet and two computers: the screens must fit all of them without scrolling the page.
export const sizes = [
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

// The phones a hurried double tap is tried on.
export const phones = sizes.slice(0, 3)

// A hurried double tap on a button: the second tap lands where the button of the next screen sits. The first one waits
// until the button takes taps, as a person does, so the 0.6 s a screen ignores taps when it opens does not eat it.
export async function doubleTap(page: Page, button: Locator) {
  const box = (await button.boundingBox())!
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
  await button.click()
  await page.waitForTimeout(120)
  await page.touchscreen.tap(x, y)
}

// How many pixels the page scrolls: more than 0 means something does not fit.
export const pageOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)

// A 320 px wide phone is so narrow that a few screens scroll inside their body, which is allowed there.
export const isTiny = (width: number) => width < 340

// How many pixels of the visible body the phone has to scroll inside: 0 means everything on the screen shows.
export const cutOff = (page: Page) =>
  page.evaluate(() =>
    Math.max(
      0,
      ...[...document.querySelectorAll<HTMLElement>('.fit-body, .step-body')]
        .filter((body) => body.offsetParent)
        .map((body) => body.scrollHeight - body.clientHeight),
    ),
  )

// How many pixels the page is wider than the window: more than 0 means a horizontal scroll.
export const sideOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

// 1280×800 at 200% zoom: the page may scroll, but never sideways, and what matters stays within reach.
export const zoomed = { width: 640, height: 400 }
