import type { Level } from '../game/types'
import { phoneFacts, privateFacts } from './facts'

// Screen text is copied word for word from docs/levels.md.
export const level3: Level = {
  id: 'level3',
  title: 'No le digas a nadie',
  intro: 'Es sábado a la noche. Tomás salió y quedó en avisarte cuando llegara. Te escriben dos números que no conocés.',
  situation: {
    grandson:
      'Te resbalaste en moto con tu amigo Fede. Estás en el hospital que queda cerca de casa. Te duele la muñeca, no es nada grave. Tu celular se quedó sin batería. Estás nervioso. Pediste que tu mamá no se entere todavía para no asustarla, pero si tu abue quiere avisarle o llamarla, le decís que sí en el momento, aunque te rete.',
    scammer:
      'Fingís ser Tomás. Decís que tuviste un accidente, que estás solo en una clínica que no sabés cómo se llama y que tenés que pagar una placa.',
  },
  openings: {
    grandson: [
      'Abue, soy Tomi. Me quedé sin batería, te escribo del celu de un amigo.',
      'Nos caímos de la moto y estoy en la guardia. No le digas a mamá todavía, ¿me ayudás con los remedios?',
    ],
    scammer: [
      'Abue, soy Tomás. No te asustes, tuve un accidente y estoy en la guardia.',
      'Estoy bien, pero tengo que pagar una placa. Que quede entre nosotros, por favor.',
    ],
  },
  questions: [
    {
      id: 'what',
      text: '¿Qué te pasó?',
      answers: {
        grandson: 'Nos resbalamos con la moto. Me duele la muñeca, nada más.',
        scammer: 'Me caí y me golpeé el brazo. Me tienen que hacer una placa.',
      },
      clue: false,
    },
    {
      id: 'hospital',
      text: '¿En qué hospital estás?',
      answers: {
        grandson: 'En el que queda cerca de casa. Vení si querés, pero tengo para rato.',
        scammer: 'En una clínica, no sé el nombre. Me trajeron y no vi el cartel.',
      },
      clue: true,
    },
    {
      id: 'company',
      text: '¿Quién está con vos?',
      answers: {
        grandson: 'Fede, el dueño del celu. ¿Te lo paso?',
        scammer: 'Nadie, abue. Por eso te escribo a vos.',
      },
      clue: true,
    },
    {
      id: 'mom',
      text: '¿Por qué no le avisamos a tu mamá?',
      answers: {
        grandson: 'Porque se asusta. Pero avisale si querés, me reta y listo.',
        scammer: 'No, por favor, se va a poner mal. Prometeme que no le decís.',
      },
      clue: true,
    },
    {
      id: 'money',
      text: '¿Para qué es la plata?',
      answers: {
        grandson: 'Para los remedios y el viaje de vuelta. No es mucho.',
        scammer: 'Para la placa. Me la hacen apenas esté el pago.',
      },
      clue: false,
    },
    {
      id: 'proof',
      text: '¿Cómo sé que sos vos?',
      answers: {
        grandson: 'Preguntame lo que quieras, abue. Igual entiendo que dudes.',
        scammer: '¿No me reconocés, abue? Me duele que dudes de mí justo ahora.',
      },
      clue: true,
    },
  ],
  closings: {
    grandson: 'Bueno, abue, contale a mamá si te deja más en paz. Que me rete, qué le vamos a hacer.',
    scammer: 'Abue, no le cuentes a nadie, por favor. Confío en vos, ¿me lo mandás ahora?',
  },
  fallbacks: {
    grandson: 'No sé, abue, estoy medio dormido con el calmante. Llamá a este número y te atiende Fede.',
    scammer: 'Abue, me siento mal, no me hagas pensar ahora. ¿Me ayudás con la placa?',
  },
  phoneFacts,
  privateFacts,
  clueText:
    'Los dos te pidieron discreción, pero tu nieto aceptó que le contaras a la mamá. El estafador necesitaba que no hablaras con nadie.',
  lesson:
    'Cuando alguien te pide plata y también que no le cuentes a nadie, ese es el momento de contarle a alguien. Cortá la charla y hablalo con una persona de confianza antes de hacer nada.',
}
