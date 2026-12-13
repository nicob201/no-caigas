import type { AskResult } from '../api/client'
import { levels } from '../content'
import { createInitialState, createReducer, drawGrandson } from '../game/engine'
import type { ContactId, Decision, Ending, GameAction, GameState, Level, LevelId, Player } from '../game/types'
import { Game } from '../Game'
import { notices } from './text'

// shortcut: a gallery of screens with sample data, for review on a phone and for the screen specs. App shows it for any
// #hash; task 13 moves the specs onto the game and removes it.

const reduce = createReducer(levels)
const play = (state: GameState, ...actions: GameAction[]) => actions.reduce(reduce, state)
const other = (id: ContactId): ContactId => (id === 'A' ? 'B' : 'A')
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

const atDecision = (levelIndex = 0) =>
  play(opened(levelIndex), ...ask(...levels[levelIndex].questions.slice(0, 2).map((q) => q.id)), { type: 'readyToDecide' })
// What the player chose for the grandson and for the scammer, for each ending.
const choicesFor: Record<Ending, [Decision, Decision]> = {
  win: ['help', 'block'],
  moneyLost: ['help', 'help'],
  stranded: ['block', 'block'],
  worst: ['block', 'help'],
}
// Plays the levels in order, each to the ending listed for it, and stops at the last ending.
const played = (endings: Ending[], player: Player = 'Marta') => () =>
  endings.reduce((state, ending, levelIndex) => {
    const [grandson, scammer] = choicesFor[ending]
    const decision = play(
      state,
      { type: 'startLevel', levelIndex, grandsonId: drawGrandson(Math.random()) },
      { type: 'openChat' },
      ...ask(...levels[levelIndex].questions.slice(0, 2).map((q) => q.id)),
      { type: 'readyToDecide' },
    )
    return play(
      decision,
      { type: 'decide', contact: decision.grandsonId, decision: grandson },
      { type: 'decide', contact: other(decision.grandsonId), decision: scammer },
      { type: 'confirmDecisions' },
    )
  }, play(createInitialState(), { type: 'start', player }))
const ended = (ending: Ending, levelIndex = 0) => played([...Array<Ending>(levelIndex).fill('win'), ending])
const summarized = (endings: Ending[], player?: Player) => () => play(played(endings, player)(), { type: 'showSummary' })
const intro = (levelIndex: number) => () =>
  play(
    createInitialState(),
    { type: 'start', player: 'Marta' },
    { type: 'startLevel', levelIndex, grandsonId: drawGrandson(Math.random()) },
  )

type Sample = {
  label: string
  state: () => GameState
  notice?: string
  noAudio?: boolean
  aiNeverAnswers?: boolean
  aiRejects?: boolean
  noStat?: boolean
  finish?: 'arrives' | 'fails' // the figure is asked for when the decisions are confirmed, and answers 41 or nothing
}

const samples: Record<string, Sample> = {
  home: { label: 'Inicio', state: createInitialState },
  'how-it-works': {
    label: 'Cómo se juega',
    state: () => play(createInitialState(), { type: 'start', player: 'Marta' }),
  },
  intro: { label: 'Intro del nivel 1', state: intro(0) },
  'intro-2': { label: 'Intro del nivel 2', state: intro(1) },
  'intro-3': { label: 'Intro del nivel 3', state: intro(2) },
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
  'stat-arrives': { label: 'Decisión: la estadística llega después del final', state: atDecision, finish: 'arrives' },
  'stat-fails': { label: 'Decisión: la estadística falla', state: atDecision, finish: 'fails' },
  'ending-win': { label: 'Final: lo resolviste', state: ended('win') },
  'ending-moneyLost': { label: 'Final: ayudaste a los dos', state: ended('moneyLost') },
  'ending-stranded': { label: 'Final: bloqueaste a los dos', state: ended('stranded') },
  'ending-worst': { label: 'Final: ayudaste al estafador', state: ended('worst') },
  'ending-last-level': { label: 'Final del último nivel', state: ended('win', levels.length - 1) },
  'ending-no-stat': { label: 'Final sin estadística', state: ended('win'), noStat: true },
  summary: { label: 'Resumen: 2 de 3', state: summarized(['win', 'stranded', 'win']) },
  'summary-none': { label: 'Resumen: ninguno', state: summarized(['worst', 'stranded', 'moneyLost']) },
  'summary-rodolfo': { label: 'Resumen: jugó Rodolfo', state: summarized(['win', 'stranded', 'win'], 'Rodolfo') },
  'summary-all': { label: 'Resumen: los 3', state: summarized(['win', 'win', 'win']) },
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
  const ask = (level: Level): Promise<AskResult> => {
    if (sample.aiNeverAnswers) return new Promise(() => {})
    const result: AskResult = sample.aiRejects ? { status: 'rejected' } : { status: 'answered', ...level.fallbacks }
    return wait(sample.aiRejects ? 1500 : 3500).then(() => result)
  }
  // Writes what it was asked to the console, for the specs, and answers after a while like the real one.
  const finish =
    sample.finish &&
    ((levelId: LevelId, ending: Ending) => {
      console.info(`finish ${levelId} ${ending}`)
      return wait(800).then(() => (sample.finish === 'arrives' ? 41 : undefined))
    })
  return (
    <Game
      start={sample.state}
      notice={sample.notice}
      ask={ask}
      onListen={() => wait(600).then(() => (sample.noAudio ? undefined : silence()))}
      finish={finish}
      fellForItPercent={sample.noStat || sample.finish ? undefined : 41}
    />
  )
}

export function Preview({ hash }: { hash: string }) {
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
