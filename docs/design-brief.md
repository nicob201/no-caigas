# Design brief: No caigas

For Pau. This is everything needed to write the visual design plan and build the visual side of the game.

Each section is marked **Confirmed** (the team decided it) or **Proposed** (a starting point you can change). Read [challenge.md](challenge.md) first for the official challenge and the judging criteria.

## 1. The game in one minute (Confirmed)

The player is Marta or Rodolfo, 72 years old. Their grandson's phone was stolen. Two unknown numbers write, and both claim to be him. One is the real grandson, who also asks for money. The other is the scammer.

The player reads both chats, picks replies, asks one question of their own, and then decides for each number: **help** or **block**.

| Decision | Ending |
|---|---|
| Help the grandson, block the scammer | Win |
| Help both | The money is lost |
| Block both | The grandson is left stranded |
| Help only the scammer | Worst ending |

**What the player should take away:** stop, do not let anyone rush you, and verify through another channel, such as calling the number you have always had.

Rules that shape the design:

- The scammer must **not** be obvious. Both chats raise doubts before the clues settle it. The interface must never hint at who is who: same layout, same avatar treatment, same colors, same speed for both.
- The real grandson lets you verify. The scammer always finds an excuse not to. This is the clue the whole game teaches.
- The scammer knows what was on the stolen phone, so getting a family fact right proves nothing.
- Always helping or always blocking loses.
- Every level ends with an educational message.
- There is no timer. Rushing the player would teach the opposite of the lesson.

## 2. Who it is for (Confirmed)

Older adults, many of them playing on a phone, some with reduced vision or little practice with apps. The judges will probably open it on a computer, so it has to look good on both.

Tone: warm, clear and respectful. The player is smart and is being targeted by professionals. Never childish, never mocking, never blaming someone who fell for it.

## 3. Screens (Proposed)

```text
Home ──> How it works ──> Level intro ──> Chats ──> Decision ──> Ending + lesson ──┐
                               ^                                                    │
                               └───────────────── next level (3 in total) ─────────┤
                                                                                    v
                                                                             Final summary
```

| Screen | What it has to show |
|---|---|
| Home | Title, one-line premise, choice of Marta or Rodolfo, start button |
| How it works | Three short steps. Says that the story is fictional and that an AI writes some of the answers (**this notice is mandatory**) |
| Level intro | Level number and the situation, in two or three sentences |
| Chats | Two conversations, reply options, the free question, and a way to go to the decision |
| Decision | Both numbers side by side, each with "help" or "block". Can be changed until confirmed |
| Ending + lesson | What happened, who was who, the clue that gave it away, the educational message, and the anonymous statistic |
| Final summary | Results of the 3 levels, the advice worth remembering, play again |

Rough sketch of the chat screen on a phone. It shows content, not style:

```text
┌──────────────────────────────┐
│ Level 1 of 3                 │
├──────────────┬───────────────┤
│ Number A  •  │   Number B    │  <- switch chats, dot = unread
├──────────────┴───────────────┤
│ Hola abue, soy yo, me    [▶] │  <- [▶] listen to the message
│ robaron el celu              │
│                              │
│         ¿Quién sos?          │  <- player's reply
│                              │
│ Number A is typing...        │
├──────────────────────────────┤
│ ( Reply option 1           ) │
│ ( Reply option 2           ) │
│ ( Ask your own question    ) │  <- once per level, goes to both
├──────────────────────────────┤
│ [ I'm ready to decide      ] │
└──────────────────────────────┘
```

On a computer both chats can be visible at the same time.

## 4. States to design (Proposed)

The easy ones to forget, and the ones that make it feel finished:

- **Waiting for the AI.** Our tests took 3 to 5 seconds, with one answer at 9. This needs a calm "typing" state in both chats, and something for long waits.
- **The AI fails or is slow.** A pre-written answer is shown instead and the game goes on. The player should never see a technical error or get stuck.
- **The free question is rejected**, for example because it contains personal data. A short, friendly notice asks the player to write it again, without spending the question.
- **The free question was already used.** Visible but disabled, saying why.
- **Listen button:** ready, loading, playing, unavailable.
- **Unread message** in the chat that is not open.
- **No statistic available:** the block is hidden, with no empty space left behind.

## 5. Accessibility (Confirmed as a goal, values Proposed)

This audience makes accessibility part of the product, and it supports the impact criterion.

- Body text of at least 18 px, chat messages of 20 px. Everything must survive 200% browser zoom.
- Contrast of at least 4.5:1 for text (WCAG AA). Aim for 7:1 in messages.
- Buttons at least 48 x 48 px, with space between them.
- Never use color alone to communicate something. Pair it with text or an icon.
- Icons always come with a visible label.
- Fully usable with a keyboard, with a visible focus style.
- Respect the `prefers-reduced-motion` setting.
- No sound plays by itself.

## 6. What you decide

Art direction, palette, typography, logo and final name treatment, characters and avatars, illustrations, the look of the chats and endings, animations, sounds, and the layout on phones and computers.

Limits:

- **No real brands.** The chat must not copy WhatsApp or any other real app: no logos, names or recognizable look. The same goes for banks and payment apps.
- **Every asset must be original or licensed for this use.** Keep a list with the source and license of each one.
- **No real phone numbers, links or account numbers** in any screen or image.
- Screen text is in Rioplatense Spanish, with short sentences and no technical words.
- Aim for images under 200 KB each. Many players will be on mobile data.

## 7. How your work connects to the code

**Stack (Confirmed):** Vite, React and TypeScript. Styling in plain CSS with variables for colors, sizes and spacing **(Proposed)**. We do not add UI, animation or icon libraries without agreeing on it first. CSS and SVG should cover what we need.

**Split (Proposed):** you own how it looks, Nico owns how it behaves.

| Area | Owner |
|---|---|
| Components, styles, images, animations | Pau |
| Game rules, level content, AI, AWS | Nico |

The visual components receive data and report clicks. They never decide an ending, and they are never told who the scammer is until the ending screen. That lets you build every screen with sample data without waiting for the backend.

Draft of the data you will receive. Names may change in the technical design:

```ts
type ContactId = 'A' | 'B'
type Decision = 'help' | 'block'
type Ending = 'win' | 'moneyLost' | 'stranded' | 'worst'

type ChatMessage = {
  id: string
  from: 'contact' | 'player'
  text: string
}

type ChatView = {
  id: ContactId
  phoneLabel: string
  messages: ChatMessage[]
  isTyping: boolean
  hasUnread: boolean
  replies: { id: string; text: string }[]
}

type EndingView = {
  ending: Ending
  scammer: ContactId
  clue: string
  lesson: string
  fellForItPercent?: number
}
```

## 8. What we need from you

Add your plan as `docs/design-plan.md` in a pull request. It should cover:

1. Art direction in a few sentences, with references.
2. Palette, typography and spacing, with the contrast of each text color.
3. Every screen in section 3 on phone and computer. Sketches are fine.
4. The states in section 4.
5. List of assets to create, with source and license.
6. The order you will build things in, and what you would cut first if time runs out.

Dates (Proposed, Argentina time):

| When | What |
|---|---|
| Sat Dec 12, night | Questions about this brief |
| Sun Dec 13, 12:00 | Design plan ready |
| Sun Dec 13, night | Level 1 playable from start to finish |
| Mon Dec 14, 14:00 | Visuals frozen, only fixes after this |
| Mon Dec 14, 14:00 to 20:00 | Testing and video |
| Mon Dec 14, 22:00 | Target submission time |
| Tue Dec 15, 02:59 | Hard deadline |

The video shows the game on screen, so the chat, the free question and the ending are the three moments worth the most polish.

## 9. Still open

- Names and details of the two characters, and whether Marta and Rodolfo differ in more than the avatar.
- The story and the warning sign of each level.
- How many questions each chat has.
- Whether levels show a score, stars or only the ending.

If one of these blocks you, propose an answer in your plan.
