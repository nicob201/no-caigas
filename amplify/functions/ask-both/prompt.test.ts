import { describe, expect, test } from 'vitest'
import { levels } from '../../../src/content'
import type { Level, Role } from '../../../src/game/types'
import { containsWord } from '../../../src/game/words'
import { buildPrompt } from './prompt'

const linesOf = (level: Level, role: Role) => [
  ...level.openings[role],
  ...level.questions.map((question) => question.answers[role]),
  level.closings[role],
]

describe.each(levels)('$id', (level) => {
  test('the scammer prompt contains no private keyword', () => {
    const keywords = level.privateFacts.flatMap((fact) => fact.keywords)

    expect(containsWord(buildPrompt('scammer', level), keywords)).toBe(false)
  })

  test('the grandson prompt contains every private fact', () => {
    const prompt = buildPrompt('grandson', level)

    for (const { text } of level.privateFacts) expect(prompt).toContain(text)
  })

  test.each([
    ['grandson', 'scammer'],
    ['scammer', 'grandson'],
  ] as const)('the %s prompt has the phone facts, its situation and only its own lines', (role, other) => {
    const prompt = buildPrompt(role, level)

    for (const text of [...level.phoneFacts, level.situation[role], ...linesOf(level, role)]) {
      expect(prompt).toContain(text)
    }
    for (const text of linesOf(level, other)) expect(prompt).not.toContain(text)
  })
})
