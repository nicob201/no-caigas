import { MAX_QUESTIONS } from '../game/engine'

// Copied word for word from the "Notices" section of docs/levels.md.
export const notices = {
  beforeFirstLevel:
    'Esta historia es ficticia. Algunas respuestas las escribe una inteligencia artificial. No escribas datos personales reales.',
  questionRejected: 'Esa pregunta no se puede enviar. Probá con otra, sin datos personales, teléfonos ni enlaces.',
  freeQuestionUsed: 'Ya usaste tu pregunta libre en este nivel.',
}

// The rest are the proposals in section 3 of docs/design-plan.md. Nico decides the final wording here.

export const levelOf = (levelNumber: number, totalLevels: number) => `Nivel ${levelNumber} de ${totalLevels}`

export const statusBarTimes = ['21:00', '17:40', '23:40'] // the time of the story in each level

export const chatText = {
  conversations: 'Conversaciones',
  conversationWith: (label: string) => `Conversación con el ${label}`,
  online: 'En línea',
  new: 'Nuevo',
  you: 'Vos',
  typing: (label: string) => `${label} está escribiendo`,
  slow: 'Está tardando un poco más que de costumbre. Ya llega.',
  sent: 'Enviado',
  read: 'Leído',
  askBoth: 'Preguntales a los dos',
  questionsLeft: (left: number) =>
    left === 1 ? `Te queda 1 de ${MAX_QUESTIONS} preguntas.` : `Te quedan ${left} de ${MAX_QUESTIONS} preguntas.`,
  noQuestionsLeft: `Ya hiciste tus ${MAX_QUESTIONS} preguntas. Cuando quieras, pasá a decidir.`,
  asked: 'Hecha',
  ownQuestion: 'Tu propia pregunta',
  ownQuestionHint: 'Una sola por nivel. Les llega a los dos.',
  ownQuestionLabel: 'Escribila acá, sin datos personales',
  characters: (count: number) => `${count} de 140`,
  sendToBoth: 'Enviar a los dos',
  waitingAnswers: 'Esperando las respuestas de los dos…',
  ask: 'Preguntar',
  questions: 'Preguntas',
  close: 'Cerrar',
  goDecide: 'Ir a decidir',
  waitForTyping: 'Esperá a que terminen de escribir.',
  reminderTitle: 'Todavía tenés tu pregunta libre',
  reminderText: 'Antes de decidir, podés preguntarles a los dos algo que se te ocurra.',
  reminderAsk: 'Hacer mi pregunta',
  reminderDecide: 'Decidir igual',
}

export const listenText = {
  ready: 'Escuchar',
  loading: 'Cargando…',
  playing: 'Detener',
  unavailable: 'Audio no disponible',
}
