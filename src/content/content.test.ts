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

test('level 1 is in the list', () => {
  expect(levels.map((level) => level.id)).toContain('level1')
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

  test('copies every screen text word for word from the script', () => {
    for (const text of screenTexts(level)) expect(script).toContain(text)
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
