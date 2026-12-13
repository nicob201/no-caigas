// The contract shared by the rules, the content, the screens and the Lambda functions.

export type Role = 'grandson' | 'scammer'
export type ContactId = 'A' | 'B'
export type LevelId = 'level1' | 'level2' | 'level3'
export type Decision = 'help' | 'block'
export type Ending = 'win' | 'moneyLost' | 'stranded' | 'worst'

export type Level = {
  id: LevelId
  title: string
  intro: string
  situation: Record<Role, string> // what this character is living, or pretending, in this level
  openings: Record<Role, string[]>
  questions: { id: string; text: string; answers: Record<Role, string>; clue: boolean }[]
  closings: Record<Role, string>
  fallbacks: Record<Role, string>
  phoneFacts: string[]
  privateFacts: { text: string; keywords: string[] }[]
  clueText: string
  lesson: string
}

// What the screens receive. They never learn who the scammer is before the ending.

export type ChatMessage = { id: string; from: 'contact' | 'player'; text: string }

export type ChatView = {
  id: ContactId
  label: string // "Número A"
  messages: ChatMessage[]
  isTyping: boolean
}

export type QuestionOption = { id: string; text: string; asked: boolean }

export type EndingView = {
  ending: Ending
  endingText: string
  scammer: ContactId
  clue: string
  lesson: string
  fellForItPercent?: number // hide the block when it is missing
}

// Game state

export type Phase = 'home' | 'howItWorks' | 'intro' | 'chat' | 'decision' | 'ending' | 'summary'
export type Player = 'Marta' | 'Rodolfo'
export type FreeQuestionStatus = 'available' | 'waiting' | 'used'

export type GameState = {
  phase: Phase
  player: Player
  levelIndex: number
  grandsonId: ContactId
  askedQuestionIds: string[]
  freeQuestion: FreeQuestionStatus
  messages: Record<ContactId, ChatMessage[]>
  decisions: Partial<Record<ContactId, Decision>>
  endings: Partial<Record<LevelId, Ending>>
}

export type GameAction =
  | { type: 'start'; player: Player }
  | { type: 'startLevel'; levelIndex: number; grandsonId: ContactId } // goes to 'intro', also used to retry
  | { type: 'openChat' }
  | { type: 'askQuestion'; questionId: string }
  | { type: 'freeQuestionSent'; text: string }
  | { type: 'freeQuestionAnswered'; grandson: string; scammer: string }
  | { type: 'freeQuestionRejected' }
  | { type: 'readyToDecide' }
  | { type: 'decide'; contact: ContactId; decision: Decision }
  | { type: 'confirmDecisions' }
  | { type: 'showSummary' }
  | { type: 'playAgain' }
