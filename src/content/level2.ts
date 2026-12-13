import type { Level } from '../game/types'
import { phoneFacts, privateFacts } from './facts'

// Screen text is copied word for word from docs/levels.md.
export const level2: Level = {
  id: 'level2',
  title: 'Sabe todo de vos',
  intro: 'Pasaron dos días. Tomás está bien y compró un chip nuevo. Hoy te escriben dos números, y los dos dicen ser el suyo.',
  situation: {
    grandson:
      'Ya estás bien después del robo y tenés chip nuevo. Querés comprarle un celular usado a un compañero. Estás tranquilo: tu compañero te guarda el celular sin problema, así que si tu abue quiere esperar o pensarlo, te parece bien.',
    scammer:
      'Fingís ser Tomás. Decís que tenés chip nuevo, que viste publicado un celular usado y que necesitás dejar la seña hoy.',
  },
  openings: {
    grandson: [
      'Abue, soy Tomi. Este es mi número nuevo, agendalo.',
      'Vi un celu usado re barato. ¿Me prestás una parte? Te la devuelvo de a poco.',
    ],
    scammer: [
      'Abue, soy Tomi, ya tengo chip nuevo. Qué lindo estuvo el domingo con los ravioles.',
      'Te quería pedir una mano para comprarme otro celu.',
    ],
  },
  questions: [
    {
      id: 'which',
      text: '¿Qué celular vas a comprar?',
      answers: {
        grandson: 'Uno usado, de un compañero. Nada del otro mundo.',
        scammer: 'Uno usado que vi publicado. Está joya.',
      },
      clue: false,
    },
    {
      id: 'football',
      text: '¿Seguís yendo a fútbol?',
      answers: {
        grandson: 'Esta semana no fui. Con lo del robo no tenía ganas.',
        scammer: 'Sí, abue, los jueves, como siempre.',
      },
      clue: false,
    },
    {
      id: 'sunday',
      text: '¿Qué comimos el domingo?',
      answers: {
        grandson: 'Ravioles con manteca, porque se nos quemó la salsa. No le cuentes a mamá.',
        scammer: 'Ravioles, abue. La mesa estaba re linda, hasta le saqué una foto.',
      },
      clue: true,
    },
    {
      id: 'mom',
      text: '¿Cómo se llama tu mamá?',
      answers: {
        grandson: 'Laura. ¿Estás bien, abue?',
        scammer: 'Laura, abue. Ni que me fuera a olvidar.',
      },
      clue: false,
    },
    {
      id: 'visit',
      text: '¿Pasás por casa y lo hablamos?',
      answers: {
        grandson: 'Sí, paso a la tarde. ¿Hay algo rico?',
        scammer: 'Hoy no llego, abue. El finde paso seguro.',
      },
      clue: true,
    },
    {
      id: 'broke',
      text: '¿Te acordás de qué rompiste de chico en casa?',
      answers: {
        grandson: 'La radio de la cocina. Dijimos que eso no lo contábamos más.',
        scammer: 'Uh, rompía de todo. ¿Cuál de todas decís?',
      },
      clue: true,
    },
  ],
  closings: {
    grandson: 'Tranqui, abue, no hay apuro. Pensalo y lo vemos cuando pase por tu casa.',
    scammer: '¿Y, abue? Yo sé que siempre me bancás. Si no lo seño hoy, lo pierdo.',
  },
  fallbacks: {
    grandson: 'Ni idea, abue, de eso no me acuerdo. ¿Te llamo y hablamos?',
    scammer: '¿Eso qué tiene que ver, abue? Ayudame con la seña y después te cuento todo.',
  },
  phoneFacts,
  privateFacts,
  clueText:
    'El estafador sabía cosas de tu familia porque estaban en el celular robado: fotos, chats y contactos. Tu nieto no te apuró y prefirió hablarlo en persona.',
  lesson:
    'Que alguien sepa datos de tu familia no prueba quién es. Preguntá algo que nunca se haya escrito ni fotografiado, o elijan en familia una palabra clave para las emergencias.',
}
