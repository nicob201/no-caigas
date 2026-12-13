# Design plan: No caigas

Status: **proposed on 2026-12-12**. It answers section 8 of the [design brief](design-brief.md). Screen text comes from [levels.md](levels.md). A clickable prototype of every screen was reviewed with Nico on 2026-12-12. It stays outside the repository, and task 5 rebuilds it in `src/ui/` with plain CSS and SVG.

## 1. Art direction

**Sunday at the grandparents' house.** The game happens on the player's phone, on the kitchen table where the family ate ravioli on Sunday. It should feel warm, calm and familiar, and look like something made with care for an adult. It must never look childish. The type is large and the layout is plain, with one action per screen, like a good public-service site. There is one decorative flourish: what to remember is written on a note stuck to the fridge.

References, all of them used as inspiration and none of them copied:

- **Hydraulic tiles** (baldosas calcáreas) from Rioplatense kitchens and patios. They are the background behind everything.
- **A paper note held on the fridge by a magnet.** It carries the lesson of each level and the final advice.
- **Phones on the table.** Each conversation is shown inside a generic phone, with the time of the story in its status bar.
- **Atkinson Hyperlegible**, a typeface the Braille Institute designed for readers with low vision. Similar letters such as `l`, `I` and `1` look clearly different.

Rules that every screen follows:

- **Nothing hints at who is who.** Both numbers get the same drawing, the same "En línea", the same colors, the same typing speed, and sent and read status that changes at the same moment in both chats.
- **It does not look like WhatsApp.** There are no green bubbles, no patterned chat wallpaper and no ticks in the corner of the bubble. The read status is a word under the player's last message.
- **Calm.** There is no timer, no red alarm and no "game over". Motion only answers what the player does, plus one reveal on the ending screen.

## 2. Palette, typography and spacing

All values are CSS custom properties in one file, `src/ui/tokens.css`.

### Colors

| Token | Hex | Use |
|---|---|---|
| `--surface` | `#FFFBF3` | The sheet every screen sits on |
| `--surface-muted` | `#F6EEE1` | Chat background, disabled controls |
| `--paper` | `#FFFFFF` | Contact bubbles, cards, panel |
| `--ink` | `#2A201A` | Text, focus ring |
| `--ink-muted` | `#5A4D44` | Secondary text |
| `--line` | `#E3D7C6` | Borders of cards and bubbles (decorative) |
| `--line-control` | `#8C7B6B` | Borders of controls that need them to be seen |
| `--accent` | `#1D4A96` | Buttons, links, selected states |
| `--accent-dark` | `#163A77` | Button hover |
| `--accent-light` | `#E5ECF8` | Player bubbles, selected tab |
| `--tomato` | `#B0351C` | "Nuevo" badge, fridge magnet, rejected notice border |
| `--mustard` | `#F2C14E` | Step numbers, logo |
| `--mustard-light` | `#FCEFC9` | AI notice, fridge note |
| `--frame` | `#2B2724` | Phone frames |
| `--green` | `#2F8A4E` | Online dot, always next to the words "En línea" |

The background is a hydraulic tile drawn in SVG (`#EFE6D6` base, ochre and soft blue motif), repeated every 96 px. It is never behind text: text always sits on the sheet, a card or a bubble.

### Contrast

Measured with the WCAG 2 formula. Text needs 4.5:1 (AA) and the brief aims for 7:1 in messages. Control borders and the focus ring need 3:1.

| Foreground | Background | Ratio | Where |
|---|---|---|---|
| `--ink` | `--paper` | 15.91:1 | Contact messages, panel |
| `--ink` | `--surface` | 15.41:1 | Body text, headings |
| `--ink` | `--surface-muted` | 13.82:1 | Text on the chat background |
| `--ink` | `--accent-light` | 13.40:1 | Player messages, selected tab |
| `--ink` | `--mustard-light` | 13.89:1 | AI notice, fridge note |
| `--ink` | `#FBEAE5` | 13.64:1 | Rejected question notice |
| `--ink` | `--mustard` | 9.48:1 | Step numbers |
| `--ink-muted` | `--paper` | 8.14:1 | Secondary text in cards |
| `--ink-muted` | `--surface` | 7.89:1 | Secondary text |
| `--ink-muted` | `--surface-muted` | 7.07:1 | Disabled questions |
| `--ink-muted` | `--accent-light` | 6.86:1 | "En línea" on the selected tab |
| white | `--accent` | 8.49:1 | Primary buttons, chosen decision |
| `--accent` | `--paper` | 8.49:1 | Secondary buttons, "Escuchar" |
| `--accent` | `--accent-light` | 7.15:1 | "Escuchar" while playing |
| white | `--tomato` | 6.23:1 | "Nuevo" badge |
| `--line-control` | `--paper` / `--surface` / `--surface-muted` | 4.07 / 3.94 / 3.53:1 | Borders of questions, tabs, player choice |
| `--ink` (focus ring) | `--surface` | 15.41:1 | 3 px outline, 3 px offset, on every control |

### Typography

**Atkinson Hyperlegible Next**, self-hosted as `woff2` in weights 400, 700 and 800, with `Atkinson Hyperlegible` and `system-ui` as fallbacks. One family for everything: headings get their character from weight 800 and tight spacing.

| Role | Size | Weight | Line height |
|---|---|---|---|
| Logo | 48 to 76 px, fluid | 800 | 0.95 |
| Screen title (`h1`) | 36 px, 24 px in the phone chat | 800 | 1.2 |
| Section title (`h2`) | 24 px | 800 | 1.2 |
| Small title (`h3`, legends) | 21 px | 800 | 1.2 |
| Chat messages, steps, ending text | 20 to 22 px | 400 | 1.45 |
| Body text, buttons | 18 px | 400 or 700 | 1.5 |
| Short labels: "Nuevo", "En línea", "Enviado", "Leído", status bar | 16 px | 700 or 400 | 1.2 |

Text screens are at most 44 rem wide, about 70 characters per line. All sizes are in `rem`, so they follow the browser's text size and survive 200% zoom.

### Spacing and shapes

- Spacing scale: 4, 8, 12, 16, 24, 32, 48 and 64 px (`--space-1` to `--space-8`).
- Corners: buttons are pills, controls 14 px, bubbles 20 px with 6 px on the corner the message comes from, the sheet 28 px, and phone frames 46 px on a computer and 40 px on a phone.
- Touch targets: buttons and questions are 56 px tall, decision options 64 px and "Escuchar" 48 px. All of them have at least 8 px between them.

## 3. Screens

### Layout

| | Phone (below 1100 px) | Computer (1100 px and up) |
|---|---|---|
| Sheet | Full width, with a strip of tiles above it | Centered on the tiles: 44 rem for text screens, 75 rem for chat and decision |
| Chat | One phone frame holds the tabs, the open chat and the actions | One phone per number, side by side, with the question panel on the right |
| Questions | A dialog that opens from "Preguntar" | Always visible in the panel |
| Primary buttons | Full width | Sized to their text, aligned left |

All text is aligned left. On screens shorter than 500 px, for example at 200% zoom, the phone frame turns off and the page scrolls, so messages keep their room.

### Home

```text
Phone                              Computer
┌──────────────────────────┐       ┌──── tiles ─────────────────────────────┐
│ [logo] No caigas         │       │     ┌──────────────────────────────┐   │
│ Dos números dicen ser    │       │     │ [logo] No caigas             │   │
│ tu nieto. Uno miente.    │       │     │ Dos números dicen ser tu     │   │
│ Descubrí a quién ayudar  │       │     │ nieto. Uno miente.           │   │
│ y a quién bloquear.      │       │     │ ¿Con quién jugás?            │   │
│ ¿Con quién jugás?        │       │     │ ┌──────────┐  ┌──────────┐   │   │
│ ┌─────────┐ ┌─────────┐  │       │     │ │ (Marta)  │  │(Rodolfo) │   │   │
│ │ (Marta) │ │(Rodolfo)│  │       │     │ └──────────┘  └──────────┘   │   │
│ └─────────┘ └─────────┘  │       │     │ [ Empezar ]                  │   │
│ [       Empezar        ] │       │     └──────────────────────────────┘   │
└──────────────────────────┘       └────────────────────────────────────────┘
```

The two players are radio buttons drawn as cards. The chosen one gets a blue border, a light blue background and a check mark.

### How it works

```text
┌──────────────────────────────────────┐
│ Cómo se juega                        │
│ (1) Te escriben dos números. Los dos │
│     dicen ser Tomás.                 │
│ (2) Elegí 3 preguntas y escribí una  │
│     tuya. Les llegan a los dos, así  │
│     podés comparar.                  │
│ (3) Decidí a quién ayudar y a quién  │
│     bloquear.                        │
│ (reloj) No hay reloj. Tomate el      │
│     tiempo que necesites.            │
│ ┌──────────────────────────────────┐ │
│ │ (i) Esta historia es ficticia... │ │  <- mandatory notice, yellow box
│ └──────────────────────────────────┘ │
│ [ Empezar el nivel 1 ]               │
└──────────────────────────────────────┘
```

Same layout on both sizes. The numbers are yellow circles, because this content really is a sequence.

### Level intro

```text
┌──────────────────────────────────────┐
│ Nivel 1 de 3                         │
│ Un número nuevo                      │
│ Son las nueve de la noche. A tu      │
│ nieto Tomás le robaron el celular... │
│ [ Ver los mensajes ]                 │
└──────────────────────────────────────┘
```

Home, how it works and the level intro are as tall as the phone, with their button at the bottom, within reach of the thumb. On a low phone they get tighter, and on a 320 px wide one the middle scrolls if it still does not fit. The mandatory notice always shows on a phone as low as an iPhone SE with the browser bars. Each of the three has its button where the previous screen's was, so for 0.6 s after it opens its button ignores taps: a double tap on "Empezar", on "Empezar el nivel 1" or on "Jugar de nuevo" cannot skip a screen, and the notice is always seen. When the game starts again, the Home has the player who was playing chosen.

### Chat

```text
Phone
┌──────────────────────────────┐
│ Nivel 1 de 3        (M) Marta│
│ Un número nuevo              │
│ ╭──────────────────────────╮ │
│ │ 21:00   (camera)   ıl ▭  │ │  <- time of the story
│ │ ┌──────────┐┌─────Nuevo┐ │ │
│ │ │Número A  ││Número B  │ │ │  <- tabs, selected one underlined
│ │ │En línea  ││En línea  │ │ │
│ │ └──────────┘└──────────┘ │ │
│ │ ┌──────────────────┐     │ │
│ │ │Hola abue, soy... │     │ │
│ │ │(▶) Escuchar      │     │ │
│ │ └──────────────────┘     │ │
│ │     ┌────────────────┐   │ │
│ │     │¿De quién es    │   │ │  <- player's question
│ │     │este teléfono?  │   │ │
│ │     └────────────────┘   │ │
│ │               ✓✓ Leído   │ │
│ │ Número A está escribiendo│ │
│ ├──────────────────────────┤ │
│ │ Te quedan 2 de 3 preguntas │
│ │ [Preguntar] [Ir a decidir] │
│ ╰──────────────────────────╯ │
└──────────────────────────────┘
```

```text
Computer
┌──────────────────────────────────────────────────────────────────┐
│ Nivel 1 de 3                                           (M) Marta │
│ Un número nuevo                                                  │
│   ╭─────────────╮   ╭─────────────╮   ┌───────────────────────┐  │
│   │21:00 (cam) ▭│   │21:00 (cam) ▭│   │ Preguntales a los dos │  │
│   │(•) Número A │   │(•) Número B │   │ Te quedan 2 de 3      │  │
│   │    En línea │   │    En línea │   │ [¿Estás bien?  ✓Hecha]│  │
│   │ messages    │   │ messages    │   │ [¿De quién es...?]    │  │
│   │ ...         │   │ ...         │   │ ...                   │  │
│   │ ✓✓ Leído    │   │ ✓✓ Leído    │   │ Tu propia pregunta    │  │
│   │ escribiendo │   │ escribiendo │   │ [                   ] │  │
│   │    ───      │   │    ───      │   │ 0 de 140  [Enviar a   │  │
│   ╰─────────────╯   ╰─────────────╯   │            los dos]   │  │
│                                       │ [   Ir a decidir    ] │  │
│                                       └───────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

- Contact bubbles are white with a border, on the left. Player bubbles are light blue, on the right.
- Every contact message has an "Escuchar" button with an icon and a visible label.
- The phone fills the screen height, and only the messages scroll.
- On the phone, the questions open in a dialog. Choosing one closes it, so the player sees both answers arrive.

### Decision

```text
Phone                              Computer
┌──────────────────────────┐       ┌───────────────────────────────────────────┐
│ ¿A quién ayudás?         │       │ ¿A quién ayudás?                          │
│ [Número A ✓][Número B   ]│       │ ┌──────────────────┐ ┌──────────────────┐ │
│ [Ayudar    ][Sin elegir ]│       │ │ (A) Número A     │ │ (B) Número B     │ │
│ Su último mensaje        │       │ │ Su último mensaje│ │ Su último mensaje│ │
│ [closing message] (▶)    │       │ │ [closing] (▶)    │ │ [closing] (▶)    │ │
│ Ver toda la conversación │       │ │ Ver toda la conv.│ │ Ver toda la conv.│ │
│ ¿Qué hacés con el Nº A?  │       │ │[Ayudar][Bloquear]│ │[Ayudar][Bloquear]│ │
│ [Ayudar] [Bloquear]      │       │ └──────────────────┘ └──────────────────┘ │
│ [Confirmar mi decisión]  │       │ [ Confirmar mi decisión ]                 │
└──────────────────────────┘       └───────────────────────────────────────────┘
```

"Ayudar" and "Bloquear" are a radio group with an icon and a label each. The chosen one turns solid blue with a check mark. "Ver toda la conversación" is a native `<details>`. The decision can change until the player confirms it.

On a phone the two cards do not fit in one screen, so it shows one number at a time behind tabs, like the chat. Each tab shows what was chosen for that number. The screen is as tall as the phone: when the whole conversation is open, only the messages scroll, and the choices and "Confirmar" stay in view. While the whole conversation is open, its last message steps aside, since it is the end of it. On a computer and a tablet the sheet also stops at the screen, so an opened conversation scrolls inside its card; in a window lower than the closed screen (46 rem) the page scrolls instead, so the card never cuts its messages off.

### Ending and lesson

```text
┌──────────────────────────────────────┐
│ Nivel 1 de 3: Un número nuevo        │
│ Lo resolviste                        │  <- proposed title per ending
│ Ayudaste a Tomás y bloqueaste al     │
│ estafador...                         │
│ ┌────────────────┐┌────────────────┐ │
│ │ (Tomás)        ││ (contact)      │ │  <- the one reveal animation
│ │ Número A       ││ Número B       │ │
│ │ Era Tomás,     ││ Era el         │ │
│ │ tu nieto       ││ estafador      │ │
│ │ (♡) Lo ayudaste││ (⊘) Lo bloqueaste│
│ └────────────────┘└────────────────┘ │
│ La pista                             │
│ Tu nieto te dijo que...              │
│        ( magnet )                    │
│ ┌──────────────────────────────────┐ │
│ │ Si te pasa de verdad             │ │  <- fridge note, slightly tilted
│ │ Si te escriben de un número...   │ │     paper, straight text
│ └──────────────────────────────────┘ │
│ El 41 % de las personas que jugaron  │  <- hidden when there is no figure
│ este nivel le mandó plata...         │
│ [ Seguir al nivel 2 ] [ Volver... ]  │
└──────────────────────────────────────┘
```

On a computer the ending is one screen in two columns: what happened on the left, the fridge note, the figure and the buttons on the right.

On a phone it does not fit in one screen, so it comes in two steps, each as tall as the phone. Step 1 is what happened: the title, the text, who was who (the two cards side by side) and the clue, then "Ver qué hacer". Step 2 is the fridge note, the figure and the buttons. On phones too low for a step, only its middle scrolls and the buttons stay in view. For 0.6 s after step 2 opens its buttons ignore taps, so the second tap of a double tap on "Ver qué hacer" cannot press the one that takes its place.

### Final summary

```text
┌──────────────────────────────────────┐
│ Resolviste 2 de 3 casos              │
│ ┌──────────────────────────────────┐ │
│ │ ✓ Nivel 1: Un número nuevo       │ │
│ │   Lo resolviste                  │ │
│ ├──────────────────────────────────┤ │
│ │ ○ Nivel 2: Sabe todo de vos      │ │
│ │   Bloqueaste a los dos           │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ Para recordar  (fridge note)     │ │
│ │ 1. Frená. ...  2. Verificá. ...  │ │
│ └──────────────────────────────────┘ │
│ Mostrale este juego a alguien que    │
│ quieras cuidar.                      │
│ [ Jugar de nuevo ]                   │
└──────────────────────────────────────┘
```

Like the ending, on a computer it is one screen in two columns: the title and the results on the left; the fridge note, the closing line and the button on the right. On a phone it comes in two steps, each as tall as the phone: the title and the results, then "Ver qué recordar"; and the note, the closing line and "Jugar de nuevo". The same 0.6 s rule applies, so a double tap on "Ver qué recordar" cannot restart the game. A solved level has a check mark and the others an empty circle, and the words carry the same meaning.

### Interface text not in levels.md yet

Proposals made while designing. Nico decides, and the wording can change while testing.

| Where | Text |
|---|---|
| Home premise | Dos números dicen ser tu nieto. Uno miente. / Descubrí a quién ayudar y a quién bloquear. |
| How it works | The three steps above, and "No hay reloj. Tomate el tiempo que necesites." |
| Chat | Preguntales a los dos · Te quedan N de 3 preguntas · Ya hiciste tus 3 preguntas. Cuando quieras, pasá a decidir. · Tu propia pregunta · Una sola por nivel. Les llega a los dos. · Escribila acá, sin datos personales · Enviar a los dos · Ir a decidir · Preguntar |
| Waiting | Número A está escribiendo · Esperá a que terminen de escribir. · Está tardando un poco más que de costumbre. Ya llega. |
| Reminder | Todavía tenés tu pregunta libre · Antes de decidir, podés preguntarles a los dos algo que se te ocurra. · Hacer mi pregunta · Decidir igual |
| Decision | ¿A quién ayudás? · Su último mensaje · Ver toda la conversación · ¿Qué hacés con el Número A? · Sin elegir · Confirmar mi decisión |
| Ending titles | `win` Lo resolviste · `moneyLost` Ayudaste a los dos · `stranded` Bloqueaste a los dos · `worst` Ayudaste al estafador |
| Summary | Resolviste N de 3 casos · Nivel N: título · Ver qué recordar · Para recordar · Jugar de nuevo |
| Ending | Era Tomás, tu nieto · Era el estafador · La pista · Ver qué hacer · Si te pasa de verdad · El N % de las personas que jugaron este nivel le mandó plata al estafador. |
| Status bar time | Level 1 21:00 · Level 2 17:40 · Level 3 23:40 |

## 4. States

| State | What the player sees |
|---|---|
| Waiting for the AI | Both chats show "Número A/B está escribiendo" with three dots, at the same moment. The questions and "Ir a decidir" are disabled, with "Esperá a que terminen de escribir." After 6 seconds both chats add "Está tardando un poco más que de costumbre. Ya llega." |
| The AI fails or is slow | The prepared answer arrives as a normal message. There is no error on screen. |
| Free question rejected | The notice from `levels.md` appears under the text box, announced to screen readers. The text stays so it can be edited, and the question is not spent. |
| Free question already used | The block stays visible with "Ya usaste tu pregunta libre en este nivel." |
| The 3 questions were used | The list closes and is replaced by "Ya hiciste tus 3 preguntas. Cuando quieras, pasá a decidir." |
| Deciding without the free question | One dialog, once per level: "Todavía tenés tu pregunta libre", with "Hacer mi pregunta" and "Decidir igual". |
| Listen button | "Escuchar" (ready), "Cargando…" (loading), "Detener" (playing) and "Audio no disponible" (disabled). Starting one stops the one before. Nothing plays by itself. |
| Unread message | On the phone, a red "Nuevo" badge on the closed tab. On a computer both chats are always visible. |
| Sent and read | "✓ Enviado" under the player's last message when it goes out, then "✓✓ Leído" when the typing starts. It changes in both chats at once. Hidden from screen readers, because the messages already say it. |
| Online | The green dot on the picture, always with the words "En línea". The same for both numbers, all the time. |
| Decision incomplete | "Confirmar mi decisión" is disabled, with "Falta elegir qué hacer con el Número B." |
| No statistic | The sentence and its divider are not rendered at all. |
| Short screen or 200% zoom | Below 500 px of height the phone frame turns off and the page scrolls. |
| Low phone (below 704 px of height) | The phone's status bar is hidden and the margins shrink, so messages keep room and the page still does not scroll. |

For every screen:

- When the screen changes, the focus moves to its title.
- On a computer, when the free question or the list of questions leaves the side panel, the focus moves to the panel's heading.
- New messages are announced politely, with the speaker first: "Número A: …" or "Vos: …".
- Message text is always plain text.
- With `prefers-reduced-motion`, the dots, the message entrance and the reveal do not move.

## 5. Assets

There are no photos or bitmap images. Everything is SVG or CSS written for this project, except the font.

| Asset | How it is made | Source | License |
|---|---|---|---|
| Atkinson Hyperlegible Next, 400, 700 and 800 | `woff2` files in `src/ui/fonts/`, Latin subset | Braille Institute, from the Google Fonts repository (`ofl/atkinsonhyperlegiblenext`) | SIL Open Font License |
| Logo mark: two speech bubbles | Inline SVG | Made by the team | Original |
| Marta, Rodolfo and Tomás | Inline SVG, flat drawings | Made by the team | Original |
| Contact picture, the same for both numbers | Inline SVG silhouette, with a letter or the online dot | Made by the team | Original |
| Icons: listen, stop, help, block, check, double check, info, clock, question, circle, signal, battery | Inline SVG, 24 px grid, 2.2 px stroke | Made by the team | Original |
| Tile background | SVG in the CSS, inspired by traditional hydraulic tiles and not copied from any product | Made by the team | Original |
| Phone frame, status bar, fridge note and magnet | CSS | Made by the team | Original |
| Sounds | None. The voice comes from Amazon Polly when the player asks for it (task 12) | | |

The font files are the heaviest assets. Task 5 checks each one against the 200 KB budget and copies this list to `docs/credits.md`.

## 6. Build order and what to cut

Order for task 5 (#10). The chat and the ending come first because they are the moments the video shows most:

1. `tokens.css`, the fonts, the tile background, the sheet, buttons and the focus style.
2. `ChatScreen`: phones on a computer, one framed phone with tabs on a phone, messages, typing, "Escuchar", the question panel and the free question with all its states.
3. `EndingScreen`, with the reveal and the fridge note.
4. `DecisionScreen`.
5. `HomeScreen`, `HowItWorksScreen` and `LevelIntroScreen`.
6. `SummaryScreen`.
7. The remaining states, reduced motion, checks at 360 px and 1280 px, 200% zoom and keyboard only, and `docs/credits.md`.

If time runs out, cut in this order:

1. The reveal animation and Tomás's drawing. The contact picture is used instead.
2. The phone frame on phones. The full-screen chat is already designed and works the same.
3. The status bar details and the sent and read status.
4. The player drawings. Marta and Rodolfo become initials in a circle.

Never cut: text sizes, contrast, keyboard use, the focus style, the AI notice, and the identical treatment of both numbers.
