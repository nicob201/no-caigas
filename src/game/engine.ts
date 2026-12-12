import type {
  ChatMessage,
  ChatView,
  ContactId,
  Decision,
  Ending,
  GameAction,
  GameState,
  Level,
  QuestionOption,
  Role,
} from './types'

export const MAX_QUESTIONS = 3

export function createInitialState(): GameState {
  return {
    phase: 'home',
    player: 'Marta',
    levelIndex: 0,
    grandsonId: 'A',
    askedQuestionIds: [],
    freeQuestion: 'available',
    messages: { A: [], B: [] },
    decisions: {},
    endings: {},
  }
}

export function drawGrandson(random: number): ContactId {
  return random < 0.5 ? 'A' : 'B'
}

export function resolveEnding(decisions: Record<ContactId, Decision>, grandsonId: ContactId): Ending {
  const scammerId = grandsonId === 'A' ? 'B' : 'A'
  const grandsonHelped = decisions[grandsonId] === 'help'
  const scammerHelped = decisions[scammerId] === 'help'
  if (grandsonHelped) return scammerHelped ? 'moneyLost' : 'win'
  return scammerHelped ? 'worst' : 'stranded'
}

// Appends to both chats the messages each role should see.
function addToBoth(state: GameState, make: (role: Role) => ChatMessage[]): GameState['messages'] {
  const role = (id: ContactId): Role => (id === state.grandsonId ? 'grandson' : 'scammer')
  return { A: [...state.messages.A, ...make(role('A'))], B: [...state.messages.B, ...make(role('B'))] }
}

export function createReducer(levels: Level[]) {
  return (state: GameState, action: GameAction): GameState => {
    const level = levels[state.levelIndex]
    const free = state.freeQuestion

    switch (action.type) {
      case 'start':
        if (state.phase !== 'home') return state
        return { ...state, phase: 'howItWorks', player: action.player }

      case 'startLevel':
        if (state.phase !== 'howItWorks' && state.phase !== 'ending') return state
        if (!levels[action.levelIndex]) return state
        return {
          ...state,
          phase: 'intro',
          levelIndex: action.levelIndex,
          grandsonId: action.grandsonId,
          askedQuestionIds: [],
          freeQuestion: 'available',
          messages: { A: [], B: [] },
          decisions: {},
        }

      case 'openChat':
        if (state.phase !== 'intro') return state
        return {
          ...state,
          phase: 'chat',
          messages: addToBoth(state, (role) =>
            level.openings[role].map((text, i) => ({ id: `opening-${i}`, from: 'contact', text })),
          ),
        }

      case 'askQuestion': {
        const question = level.questions.find((q) => q.id === action.questionId)
        const asked = state.askedQuestionIds
        if (state.phase !== 'chat' || free === 'waiting' || !question) return state
        if (asked.length >= MAX_QUESTIONS || asked.includes(question.id)) return state
        return {
          ...state,
          askedQuestionIds: [...asked, question.id],
          messages: addToBoth(state, (role) => [
            { id: `${question.id}-question`, from: 'player', text: question.text },
            { id: `${question.id}-answer`, from: 'contact', text: question.answers[role] },
          ]),
        }
      }

      case 'freeQuestionSent':
        if (state.phase !== 'chat' || free !== 'available') return state
        return {
          ...state,
          freeQuestion: 'waiting',
          messages: addToBoth(state, () => [{ id: 'free-question', from: 'player', text: action.text }]),
        }

      case 'freeQuestionAnswered':
        if (free !== 'waiting') return state
        return {
          ...state,
          freeQuestion: 'used',
          messages: addToBoth(state, (role) => [{ id: 'free-answer', from: 'contact', text: action[role] }]),
        }

      case 'freeQuestionRejected': {
        if (free !== 'waiting') return state
        const withoutQuestion = (id: ContactId) => state.messages[id].filter((m) => m.id !== 'free-question')
        return { ...state, freeQuestion: 'available', messages: { A: withoutQuestion('A'), B: withoutQuestion('B') } }
      }

      case 'readyToDecide':
        if (state.phase !== 'chat' || free === 'waiting') return state
        return {
          ...state,
          phase: 'decision',
          messages: addToBoth(state, (role) => [{ id: 'closing', from: 'contact', text: level.closings[role] }]),
        }

      case 'decide':
        if (state.phase !== 'decision') return state
        return { ...state, decisions: { ...state.decisions, [action.contact]: action.decision } }

      case 'confirmDecisions': {
        const { A, B } = state.decisions
        if (state.phase !== 'decision' || !A || !B) return state
        return {
          ...state,
          phase: 'ending',
          endings: { ...state.endings, [level.id]: resolveEnding({ A, B }, state.grandsonId) },
        }
      }

      case 'showSummary':
        if (state.phase !== 'ending') return state
        return { ...state, phase: 'summary' }

      case 'playAgain':
        if (state.phase !== 'summary') return state
        return { ...createInitialState(), player: state.player }
    }
  }
}

export function toChatView(state: GameState, id: ContactId): ChatView {
  // Pauses before prepared answers are a screen animation; only the AI makes the contact type.
  return { id, label: `Número ${id}`, messages: state.messages[id], isTyping: state.freeQuestion === 'waiting' }
}

export function toQuestionOptions(state: GameState, level: Level): QuestionOption[] {
  return level.questions.map(({ id, text }) => ({ id, text, asked: state.askedQuestionIds.includes(id) }))
}
