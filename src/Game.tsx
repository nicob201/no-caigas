import { useReducer, useState } from 'react'
import type { AskResult } from './api/client'
import { endingTexts, levels } from './content'
import {
  createInitialState,
  createReducer,
  drawGrandson,
  MAX_QUESTIONS,
  toChatView,
  toQuestionOptions,
} from './game/engine'
import { validateQuestion } from './game/question'
import type { ChatView, ContactId, GameState, Level } from './game/types'
import { ChatScreen } from './ui/ChatScreen'
import { DecisionScreen } from './ui/DecisionScreen'
import { EndingScreen } from './ui/EndingScreen'
import { HomeScreen } from './ui/HomeScreen'
import { HowItWorksScreen } from './ui/HowItWorksScreen'
import { LevelIntroScreen } from './ui/LevelIntroScreen'
import { SummaryScreen } from './ui/SummaryScreen'
import { notices } from './ui/text'

const reduce = createReducer(levels)

const other = (id: ContactId): ContactId => (id === 'A' ? 'B' : 'A')

type Props = {
  start?: () => GameState // where the game begins; the screen preview begins on any screen
  notice?: string // what the free question shows when the game begins
  ask: (level: Level, question: string) => Promise<AskResult> // never rejects
  onListen?: (text: string) => Promise<string | undefined> // without it, the messages have no "Escuchar"
  fellForItPercent?: number // without it, the ending has no statistic
}

// The rules, the content and the screens, connected. What reaches outside (the AI, the voice, the statistic) comes in as props.
export function Game({ start = createInitialState, notice: firstNotice, ask, onListen, fellForItPercent }: Props) {
  const [state, dispatch] = useReducer(reduce, undefined, start)
  const [notice, setNotice] = useState(firstNotice)
  const level = levels[state.levelIndex]

  const startLevel = (levelIndex: number) => {
    setNotice(undefined) // the notice of a rejected question belongs to the level where it happened
    dispatch({ type: 'startLevel', levelIndex, grandsonId: drawGrandson(Math.random()) })
  }
  const retry = () => startLevel(state.levelIndex)
  const next = () => (state.levelIndex + 1 < levels.length ? startLevel(state.levelIndex + 1) : dispatch({ type: 'showSummary' }))

  function askFree(text: string) {
    const check = validateQuestion(text)
    setNotice(check.ok ? undefined : notices.questionRejected)
    if (!check.ok) return
    dispatch({ type: 'freeQuestionSent', text: check.text })
    ask(level, check.text).then((result) => {
      if (result.status === 'answered') return dispatch({ type: 'freeQuestionAnswered', grandson: result.grandson, scammer: result.scammer })
      dispatch({ type: 'freeQuestionRejected' })
      setNotice(notices.questionRejected)
    })
  }

  const chats: [ChatView, ChatView] = [toChatView(state, 'A'), toChatView(state, 'B')]
  const ending = state.endings[level.id]

  if (state.phase === 'home')
    return <HomeScreen player={state.player} onStart={(player) => dispatch({ type: 'start', player })} />

  if (state.phase === 'howItWorks') return <HowItWorksScreen onContinue={() => startLevel(0)} />

  if (state.phase === 'intro')
    return (
      <LevelIntroScreen
        levelNumber={state.levelIndex + 1}
        totalLevels={levels.length}
        title={level.title}
        intro={level.intro}
        onContinue={() => dispatch({ type: 'openChat' })}
      />
    )

  if (state.phase === 'summary')
    return (
      <SummaryScreen
        results={levels.flatMap((l) => {
          const endingOfLevel = state.endings[l.id]
          return endingOfLevel ? [{ title: l.title, ending: endingOfLevel }] : []
        })}
        solved={levels.filter((l) => state.endings[l.id] === 'win').length}
        onPlayAgain={() => dispatch({ type: 'playAgain' })}
      />
    )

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

  // Only here does a screen learn who the scammer was.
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
          fellForItPercent,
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
      onAskFree={askFree}
      onReady={() => dispatch({ type: 'readyToDecide' })}
      onListen={onListen}
    />
  )
}
