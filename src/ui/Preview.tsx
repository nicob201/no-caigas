import { useEffect, useReducer, useState } from 'react'
import { endingTexts, levels } from '../content'
import {
  createInitialState,
  createReducer,
  drawGrandson,
  MAX_QUESTIONS,
  toChatView,
  toQuestionOptions,
} from '../game/engine'
import { validateQuestion } from '../game/question'
import type { ChatView, ContactId, Decision, Ending, GameAction, GameState } from '../game/types'
import { ChatScreen } from './ChatScreen'
import { DecisionScreen } from './DecisionScreen'
import { EndingScreen } from './EndingScreen'
import { notices } from './text'

// shortcut: a gallery of screens with sample data, for review on a phone; task 6 replaces it with the game.

const reduce = createReducer(levels)
const play = (state: GameState, ...actions: GameAction[]) => actions.reduce(reduce, state)
const ask = (...questionIds: string[]): GameAction[] => questionIds.map((questionId) => ({ type: 'askQuestion', questionId }))
const freeQuestion = (text: string): GameAction[] => [
  { type: 'freeQuestionSent', text },
  { type: 'freeQuestionAnswered', ...levels[0].fallbacks },
]
const opened = (levelIndex = 0) =>
  play(
    createInitialState(),
    { type: 'start', player: 'Marta' },
    { type: 'startLevel', levelIndex, grandsonId: drawGrandson(Math.random()) },
    { type: 'openChat' },
  )

const other = (id: ContactId): ContactId => (id === 'A' ? 'B' : 'A')
const atDecision = (levelIndex = 0) =>
  play(opened(levelIndex), ...ask(...levels[levelIndex].questions.slice(0, 2).map((q) => q.id)), { type: 'readyToDecide' })
// What the player chose for the grandson and for the scammer, for each ending.
const choicesFor: Record<Ending, [Decision, Decision]> = {
  win: ['help', 'block'],
  moneyLost: ['help', 'help'],
  stranded: ['block', 'block'],
  worst: ['block', 'help'],
}
const ended = (ending: Ending, levelIndex = 0) => () => {
  const state = atDecision(levelIndex)
  const [grandson, scammer] = choicesFor[ending]
  return play(
    state,
    { type: 'decide', contact: state.grandsonId, decision: grandson },
    { type: 'decide', contact: other(state.grandsonId), decision: scammer },
    { type: 'confirmDecisions' },
  )
}

type Sample = {
  label: string
  state: () => GameState
  notice?: string
  noAudio?: boolean
  aiNeverAnswers?: boolean
  aiRejects?: boolean
  noStat?: boolean
}

const samples: Record<string, Sample> = {
  chat: { label: 'Chat recién abierto', state: opened },
  'chat-asked': { label: 'Chat con una pregunta hecha', state: () => play(opened(), ...ask('where')) },
  'chat-waiting': {
    label: 'Chat esperando a la IA',
    state: () => play(opened(), ...ask('where'), { type: 'freeQuestionSent', text: '¿Cómo se llama la señora del kiosco?' }),
    aiNeverAnswers: true,
  },
  'chat-rejected': {
    label: 'Chat con la pregunta libre rechazada',
    state: () => play(opened(), ...ask('where')),
    notice: notices.questionRejected,
  },
  'chat-done': {
    label: 'Chat sin preguntas',
    state: () => play(opened(), ...ask('where', 'phone', 'call'), ...freeQuestion('¿Qué comiste hoy?')),
  },
  'chat-ai-rejects': { label: 'Chat donde la IA rechaza la pregunta libre', state: opened, aiRejects: true },
  'chat-no-audio': { label: 'Chat sin audio', state: () => play(opened(), ...ask('where')), noAudio: true },
  decision: { label: 'Decisión', state: atDecision },
  'ending-win': { label: 'Final: lo resolviste', state: ended('win') },
  'ending-moneyLost': { label: 'Final: ayudaste a los dos', state: ended('moneyLost') },
  'ending-stranded': { label: 'Final: bloqueaste a los dos', state: ended('stranded') },
  'ending-worst': { label: 'Final: ayudaste al estafador', state: ended('worst') },
  'ending-last-level': { label: 'Final del último nivel', state: ended('win', levels.length - 1) },
  'ending-no-stat': { label: 'Final sin estadística', state: ended('win'), noStat: true },
}

// Two seconds of silence, so "Escuchar" can go through all its states without the backend.
function silence() {
  const rate = 8000
  const length = rate * 2
  const bytes = new Uint8Array(44 + length).fill(128, 44)
  const view = new DataView(bytes.buffer)
  const ascii = (at: number, text: string) => [...text].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
  ascii(0, 'RIFF')
  view.setUint32(4, 36 + length, true)
  ascii(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate, true)
  view.setUint16(32, 1, true)
  view.setUint16(34, 8, true)
  ascii(36, 'data')
  view.setUint32(40, length, true)
  return URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }))
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function GamePreview({ sample }: { sample: Sample }) {
  const [state, dispatch] = useReducer(reduce, undefined, sample.state)
  const [notice, setNotice] = useState(sample.notice)
  const level = levels[state.levelIndex]

  useEffect(() => {
    if (state.freeQuestion !== 'waiting' || sample.aiNeverAnswers) return
    const id = setTimeout(
      () => {
        if (!sample.aiRejects) return dispatch({ type: 'freeQuestionAnswered', ...level.fallbacks })
        dispatch({ type: 'freeQuestionRejected' })
        setNotice(notices.questionRejected)
      },
      sample.aiRejects ? 1500 : 3500,
    )
    return () => clearTimeout(id)
  }, [state.freeQuestion, sample.aiNeverAnswers, sample.aiRejects, level])

  // The level intro and the summary come in the next pull request, so "retry" reopens the chat sample.
  const retry = () => {
    location.hash = 'chat'
  }
  const next = () => {
    location.hash = ''
  }
  const onListen = () => wait(600).then(() => (sample.noAudio ? undefined : silence()))
  const chats: [ChatView, ChatView] = [toChatView(state, 'A'), toChatView(state, 'B')]
  const ending = state.endings[level.id]

  if (state.phase === 'decision')
    return (
      <DecisionScreen
        chats={chats}
        decisions={state.decisions}
        onDecide={(contact, decision) => dispatch({ type: 'decide', contact, decision })}
        onConfirm={() => dispatch({ type: 'confirmDecisions' })}
        onListen={onListen}
      />
    )

  if (state.phase === 'ending' && ending)
    return (
      <EndingScreen
        levelNumber={state.levelIndex + 1}
        totalLevels={levels.length}
        title={level.title}
        view={{
          ending,
          endingText: endingTexts[ending],
          scammer: other(state.grandsonId),
          clue: level.clueText,
          lesson: level.lesson,
          fellForItPercent: sample.noStat ? undefined : 41,
        }}
        decisions={state.decisions}
        onRetry={retry}
        onNext={next}
      />
    )

  return (
    <ChatScreen
      levelNumber={state.levelIndex + 1}
      totalLevels={levels.length}
      title={level.title}
      player={state.player}
      chats={chats}
      questions={toQuestionOptions(state, level)}
      questionsLeft={MAX_QUESTIONS - state.askedQuestionIds.length}
      freeQuestion={state.freeQuestion}
      freeQuestionNotice={notice}
      onAsk={(questionId) => dispatch({ type: 'askQuestion', questionId })}
      onAskFree={(text) => {
        const check = validateQuestion(text)
        setNotice(check.ok ? undefined : notices.questionRejected)
        if (check.ok) dispatch({ type: 'freeQuestionSent', text: check.text })
      }}
      onReady={() => dispatch({ type: 'readyToDecide' })}
      onListen={onListen}
    />
  )
}

export function Preview() {
  const [hash, setHash] = useState(() => location.hash.slice(1))
  useEffect(() => {
    const update = () => setHash(location.hash.slice(1))
    addEventListener('hashchange', update)
    return () => removeEventListener('hashchange', update)
  }, [])

  const sample = samples[hash]
  if (sample) return <GamePreview key={hash} sample={sample} />
  return (
    <main className="sheet stack">
      <h1>Vista previa</h1>
      <ul className="stack-small">
        {Object.entries(samples).map(([key, { label }]) => (
          <li key={key}>
            <a href={`#${key}`}>{label}</a>
          </li>
        ))}
      </ul>
    </main>
  )
}
