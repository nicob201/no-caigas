import { describe, expect, test } from 'vitest'
import {
  createInitialState,
  createReducer,
  drawGrandson,
  resolveEnding,
  toChatView,
  toQuestionOptions,
} from './engine'
import type { GameAction, GameState, Level } from './types'

const question = (id: string, clue = false) => ({
  id,
  text: `Pregunta ${id}`,
  answers: { grandson: `Nieto ${id}`, scammer: `Estafador ${id}` },
  clue,
})

const level1: Level = {
  id: 'level1',
  title: 'Nivel de prueba',
  intro: 'Intro',
  situation: { grandson: 'Situación nieto', scammer: 'Situación estafador' },
  openings: { grandson: ['Nieto hola', 'Nieto ayuda'], scammer: ['Estafador hola', 'Estafador ayuda'] },
  questions: [question('q1'), question('q2', true), question('q3'), question('q4', true)],
  closings: { grandson: 'Nieto cierre', scammer: 'Estafador cierre' },
  fallbacks: { grandson: 'Nieto fallback', scammer: 'Estafador fallback' },
  phoneFacts: [],
  privateFacts: [],
  clueText: 'Pista',
  lesson: 'Lección',
}
const level2: Level = { ...level1, id: 'level2' }

const reduce = createReducer([level1, level2])
const play = (state: GameState, ...actions: GameAction[]) => actions.reduce(reduce, state)
const texts = (state: GameState) => ({
  A: state.messages.A.map((m) => m.text),
  B: state.messages.B.map((m) => m.text),
})

// Level 1 open, with the grandson as B so the test notices if the roles are swapped.
const inChat = () =>
  play(
    createInitialState(),
    { type: 'start', player: 'Rodolfo' },
    { type: 'startLevel', levelIndex: 0, grandsonId: 'B' },
    { type: 'openChat' },
  )

describe('endings and the draw', () => {
  test('resolves the ending from both decisions', () => {
    expect(resolveEnding({ A: 'help', B: 'block' }, 'A')).toBe('win')
    expect(resolveEnding({ A: 'help', B: 'block' }, 'B')).toBe('worst')
    expect(resolveEnding({ A: 'help', B: 'help' }, 'A')).toBe('moneyLost')
    expect(resolveEnding({ A: 'block', B: 'block' }, 'A')).toBe('stranded')
  })

  test('draws A below 0.5 and B from 0.5', () => {
    expect(drawGrandson(0.49)).toBe('A')
    expect(drawGrandson(0.5)).toBe('B')
  })
})

describe('reducer', () => {
  test('starts at home, then goes to how it works with the chosen player', () => {
    const state = play(createInitialState(), { type: 'start', player: 'Rodolfo' })
    expect(createInitialState().phase).toBe('home')
    expect(state).toMatchObject({ phase: 'howItWorks', player: 'Rodolfo' })
  })

  test('openChat puts both openings in their chats, the grandson ones in grandsonId', () => {
    const state = inChat()
    expect(state.phase).toBe('chat')
    expect(texts(state)).toEqual({ A: ['Estafador hola', 'Estafador ayuda'], B: ['Nieto hola', 'Nieto ayuda'] })
  })

  test('askQuestion adds the question and the right answer to both chats', () => {
    const state = play(inChat(), { type: 'askQuestion', questionId: 'q2' })
    expect(state.askedQuestionIds).toEqual(['q2'])
    expect(state.messages.A.slice(2)).toEqual([
      { id: 'q2-question', from: 'player', text: 'Pregunta q2' },
      { id: 'q2-answer', from: 'contact', text: 'Estafador q2' },
    ])
    expect(state.messages.B.slice(2)).toEqual([
      { id: 'q2-question', from: 'player', text: 'Pregunta q2' },
      { id: 'q2-answer', from: 'contact', text: 'Nieto q2' },
    ])
  })

  test('a 4th question, a repeated one or an unknown one returns the same state', () => {
    const one = play(inChat(), { type: 'askQuestion', questionId: 'q1' })
    expect(reduce(one, { type: 'askQuestion', questionId: 'q1' })).toBe(one)
    expect(reduce(one, { type: 'askQuestion', questionId: 'nope' })).toBe(one)

    const three = play(one, { type: 'askQuestion', questionId: 'q2' }, { type: 'askQuestion', questionId: 'q3' })
    expect(reduce(three, { type: 'askQuestion', questionId: 'q4' })).toBe(three)
  })

  test('freeQuestionSent sets waiting and adds the question to both chats, only once', () => {
    const state = play(inChat(), { type: 'freeQuestionSent', text: '¿Y Rocco?' })
    expect(state.freeQuestion).toBe('waiting')
    expect(state.messages.A.at(-1)).toEqual({ id: 'free-question', from: 'player', text: '¿Y Rocco?' })
    expect(state.messages.B.at(-1)).toEqual({ id: 'free-question', from: 'player', text: '¿Y Rocco?' })
    expect(reduce(state, { type: 'freeQuestionSent', text: 'Otra' })).toBe(state) // review focus 1
  })

  test('no prepared question while the free question is waiting', () => {
    const state = play(inChat(), { type: 'freeQuestionSent', text: '¿Y Rocco?' })
    expect(reduce(state, { type: 'askQuestion', questionId: 'q1' })).toBe(state)
  })

  test('freeQuestionAnswered adds both answers and sets used', () => {
    const state = play(
      inChat(),
      { type: 'freeQuestionSent', text: '¿Y Rocco?' },
      { type: 'freeQuestionAnswered', grandson: 'Bien', scammer: 'Rocco está bárbaro' },
    )
    expect(state.freeQuestion).toBe('used')
    expect(state.messages.A.at(-1)).toEqual({ id: 'free-answer', from: 'contact', text: 'Rocco está bárbaro' })
    expect(state.messages.B.at(-1)).toEqual({ id: 'free-answer', from: 'contact', text: 'Bien' })
    expect(reduce(state, { type: 'freeQuestionSent', text: 'Otra' })).toBe(state)
  })

  test('freeQuestionRejected removes the question from both chats and sets available again', () => {
    const before = inChat()
    const state = play(before, { type: 'freeQuestionSent', text: '¿Y Rocco?' }, { type: 'freeQuestionRejected' })
    expect(state.freeQuestion).toBe('available')
    expect(state.messages).toEqual(before.messages)
  })

  test('readyToDecide waits for the free question, then adds both closings and goes to decision', () => {
    const waiting = play(inChat(), { type: 'freeQuestionSent', text: '¿Y Rocco?' })
    expect(reduce(waiting, { type: 'readyToDecide' })).toBe(waiting) // review focus 2

    const state = play(inChat(), { type: 'readyToDecide' })
    expect(state.phase).toBe('decision')
    expect(state.messages.A.at(-1)).toEqual({ id: 'closing', from: 'contact', text: 'Estafador cierre' })
    expect(state.messages.B.at(-1)).toEqual({ id: 'closing', from: 'contact', text: 'Nieto cierre' })
    expect(reduce(state, { type: 'askQuestion', questionId: 'q1' })).toBe(state)
  })

  test('confirmDecisions needs both decisions, then saves the ending and goes to ending', () => {
    const one = play(inChat(), { type: 'readyToDecide' }, { type: 'decide', contact: 'A', decision: 'help' })
    expect(reduce(one, { type: 'confirmDecisions' })).toBe(one)

    const state = play(
      one,
      { type: 'decide', contact: 'B', decision: 'help' },
      { type: 'decide', contact: 'A', decision: 'block' }, // can change until confirmed
      { type: 'confirmDecisions' },
    )
    expect(state.phase).toBe('ending')
    expect(state.endings).toEqual({ level1: 'win' })
  })

  test('startLevel clears messages, questions and decisions, and keeps the endings of other levels', () => {
    const ended = play(
      inChat(),
      { type: 'askQuestion', questionId: 'q1' },
      { type: 'freeQuestionSent', text: '¿Y Rocco?' },
      { type: 'freeQuestionAnswered', grandson: 'Bien', scammer: 'Bárbaro' },
      { type: 'readyToDecide' },
      { type: 'decide', contact: 'A', decision: 'help' },
      { type: 'decide', contact: 'B', decision: 'help' },
      { type: 'confirmDecisions' },
    )
    const state = reduce(ended, { type: 'startLevel', levelIndex: 1, grandsonId: 'A' })
    expect(state).toMatchObject({
      phase: 'intro',
      levelIndex: 1,
      grandsonId: 'A',
      askedQuestionIds: [],
      freeQuestion: 'available',
      messages: { A: [], B: [] },
      decisions: {},
      endings: { level1: 'moneyLost' },
    })
    expect(reduce(ended, { type: 'startLevel', levelIndex: 2, grandsonId: 'A' })).toBe(ended)
  })

  test('playAgain goes back home and keeps the chosen player', () => {
    const summary = play(
      inChat(),
      { type: 'readyToDecide' },
      { type: 'decide', contact: 'A', decision: 'block' },
      { type: 'decide', contact: 'B', decision: 'help' },
      { type: 'confirmDecisions' },
      { type: 'showSummary' },
    )
    expect(summary.phase).toBe('summary')
    expect(reduce(summary, { type: 'playAgain' })).toEqual({ ...createInitialState(), player: 'Rodolfo' })
  })

  test('an action outside its phase returns the same state', () => {
    const home = createInitialState()
    expect(reduce(home, { type: 'openChat' })).toBe(home)
    expect(reduce(home, { type: 'playAgain' })).toBe(home)
    const chat = inChat()
    expect(reduce(chat, { type: 'decide', contact: 'A', decision: 'help' })).toBe(chat)
    expect(reduce(chat, { type: 'start', player: 'Marta' })).toBe(chat)
  })
})

describe('views', () => {
  test('a chat view has its label and messages, and types only while the free question waits', () => {
    const chat = inChat()
    expect(toChatView(chat, 'B')).toEqual({ id: 'B', label: 'Número B', messages: chat.messages.B, isTyping: false })
    const waiting = play(chat, { type: 'freeQuestionSent', text: '¿Y Rocco?' })
    expect(toChatView(waiting, 'A').isTyping).toBe(true)
  })

  test('question options mark the asked ones', () => {
    const state = play(inChat(), { type: 'askQuestion', questionId: 'q3' })
    expect(toQuestionOptions(state, level1).map((o) => [o.id, o.asked])).toEqual([
      ['q1', false],
      ['q2', false],
      ['q3', true],
      ['q4', false],
    ])
    expect(toQuestionOptions(state, level1)[0]).toEqual({ id: 'q1', text: 'Pregunta q1', asked: false })
  })
})
