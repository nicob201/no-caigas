import { MAX_QUESTIONS } from '../game/engine'
import type { ContactId, Ending } from '../game/types'

// Copied word for word from the "Notices" section of docs/levels.md.
export const notices = {
  beforeFirstLevel:
    'Esta historia es ficticia. Algunas respuestas las escribe una inteligencia artificial. No escribas datos personales reales.',
  questionRejected: 'Esa pregunta no se puede enviar. Probá con otra, sin datos personales, teléfonos ni enlaces.',
  freeQuestionUsed: 'Ya usaste tu pregunta libre en este nivel.',
  // Instead of beforeFirstLevel where there is no free question: nothing to type and no AI to warn about.
  fictionalStory: 'Esta historia es ficticia.',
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

export const contactLabel = (id: ContactId) => `Número ${id}` // the same label the chats use

export const decisionText = {
  title: '¿A quién ayudás?',
  intro: 'Los dos te mandaron un último mensaje. Podés cambiar tu elección hasta confirmar.',
  numbers: 'Números',
  notChosen: 'Sin elegir',
  lastMessage: 'Su último mensaje',
  wholeConversation: 'Ver toda la conversación',
  whatToDo: (label: string) => `¿Qué hacés con el ${label}?`,
  help: 'Ayudar',
  block: 'Bloquear',
  confirm: 'Confirmar mi decisión',
  missingOne: (label: string) => `Falta elegir qué hacer con el ${label}.`,
  missingBoth: 'Elegí qué hacer con los dos números.',
}

export const endingScreenText = {
  titles: {
    win: 'Lo resolviste',
    moneyLost: 'Ayudaste a los dos',
    stranded: 'Bloqueaste a los dos',
    worst: 'Ayudaste al estafador',
  } satisfies Record<Ending, string>,
  levelAndTitle: (levelNumber: number, totalLevels: number, title: string) =>
    `${levelOf(levelNumber, totalLevels)}: ${title}`,
  grandson: 'Era Tomás, tu nieto',
  scammer: 'Era el estafador',
  helped: 'Lo ayudaste',
  blocked: 'Lo bloqueaste',
  clue: 'La pista',
  lesson: 'Si te pasa de verdad',
  seeLesson: 'Ver qué hacer',
  stat: (percent: number) =>
    `En el ${percent} % de las partidas de este nivel le mandaron plata al estafador.`,
  next: (levelNumber: number) => `Seguir al nivel ${levelNumber}`,
  summary: 'Ver el resumen',
  retry: 'Volver a jugar este nivel',
}

export const homeText = {
  name: 'No caigas',
  premise: 'Dos números dicen ser tu nieto. Uno miente.',
  goal: 'Descubrí a quién ayudar y a quién bloquear.',
  whoPlays: '¿Con quién jugás?',
  start: 'Empezar',
}

export const howItWorksText = {
  title: 'Cómo se juega',
  steps: (withFreeQuestion: boolean) => [
    'Te escriben dos números. Los dos dicen ser Tomás.',
    `Elegí 3 preguntas${withFreeQuestion ? ' y escribí una tuya' : ''}. Les llegan a los dos, así podés comparar.`,
    'Decidí a quién ayudar y a quién bloquear.',
  ],
  noClock: 'No hay reloj. Tomate el tiempo que necesites.',
  start: 'Empezar el nivel 1',
}

export const introText = {
  open: 'Ver los mensajes',
}

// The advice and the closing line are copied word for word from the "Final summary" section of docs/levels.md.
export const summaryText = {
  solved: (solved: number, total: number) => `Resolviste ${solved} de ${total} casos`,
  level: (levelNumber: number, title: string) => `Nivel ${levelNumber}: ${title}`,
  seeAdvice: 'Ver qué recordar',
  rememberTitle: 'Para recordar',
  advice: [
    { lead: 'Frená.', text: 'Si te apuran, es una señal de alerta.' },
    { lead: 'Verificá.', text: 'Llamá vos a alguien de la familia, a un número que ya tenías agendado.' },
    { lead: 'Contalo.', text: 'Hablalo con alguien antes de mandar plata.' },
    { lead: 'Acuerden una palabra clave', text: 'en familia. No la escriban en ningún chat.' },
  ],
  closing: 'Mostrale este juego a alguien que quieras cuidar.',
  playAgain: 'Jugar de nuevo',
}
