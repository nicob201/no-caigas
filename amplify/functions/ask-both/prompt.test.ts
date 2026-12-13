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

// The ending of each level tells the player how the grandson behaved; his prompt must not work against it.
describe('the grandson prompt agrees with the clue of the level', () => {
  const [, level2, level3] = levels

  test('only the levels with an emergency make him nervous', () => {
    const nervous = levels.filter((level) => /nervios/i.test(buildPrompt('grandson', level)))

    expect(nervous.map((level) => level.id)).toEqual(['level1', 'level3'])
  })

  test('in level 2 nothing makes the phone urgent', () => {
    expect(buildPrompt('grandson', level2)).toContain('te guarda el celular')
  })

  test('in level 3 he accepts that his mother finds out', () => {
    expect(buildPrompt('grandson', level3)).toContain('le decís que sí en el momento')
  })
})

// Otherwise the free answer is the one message where style tells the two numbers apart.
test.each(['grandson', 'scammer'] as const)('the %s prompt asks to write like the script', (role) => {
  expect(buildPrompt(role, levels[0])).toContain('sin signos de exclamación. Si decís tu nombre, sos "Tomi"')
})

describe.each(levels)('$id', (level) => {
  test('the scammer prompt contains no private keyword', () => {
    const keywords = level.privateFacts.flatMap((fact) => fact.keywords)

    expect(containsWord(buildPrompt('scammer', level), keywords)).toBe(false)
  })

  // An example that repeats one of them gives the model a second, different answer to it.
  test.each(['grandson', 'scammer'] as const)('no example of the %s prompt repeats a question of the level', (role) => {
    const prompt = buildPrompt(role, level)

    for (const { text } of level.questions) expect(prompt.split(`"${text}"`)).toHaveLength(2)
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
