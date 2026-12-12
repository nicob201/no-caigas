import type { Ending } from '../game/types'

// Shared by the three levels. Copied word for word from docs/levels.md.
export const endingTexts: Record<Ending, string> = {
  win: 'Ayudaste a Tomás y bloqueaste al estafador. Te tomaste el tiempo de comparar, y eso hizo la diferencia.',
  moneyLost:
    'Tomás recibió tu ayuda, pero el estafador también se llevó plata. Les pasa a muchas personas, y por eso conviene practicar acá.',
  stranded:
    'El estafador no consiguió nada, pero Tomás se quedó sin tu ayuda. Desconfiar está bien. El paso que falta es verificar.',
  worst:
    'La plata la recibió el estafador y Tomás se quedó sin ayuda. Estas estafas están hechas para confundir, y acá podés volver a intentarlo.',
}
