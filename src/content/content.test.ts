import { describe, expect, test } from 'vitest'
import script from '../../docs/levels.md?raw'
import type { Level } from '../game/types'
import { containsWord } from '../game/words'
import { endingTexts, levels } from './index'

// Everything of a level that reaches the screen.
const screenTexts = (level: Level) => [
  level.title,
  level.intro,
  ...Object.values(level.openings).flat(),
  ...level.questions.flatMap((question) => [question.text, ...Object.values(question.answers)]),
  ...Object.values(level.closings),
  ...Object.values(level.fallbacks),
  level.clueText,
  level.lesson,
]

// Everything the scammer says or is told.
const scammerTexts = (level: Level) => [
  level.situation.scammer,
  ...level.phoneFacts,
  ...level.openings.scammer,
  ...level.questions.map((question) => question.answers.scammer),
  level.closings.scammer,
  level.fallbacks.scammer,
]

const allTexts = (level: Level) => [
  ...screenTexts(level),
  ...Object.values(level.situation),
  ...level.phoneFacts,
  ...level.privateFacts.map((fact) => fact.text),
]

test('the three levels are in playing order', () => {
  expect(levels.map((level) => level.id)).toEqual(['level1', 'level2', 'level3'])
})

test('every ending has its text, copied from the script', () => {
  expect(Object.keys(endingTexts).sort()).toEqual(['moneyLost', 'stranded', 'win', 'worst'])
  for (const text of Object.values(endingTexts)) expect(script).toContain(text)
})

describe.each(levels)('$id', (level) => {
  test('has 6 questions with their own id, at least 2 with a clue', () => {
    expect(new Set(level.questions.map((question) => question.id)).size).toBe(6)
    expect(level.questions).toHaveLength(6)
    expect(level.questions.filter((question) => question.clue).length).toBeGreaterThanOrEqual(2)
  })

  test('has 2 openings for each character and no empty text', () => {
    expect(level.openings.grandson).toHaveLength(2)
    expect(level.openings.scammer).toHaveLength(2)
    for (const text of allTexts(level)) expect(text.trim()).not.toBe('')
  })

  // Another name ("Tomás"), or exclamation marks on one side only, would tell them apart before any question.
  test.each(['grandson', 'scammer'] as const)('has the %s write like the other number', (role) => {
    const said = [
      ...level.openings[role],
      ...level.questions.map((question) => question.answers[role]),
      level.closings[role],
      level.fallbacks[role],
    ]

    expect(level.openings[role][0]).toContain('soy Tomi')
    expect(said.filter((text) => /Tomás|¡/.test(text))).toEqual([])
  })

  test('copies every screen text word for word from the script', () => {
    for (const text of screenTexts(level)) expect(script).toContain(text)
  })

  // "Contains" alone would let a line pass in the wrong level, role or clue column.
  test('puts each line in the same place as its section of the script', () => {
    const heading = `Level ${level.id.slice(-1)}: ${level.title}\n`
    const section = script.split(/^## /m).find((part) => part.startsWith(heading))
    const { openings, closings, fallbacks } = level

    for (const block of [
      `**Intro:** ${level.intro}\n`,
      ...openings.grandson.map((text, i) => `| ${text} | ${openings.scammer[i]} |\n`),
      ...level.questions.map(
        ({ text, answers, clue }, i) =>
          `| ${i + 1} | ${text} | ${answers.grandson} | ${answers.scammer} |${clue ? ' ✓' : ''} |\n`,
      ),
      `**Closing**\n\n- Grandson: ${closings.grandson}\n- Scammer: ${closings.scammer}\n`,
      `**Fallback for the free question**\n\n- Grandson: ${fallbacks.grandson}\n- Scammer: ${fallbacks.scammer}\n`,
      `**Clue:** ${level.clueText}\n`,
      `**Lesson:** ${level.lesson}\n`,
    ]) {
      expect(section).toContain(block)
    }
  })

  test('never gives the scammer a private fact', () => {
    const keywords = level.privateFacts.flatMap((fact) => fact.keywords)

    expect(keywords).not.toHaveLength(0)
    expect(scammerTexts(level).filter((text) => containsWord(text, keywords))).toEqual([])
  })

  test('has no link, email or long number', () => {
    expect(allTexts(level).filter((text) => /https?:|www\.|\.com\b|\S@\S|\d{7}/i.test(text))).toEqual([])
  })
})
