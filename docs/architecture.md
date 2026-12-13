# Architecture

How the game is put together and why. The README gives the short version in Spanish and English; this page keeps the reasons. Where it says **built** the code is in `develop` and has tests. Where it says **planned** it is in the [technical design](technical-design.md) but not written yet.

## 1. The big picture

The game rules run in the player's browser. AWS is called at **one moment only**: when the player types the free question of a level. Everything else, including the three levels, works with no backend at all.

```mermaid
flowchart TB
  R["GitHub"] -->|"merge to develop or main"| H["AWS Amplify Hosting<br/>static site"]
  H -->|"serves the game"| P["Player's browser<br/>React game"]
  P -->|"guest credentials"| C["Amazon Cognito<br/>identity pool"]
  P -->|"free question,<br/>end of level"| A["AWS AppSync<br/>GraphQL API"]

  subgraph FN["AWS Lambda"]
    L1["askBoth"]
    L2["finishLevel"]
    L3["speak (planned)"]
  end
  A --> L1
  A --> L2
  A -.-> L3

  subgraph AI["Amazon Bedrock"]
    G["Guardrails"]
    B["Mistral Large 3"]
  end
  L1 -->|"check question and answers"| G
  L1 -->|"two prompts, one per voice"| B

  D[("DynamoDB<br/>counters")]
  L1 -->|"daily limits"| D
  L2 -->|"plays and fell-for-it"| D
  L3 -.-> D
  L3 -.-> V["Amazon Polly"]
  FN --> W["CloudWatch Logs"]

  classDef planned stroke-dasharray:5 4,color:#555
  class L3,V planned
```

Dashed lines and boxes are **planned** (`speak` and Polly, issue #17). Everything else is built.

| Service | What it does here | Why this one |
|---|---|---|
| Amplify Hosting + Gen 2 | Publishes the site and the backend from GitHub, one environment per branch | Infrastructure written in TypeScript inside the same repository, deployed on merge |
| Cognito identity pool | Temporary guest credentials | The API is not open to the world and nobody has to sign up |
| AppSync | Typed GraphQL API with the operations of the game | The frontend gets its types from the backend definition |
| Lambda | `askBoth`, `finishLevel`, and `speak` later | Runs only when someone plays, nothing to maintain, nothing to pay while idle |
| Bedrock | Writes the answers to the free question | One API for several models, so changing model is one constant |
| Bedrock Guardrails | Blocks personal data, abusive content and prompt attacks | Managed filters, called on its own with `ApplyGuardrail` |
| DynamoDB | Usage limits and the anonymous statistic | Atomic counters, expiry by TTL, pay per request |
| CloudWatch | Answer times and errors | Logs hold the operation, level, outcome and duration, never what the player wrote |
| Polly (planned) | Reads messages aloud for people with reduced vision | Neural voices are not offered in `us-east-2` for Spanish, so it would be the standard `Miguel` voice |

## 2. One free question, step by step

What happens between the player pressing "Enviar" and reading two answers. The browser never waits longer than its own timer, and it never shows an empty chat: if anything fails, the prepared answers written in the level file take the place of the AI ones.

```mermaid
sequenceDiagram
  autonumber
  actor P as Player
  participant UI as Browser
  participant API as AppSync
  participant F as Lambda askBoth
  participant Q as DynamoDB
  participant G as Guardrail
  participant M as Mistral Large 3

  P->>UI: types a question
  UI->>UI: validate (3 to 140 characters, no email, link or long number)
  UI->>API: askBoth(levelId, question)
  API->>F: guest request
  F->>F: blocked words in the question?
  Note over F: yes: rejected, nothing is spent
  F->>Q: take one unit of the daily limits
  Note over F,Q: limit reached: prepared answers
  F->>G: ApplyGuardrail on the question
  Note over F,G: intervenes: rejected
  par grandson
    F->>M: system prompt with the private facts
  and scammer
    F->>M: system prompt without the private facts
  end
  M-->>F: two answers
  F->>F: clean each answer
  F->>M: second call, a reviewer reads each answer
  M-->>F: yes or no
  F->>G: ApplyGuardrail on both answers
  F-->>UI: answered, or prepared answers where a check failed
  UI-->>P: both chats show their answer
```

Each character fails on its own. If one model call or one review fails, only that character shows its prepared answer. A `rejected` question is not spent, so the player can write another. The Lambda has 20 seconds; the browser stops waiting at 22 and shows the prepared answers.

## 3. Why the AI answer is checked so many times

Free text from a model cannot be trusted by default, and the audience is older adults. The measured facts that led to each layer are in the [model evaluation](model-evaluation.md).

```mermaid
flowchart TD
  S1["1. Validate the question<br/>3 to 140 characters, no email, link or long number"]
  S2["2. Blocked word in the question?"]
  S3["3. Daily limits left?"]
  S4["4. Guardrail on the question"]
  S5["5. Two model calls in parallel"]
  S6["6. Clean-up rules<br/>blocked word, brand, link, amount,<br/>admits being an AI, private keyword"]
  S7["7. A second call reads each answer<br/>only a clear yes passes"]
  S8["8. Guardrail on both answers"]
  OUT["The player reads both answers"]
  X["Rejected: the player writes another<br/>nothing is spent"]
  FB["Prepared answers"]

  S1 --> S2 --> S3 --> S4 --> S5 --> S6 --> S7 --> S8 --> OUT
  S1 -->|fails| X
  S2 -->|blocked word| X
  S4 -->|intervenes| X
  S3 -->|limit reached| FB
  S6 -->|fails| FB
  S7 -->|no, or the call fails| FB
  S8 -->|intervenes| FB
  FB --> OUT
```

Two of these layers exist because the managed guardrail did not catch everything. On 2026-12-13 it let through every Spanish insult we tried, even with all filters on high, and it did not stop prompt attacks written in Spanish. The word list and the reviewer cover that gap. The price is that about one free question in four now shows a prepared answer in at least one chat. The team accepted it: a duller game is better than an offensive one.

## 4. The rules of the game

The state lives in one pure reducer, `createReducer(levels)`, in `src/game`. It imports nothing from React or AWS, so the same code and the same tests run in the browser, in the Lambda functions and in Vitest. The levels are data in `src/content`, which is why adding a level needs no new code.

```mermaid
stateDiagram-v2
  [*] --> home
  home --> howItWorks: start
  howItWorks --> intro: startLevel
  intro --> chat: openChat
  chat --> chat: askQuestion, free question
  chat --> decision: readyToDecide
  decision --> ending: confirmDecisions
  ending --> intro: next level, or retry this one
  ending --> summary: showSummary
  summary --> home: playAgain
```

- Which number is the grandson is drawn when a level starts. The draw is passed in as a value, so a test can fix it.
- The player picks 3 of 6 prepared questions. Each one goes to both numbers.
- The free question is used once per level. While it is waiting for the answer, the player cannot ask or decide.
- The four endings come from two decisions: help the grandson and block the scammer is `win`; helping both is `moneyLost`; blocking both is `stranded`; helping only the scammer is `worst`.
- The screens receive views (`ChatView`, `EndingView`). They do not learn who the scammer is until the ending.

**Known limit:** the draw happens in the browser, so someone who opens the developer tools can find the answer. That is fine for a single-player game with no ranking. A ranking would need the draw on the server.

## 5. Two prompts, never one

`buildPrompt(role, level)` creates the system prompt of each voice. Both get the rules, the phone facts and their own situation. **Only the grandson gets the private facts**, so the scammer cannot leak what it never received. A test enforces it for every level, and another one checks that no prepared scammer line contains a private keyword as a whole word.

The player's question travels as the user message and is never mixed into the system prompt. The model runs through the `bedrock-mantle` endpoint with a short-lived token signed from the Lambda role, so there is no key to store anywhere.

## 6. Usage limits

One DynamoDB table with key `pk`, a counter `n` and an expiry `expiresAt`. Each request updates all its counters in one transaction that only succeeds if every one stays under its limit.

| Operation | Counts | Per guest and day | Everyone, per day | Everyone, in total |
|---|---|---|---|---|
| `askBoth` | questions | 30 | 4,000 | 30,000 |
| `speak` (planned) | characters | 15,000 | 1,000,000 | 8,000,000 |
| `finishLevel` | endings | 50 | 10,000 | no limit |

When a limit is reached the game goes on with prepared answers. The total limit is what protects the credit, because a new guest identity costs nothing. These limits do **not** cover web traffic or plain API requests.

## 7. What happens when something fails

| Failure | What the player sees |
|---|---|
| No backend configured (for example a local run) | Prepared answers. The game is fully playable |
| The model is slow or answers an error | Prepared answer for that voice only |
| The whole request fails or takes longer than 22 seconds | Prepared answers for both |
| A daily or total limit is reached | Prepared answers |
| The question is rejected | A notice, and the question is not spent |
| The statistic cannot be counted or read | The ending screen without the statistic block |

This is why the Playwright journeys run **without** a backend: every run also proves that the game survives an AI outage.

## 8. Delivery

```mermaid
flowchart LR
  F["Feature branch<br/>one issue, one PR"] -->|"squash merge, checks green"| DV["develop"]
  DV -->|"release PR, merge commit,<br/>one approval"| MN["main"]
  DV -->|"Amplify builds"| ST["Staging"]
  MN -->|"Amplify builds"| PR["Production"]
  CI["GitHub Actions<br/>lint, types, unit tests,<br/>build, Playwright"] -.->|"on every PR"| F
```

- Both `develop` and `main` require a pull request and green checks. `main` also needs one approval from whoever did not open the PR. Nobody pushes directly to either.
- GitHub Actions has no AWS access. Amplify Hosting builds from GitHub (`amplify.yml`) and deploys the frontend and the backend together.
- Each environment has its own counters, so the staging address is not shared publicly.

## 9. Decisions and what they cost

| Decision | Reason | What we gave up |
|---|---|---|
| AI only for the free question | Cheap per play, and the game survives an outage | A fully generated conversation, which would be costlier and harder to check |
| Prepared answers for everything else | Every level can be solved and tested without the model | Writing and tuning the dialogue by hand |
| Levels as data | A new level is a new file, and the content tests cover it | Some flexibility in how a level is told |
| Amplify Gen 2 over hand-written CDK | Hours of setup that Amplify already solves | Less control over the generated resources |
| Mistral Large 3 through `bedrock-mantle` | `bedrock-runtime` quotas were 0 on this account. Mistral was the most natural and fast enough | A dependency on one endpoint. DeepSeek V3.2 is the reserve and is one constant away |
| Guardrail called on its own, with Misconduct off | `bedrock-mantle` does not apply guardrails in the model call, and the Misconduct filter covers fraud, so it would block the scammer | The Spanish gaps described in section 3 |
| Word list and reviewer in code | The managed filters missed Spanish insults | Some good answers are replaced, so the player loses a clue now and then |
| No router, no state library, no CSS framework | The platform or a few lines cover each one | Nothing the game needed |
| Guest access through an identity pool | No sign-up for older adults and no open API | A forged identity is free, which is why totals exist |
| Nothing the player types is stored | Privacy, and nothing to protect | We cannot learn from real questions |
