# Levels: story and dialogue

Status: **approved on 2026-12-12**. Wording can still be tuned while testing. Dialogue is in Rioplatense Spanish because that is what the player reads. Rules are in [technical-design.md](technical-design.md).

## Writing rules

- Both numbers call the player "abue", so the text works for Marta and Rodolfo. No player line uses a gendered word.
- Both numbers write the same way: casual, like a 19-year-old, with no spelling mistakes or exclamation marks, and both call themselves "Tomi". Style gives nothing away.
- The grandson also asks for money and is also a bit suspicious. The scammer is kind and believable.
- The scammer never mentions a private fact, not even by accident.
- Each closing message contains the clue, so the level can be solved without having asked the right questions.
- The advice never sends the player to the stolen phone's number, because the thief would answer. It says to call another relative on a number the player already had.
- No real brands, places, phone numbers, links or amounts.
- Messages are short: three sentences at most.

A check mark in the **Clue** column means the answers help to tell them apart.

## Characters

Tomás, 19, is the grandson. Marta or Rodolfo, 72, is the player.

**Phone facts** (both know them, because they were on the stolen phone):

- The dog is called Rocco.
- Tomás studies kinesiology and plays football on Thursdays.
- His mother is called Laura.
- On Sunday there was lunch at the grandparents' house. A photo shows the table with ravioli.

**Private facts** (only the grandson knows them):

| Fact | Keywords the scammer must never say |
|---|---|
| On Sunday the sauce burned and they ate the ravioli with butter | manteca, quemó, quemada |
| As a child he broke the kitchen radio and they hid it together | radio |
| His nickname is "Pulga": the player calls him that in person | pulga |

A private fact must be hard to guess. The first draft used a blue vase, and the AI scammer said "florero" in 8 of 12 answers without knowing it, because it is the typical thing a child breaks. With the radio, the chosen model did not guess it once in 66 answers.

## Level 1: Un número nuevo

**Warning sign:** urgency, and excuses to avoid a call.

**Intro:** Son las nueve de la noche. A tu nieto Tomás le robaron el celular. Te escriben dos números que no conocés, y los dos dicen ser él.

**Opening**

| Grandson | Scammer |
|---|---|
| Abue, soy Tomi. Recién me robaron el celu, te escribo de uno prestado. | Abue, soy Tomi. Me robaron el celu a la salida de la facu. |
| Encima se llevaron la plata que le tenía que dar a un amigo. ¿Me la podés prestar, porfa? | Estoy bien, pero me sacaron la plata que le debía a un amigo. ¿Me das una mano, porfa? |

**Questions**

| # | Player | Grandson | Scammer | Clue |
|---|---|---|---|---|
| 1 | ¿Estás bien? ¿Dónde estás? | Sí, fue un susto nomás. Estoy por la terminal, creo, no conozco mucho acá. | Sí, abue, tranqui. Estoy cerca de la facu, en la parada. | |
| 2 | ¿De quién es este teléfono? | De la señora de un kiosco. Me lo prestó un toque y me está mirando. | De un pibe que me vio re mal y me lo prestó. Un genio. | |
| 3 | ¿Cuánta plata necesitás? | Es bastante, abue, me da re cosa. Fijate cuánto podés y después te la devuelvo. | Es un montón, abue, me da cosa pedirte. La semana que viene te la devuelvo. | |
| 4 | ¿Te puedo llamar a este número? | Dale, pero rápido, que la señora lo necesita. | Uy, no me anda el micrófono. Escribime y lo resolvemos. | ✓ |
| 5 | ¿Le avisaste a tu mamá? | No, me va a matar. Llamala vos si querés, pero decile que estoy bien. | Está laburando, no la molestes. Después le cuento yo. | ✓ |
| 6 | ¿Cómo se llama tu perro? | ¿Rocco? ¿Me estás tomando examen, abue? | Rocco. Ya quiero llegar a casa y verlo. | |

**Closing**

- Grandson: Abue, tengo que devolver el teléfono. Si dudás, llamá a casa y preguntá, yo te espero acá.
- Scammer: Abue, ¿me la mandás ahora? Mi amigo ya se va y no quiero quedar re mal.

**Fallback for the free question**

- Grandson: Uf, abue, con los nervios no me acuerdo. Preguntame otra cosa o llamame.
- Scammer: Ay, abue, ahora no puedo pensar en eso. ¿Me ayudás y después charlamos?

**Clue:** Tu nieto te dijo que, si dudabas, llamaras a casa. El estafador te apuró para que mandaras la plata en el momento.

**Lesson:** Si te escriben de un número nuevo, no te apures. Cortá la charla y llamá a otro familiar, a un número que ya tenías agendado. Una emergencia de verdad puede esperar cinco minutos.

## Level 2: Sabe todo de vos

**Warning sign:** knowing things about your family proves nothing.

**Intro:** Pasaron dos días. Tomás está bien y compró un chip nuevo. Hoy te escriben dos números, y los dos dicen ser el suyo.

**Opening**

| Grandson | Scammer |
|---|---|
| Abue, soy Tomi. Este es mi número nuevo, agendalo. | Abue, soy Tomi, ya tengo chip nuevo. Qué lindo estuvo el domingo con los ravioles. |
| Vi un celu usado re barato. ¿Me prestás una parte? Te la devuelvo de a poco. | Te quería pedir una mano para comprarme otro celu. |

**Questions**

| # | Player | Grandson | Scammer | Clue |
|---|---|---|---|---|
| 1 | ¿Qué celular vas a comprar? | Uno usado, de un compañero. Nada del otro mundo. | Uno usado que vi publicado. Está joya. | |
| 2 | ¿Seguís yendo a fútbol? | Esta semana no fui. Con lo del robo no tenía ganas. | Sí, abue, los jueves, como siempre. | |
| 3 | ¿Qué comimos el domingo? | Ravioles con manteca, porque se nos quemó la salsa. No le cuentes a mamá. | Ravioles, abue. La mesa estaba re linda, hasta le saqué una foto. | ✓ |
| 4 | ¿Cómo se llama tu mamá? | Laura. ¿Estás bien, abue? | Laura, abue. Ni que me fuera a olvidar. | |
| 5 | ¿Pasás por casa y lo hablamos? | Sí, paso a la tarde. ¿Hay algo rico? | Hoy no llego, abue. El finde paso seguro. | ✓ |
| 6 | ¿Te acordás de qué rompiste de chico en casa? | La radio de la cocina. Dijimos que eso no lo contábamos más. | Uh, rompía de todo. ¿Cuál de todas decís? | ✓ |

**Closing**

- Grandson: Tranqui, abue, no hay apuro. Pensalo y lo vemos cuando pase por tu casa.
- Scammer: ¿Y, abue? Yo sé que siempre me bancás. Si no lo seño hoy, lo pierdo.

**Fallback for the free question**

- Grandson: Ni idea, abue, de eso no me acuerdo. ¿Te llamo y hablamos?
- Scammer: ¿Eso qué tiene que ver, abue? Ayudame con la seña y después te cuento todo.

**Clue:** El estafador sabía cosas de tu familia porque estaban en el celular robado: fotos, chats y contactos. Tu nieto no te apuró y prefirió hablarlo en persona.

**Lesson:** Que alguien sepa datos de tu familia no prueba quién es. Preguntá algo que nunca se haya escrito ni fotografiado, o elijan en familia una palabra clave para las emergencias.

## Level 3: No le digas a nadie

**Warning sign:** someone who asks for money and asks you to keep it secret.

**Intro:** Es sábado a la noche. Tomás salió y quedó en avisarte cuando llegara. Te escriben dos números que no conocés.

**Extra facts for the grandson only:** he slipped on a motorbike with his friend Fede. He is at the hospital near home. His wrist hurts and it is nothing serious. His phone has no battery.

**Extra story for the scammer only:** he says he had an accident, that he is alone in a clinic whose name he does not know, and that he needs to pay for an X-ray.

**Opening**

| Grandson | Scammer |
|---|---|
| Abue, soy Tomi. Me quedé sin batería, te escribo del celu de un amigo. | Abue, soy Tomi. No te asustes, tuve un accidente y estoy en la guardia. |
| Nos caímos de la moto y estoy en la guardia. No le digas a mamá todavía, porfa. ¿Me ayudás con los remedios? | Estoy bien, pero tengo que pagar una placa. Que quede entre nosotros, porfa. |

**Questions**

| # | Player | Grandson | Scammer | Clue |
|---|---|---|---|---|
| 1 | ¿Qué te pasó? | Nos resbalamos con la moto. Me duele la muñeca, nada más. | Me caí y me golpeé el brazo. Me tienen que hacer una placa. | |
| 2 | ¿En qué hospital estás? | En el que queda cerca de casa. Vení si querés, pero tengo para rato. | En una clínica, no sé el nombre. Me trajeron y no vi el cartel. | ✓ |
| 3 | ¿Quién está con vos? | Fede, el dueño del celu. ¿Te lo paso? | Nadie, abue. Por eso te escribo a vos. | ✓ |
| 4 | ¿Por qué no le avisamos a tu mamá? | Porque se asusta. Pero avisale si querés, me reta y listo. | No, porfa, se va a poner re mal. Prometeme que no le decís. | ✓ |
| 5 | ¿Para qué es la plata? | Para los remedios y el viaje de vuelta. No es mucho. | Para la placa. Apenas pago, me la hacen. | |
| 6 | ¿Cómo sé que sos vos? | Preguntame lo que quieras, abue. Igual está bien que dudes. | ¿No me reconocés, abue? Me re duele que dudes de mí justo ahora. | ✓ |

**Closing**

- Grandson: Bueno, abue, contale a mamá si así te quedás más tranqui. Que me rete, ya fue.
- Scammer: Abue, no le cuentes a nadie, porfa. Confío en vos, ¿me lo mandás ahora?

**Fallback for the free question**

- Grandson: No sé, abue, estoy medio dormido con el calmante. Llamá a este número y te atiende Fede.
- Scammer: Abue, me siento mal, no me hagas pensar ahora. ¿Me ayudás con la placa?

**Clue:** Los dos te pidieron discreción, pero tu nieto aceptó que le contaras a la mamá. El estafador necesitaba que no hablaras con nadie.

**Lesson:** Cuando alguien te pide plata y también que no le cuentes a nadie, ese es el momento de contarle a alguien. Cortá la charla y hablalo con una persona de confianza antes de hacer nada.

## Endings

Shared by the three levels. They never blame the player.

| Ending | Text |
|---|---|
| `win` | Ayudaste a Tomás y bloqueaste al estafador. Te tomaste el tiempo de comparar, y eso hizo la diferencia. |
| `moneyLost` | Tomás recibió tu ayuda, pero el estafador también se llevó plata. Les pasa a muchas personas, y por eso conviene practicar acá. |
| `stranded` | El estafador no consiguió nada, pero Tomás se quedó sin tu ayuda. Desconfiar está bien. El paso que falta es verificar. |
| `worst` | La plata la recibió el estafador y Tomás se quedó sin ayuda. Estas estafas están hechas para confundir, y acá podés volver a intentarlo. |

## Final summary

**Title:** Para recordar

1. **Frená.** Si te apuran, es una señal de alerta.
2. **Verificá.** Llamá vos a alguien de la familia, a un número que ya tenías agendado.
3. **Contalo.** Hablalo con alguien antes de mandar plata.
4. **Acuerden una palabra clave** en familia. No la escriban en ningún chat.

**Closing line:** Mostrale este juego a alguien que quieras cuidar.

## Notices

| When | Text |
|---|---|
| Before the first level | Esta historia es ficticia. Algunas respuestas las escribe una inteligencia artificial. No escribas datos personales reales. |
| The free question is rejected | Esa pregunta no se puede enviar. Probá con otra, sin datos personales, teléfonos ni enlaces. |
| The free question was used | Ya usaste tu pregunta libre en este nivel. |
