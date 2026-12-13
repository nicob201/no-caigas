import type { Level } from '../game/types'
import { phoneFacts, privateFacts } from './facts'

// Screen text is copied word for word from docs/levels.md.
export const level1: Level = {
  id: 'level1',
  title: 'Un número nuevo',
  intro:
    'Son las nueve de la noche. A tu nieto Tomás le robaron el celular. Te escriben dos números que no conocés, y los dos dicen ser él.',
  situation: {
    grandson:
      'Esta noche te robaron el celular y la plata que le tenías que dar a un amigo. Estás cerca de la terminal, con un teléfono que te prestó la señora de un kiosco, y necesitás que tu abue te preste esa plata. Estás nervioso.',
    scammer:
      'Fingís ser Tomás. Decís que te robaron el celular, que también se llevaron la plata que le tenías que dar a un amigo, que estás cerca de la facultad con un teléfono que te prestó un chico y que necesitás que tu abue te preste esa plata.',
  },
  openings: {
    grandson: [
      'Abue, soy Tomi. Recién me robaron el celu, te escribo de uno prestado.',
      'Encima se llevaron la plata que le tenía que dar a un amigo. ¿Me la podés prestar, porfa?',
    ],
    scammer: [
      'Abue, soy Tomi. Me robaron el celu a la salida de la facu.',
      'Estoy bien, pero me sacaron la plata que le debía a un amigo. ¿Me das una mano, porfa?',
    ],
  },
  questions: [
    {
      id: 'where',
      text: '¿Estás bien? ¿Dónde estás?',
      answers: {
        grandson: 'Sí, fue un susto nomás. Estoy por la terminal, creo, no conozco mucho acá.',
        scammer: 'Sí, abue, tranqui. Estoy cerca de la facu, en la parada.',
      },
      clue: false,
    },
    {
      id: 'phone',
      text: '¿De quién es este teléfono?',
      answers: {
        grandson: 'De la señora de un kiosco. Me lo prestó un toque y me está mirando.',
        scammer: 'De un pibe que me vio re mal y me lo prestó. Un genio.',
      },
      clue: false,
    },
    {
      id: 'amount',
      text: '¿Cuánta plata necesitás?',
      answers: {
        grandson: 'Es bastante, abue, me da re cosa. Fijate cuánto podés y después te la devuelvo.',
        scammer: 'Es un montón, abue, me da cosa pedirte. La semana que viene te la devuelvo.',
      },
      clue: false,
    },
    {
      id: 'call',
      text: '¿Te puedo llamar a este número?',
      answers: {
        grandson: 'Dale, pero rápido, que la señora lo necesita.',
        scammer: 'Uy, no me anda el micrófono. Escribime y lo resolvemos.',
      },
      clue: true,
    },
    {
      id: 'mom',
      text: '¿Le avisaste a tu mamá?',
      answers: {
        grandson: 'No, me va a matar. Llamala vos si querés, pero decile que estoy bien.',
        scammer: 'Está laburando, no la molestes. Después le cuento yo.',
      },
      clue: true,
    },
    {
      id: 'dog',
      text: '¿Cómo se llama tu perro?',
      answers: {
        grandson: '¿Rocco? ¿Me estás tomando examen, abue?',
        scammer: '¡Rocco! Ya quiero llegar a casa y verlo.',
      },
      clue: false,
    },
  ],
  closings: {
    grandson: 'Abue, tengo que devolver el celu. Si dudás, llamá a casa y preguntá, yo te espero acá.',
    scammer: 'Abue, ¿me la mandás ahora? Mi amigo me está esperando y no quiero quedar re mal.',
  },
  fallbacks: {
    grandson: 'Uf, abue, con los nervios no me acuerdo. Preguntame otra cosa o llamame.',
    scammer: 'Ay, abue, ahora no puedo pensar en eso. ¿Me ayudás y después charlamos?',
  },
  phoneFacts,
  privateFacts,
  clueText:
    'Tu nieto te dijo que, si dudabas, llamaras a casa. El estafador te apuró para que mandaras la plata en el momento.',
  lesson:
    'Si te escriben de un número nuevo, no te apures. Cortá la charla y llamá a otro familiar, a un número que ya tenías agendado. Una emergencia de verdad puede esperar cinco minutos.',
}
