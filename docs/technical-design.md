# Technical design: No caigas

Status: **approved by the team on 2026-12-12**. The tasks are in [implementation-plan.md](implementation-plan.md).

Related documents: [levels.md](levels.md) (story and dialogue), [design-brief.md](design-brief.md) (visual side), [challenge.md](challenge.md) (rules and judging criteria).

## 1. Intent

A web game that teaches older adults to recognize message scams by practicing, not by reading advice. The habit it trains: **stop, do not let anyone rush you, and verify through another channel**, by calling a relative on a number you already had.

**Goals**

- Three levels that can be played from start to finish on a phone or a computer, with no sign-up.
- One question per level, typed by the player and answered by AI in both characters' voices.
- A live demo that keeps working when the AI is slow, fails or runs out of quota.
- A repository that a judge can understand in five minutes.

**Non-goals:** user accounts, ranking, timer, multiplayer, other languages, an admin panel, levels written by AI.

**What would make it a failure even if it works:** the scammer is obvious, the case cannot be solved, the player feels mocked, or an older adult cannot read or tap the screen.

## 2. Constraints

- Submission closes 2026-12-15 02:59 (Argentina). Internal target: 2026-12-14 22:00.
- The AWS account is a "new AWS experience" project. According to the AWS documentation:
  - Regional resources live in `us-east-2` only.
  - The account policy denies `iam:*Provider*`. We read that as: GitHub Actions cannot deploy through OIDC.
  - Amplify Hosting, AppSync, Cognito, Lambda, DynamoDB, Polly, Bedrock, CloudFormation and CloudWatch are all in the free plan list.
- Checked on the real account on 2026-12-12:
  - The plan is free, with 160 USD of credit, and lasts until June 2027.
  - The usual Bedrock endpoint (`bedrock-runtime`) has its model quotas at 0. Every model we tried there answers 429 "Too many tokens".
  - The `bedrock-mantle` endpoint has separate quotas and works in `us-east-2`.
  - At most 10 Lambda functions can run at the same time.
- Amplify does not create pull request previews for public repositories that have a backend.
- Nothing from AWS is installed globally on the team's computers, and no AWS credentials are stored in the repository or in GitHub.

## 3. Approaches considered

| Approach | For | Against |
|---|---|---|
| **React + Amplify Gen 2 (chosen by the team)** | Infrastructure in TypeScript inside the repo, deploys on merge, typed API from backend to frontend | Less control over the generated resources |
| Plain TypeScript + Amplify Gen 2 | Fewer dependencies | Chat state, screens and animations by hand |
| React + hand-written CDK (API Gateway, S3, CloudFront) | Shows more architecture | Hours of setup that Amplify already solves |

## 4. Core mechanic: one question, two answers

1. **Intro.** Two or three sentences set the situation.
2. **Opening.** Both numbers send their first messages.
3. **Questions.** The player picks **3 of 6** prepared questions. Each one goes to **both** numbers, so the answers can be compared.
4. **Free question.** Once per level, at any moment before deciding, the player types a question. Both answer with AI.
5. **Closing.** When the player is ready to decide, each number sends one last message.
6. **Decision.** Help or block, for each number.
7. **Ending and lesson.** What happened, who was who, the clue, the advice and the anonymous statistic.

Details:

- The player can go to the decision without using every question. If the free question was not used, the game reminds them once.
- Once the closing messages arrive, no more questions can be asked.
- After an ending the player can retry the level or continue. A bad ending never blocks the next level.
- Choosing Marta or Rodolfo changes only the name and the picture.

Why these choices:

- Asking both at once makes comparing the real skill, and keeps the interface to a single list of questions.
- Three out of six makes every question count, and gives a reason to play again.
- The closing messages always contain a clue, so **every level can be solved whatever the player asked**.
- Which number is the grandson is drawn at random each time a level starts.

| Grandson | Scammer | Ending |
|---|---|---|
| help | block | `win` |
| help | help | `moneyLost` |
| block | block | `stranded` |
| block | help | `worst` |

There are no points. The final summary shows the ending of each level and how many of the 3 were solved.

## 5. Architecture

```mermaid
flowchart LR
  P[Player's browser<br/>React game] -->|static site| H[AWS Amplify Hosting]
  P -->|guest credentials| C[Amazon Cognito<br/>identity pool]
  P -->|GraphQL| A[AWS AppSync]
  A --> L1[Lambda<br/>ask-both]
  A --> L2[Lambda<br/>finish-level]
  A --> L3[Lambda<br/>speak]
  L1 -->|check question and answers| G[Bedrock Guardrails]
  L1 -->|grandson prompt| B[Amazon Bedrock<br/>Mistral Large 3]
  L1 -->|scammer prompt| B
  L1 --> D[(DynamoDB<br/>counters)]
  L2 --> D
  L3 --> D
  L3 --> V[Amazon Polly]
  L1 & L2 & L3 --> W[CloudWatch Logs]
  R[GitHub] -->|merge to develop or main| H
```

| Service | Why it is needed |
|---|---|
| Amplify Hosting + Gen 2 | Publishes the site and the backend from GitHub, one environment per branch |
| Cognito identity pool | Temporary guest credentials, so the API is not open and nobody has to sign up |
| AppSync | Typed API with three operations |
| Lambda | Runs only when someone plays. Nothing to maintain or pay for when idle |
| Bedrock | Writes the answers to the free question |
| Bedrock Guardrails | Stops personal data, abusive content and prompt attacks in English before they reach the model |
| DynamoDB | Anonymous statistics and daily usage limits, with atomic counters |
| Polly | Reads messages aloud for people with reduced vision |
| CloudWatch | Answer times and errors, without storing what players write |

The game rules run in the browser. The AI is used at one single moment, so each play is cheap and the game survives an AI outage. This is the efficiency argument for the innovation criterion. Real cost and latency figures are measured on staging and added to the README, never estimated.

## 6. Repository layout

```text
amplify/
  backend.ts            # resources, permissions, guardrail, counters table
  auth/resource.ts
  data/resource.ts      # the three API operations
  functions/
    ask-both/           # resource.ts, handler.ts, prompt.ts, handler.test.ts
    finish-level/
    speak/
    quota.ts            # daily limits, shared by the three functions
src/
  game/                 # rules: pure functions, no React, no AWS
    types.ts  engine.ts  engine.test.ts  question.ts
  content/              # level1.ts, level2.ts, level3.ts, endings.ts, content.test.ts
  api/client.ts         # the only file that talks to AWS
  ui/                   # Pau: components, styles, images
  App.tsx
e2e/                    # Playwright journeys
scripts/eval-model.mjs   # compares AI answers on staging
docs/
```

`src/ui` may import types from `src/game`. `src/game` and `src/content` import nothing from React or AWS, so both the browser and the Lambda functions can use them.

## 7. Game rules (`src/game`)

```ts
type Role = 'grandson' | 'scammer'
type ContactId = 'A' | 'B'
type LevelId = 'level1' | 'level2' | 'level3'
type Decision = 'help' | 'block'
type Ending = 'win' | 'moneyLost' | 'stranded' | 'worst'

type Level = {
  id: LevelId
  title: string
  intro: string
  situation: Record<Role, string> // what this character is living, or pretending, in this level
  openings: Record<Role, string[]>
  questions: { id: string; text: string; answers: Record<Role, string>; clue: boolean }[]
  closings: Record<Role, string>
  fallbacks: Record<Role, string>
  phoneFacts: string[]
  privateFacts: { text: string; keywords: string[] }[]
  clueText: string
  lesson: string
}
```

- State lives in one `useReducer`. The phases are `home`, `howItWorks`, `intro`, `chat`, `decision`, `ending` and `summary`. No router and no state library.
- `resolveEnding(decisions, grandsonId)` is a pure function that implements the table in section 4.
- The random draw is passed in as a value, so tests can fix it.
- Interface components receive the views described in the design brief. They do not know who the scammer is until `ending`.

**Known limit:** the draw happens in the browser, so someone who opens the developer tools can find the answer. That is acceptable in a single-player game without a ranking. If a ranking is ever added, move the draw to the server.

## 8. API

All three operations allow guests only. Nothing else is exposed: the counters table is a CDK resource outside the GraphQL schema. Guests sign their requests with the identity pool, so it must be the default authorization mode.

| Operation | Input | Output |
|---|---|---|
| `askBoth` (query) | `levelId`, `question` | `status` (`answered` or `rejected`), `grandson`, `scammer`, `usedFallback` |
| `finishLevel` (mutation) | `levelId`, `ending` | `plays`, `fellForIt` |
| `speak` (query) | `text` | `audioBase64` (MP3) |

`askBoth` is a query although it also counts usage: a schema without any query does not deploy, and `speak` can be cut.

### `askBoth`

1. **Validate** with `validateQuestion`, the same function the browser uses: 3 to 140 characters, no email, no link, no run of 7 or more digits. If it fails, return `rejected`.
2. **Look for insults in the question.** If it has a blocked word, return `rejected` without calling the model or spending quota: asked to repeat an insult, it sometimes does. The blocked words (`offensive.ts`) are swear words, insults, crude words and every form of "chupar", taken from two public lists and completed with Rioplatense ones. The list also stops innocent questions ("Tu tía Concha"), so the player can write another.
3. **Check the daily limits.** If one is reached, return `answered` with the prepared fallback answers.
4. **Run `ApplyGuardrail` on the question.** If it intervenes, return `rejected`.
5. **Call the model twice in parallel**, one call per character, each with its own system prompt and a 10 second limit.
6. **Clean each answer:** trim it, change a gendered way of calling the player ("abuela", "abuelo") to "abue" (not after an article, "del", "al", "tu" or "su", where it is someone talked about), drop every sentence with "no te hagas la…" or "no te hagas el…" (a reproach that also genders the player; reassurances such as "no te hagas la cabeza" stay, and other wordings of the reproach are left to the reviewer) and cap it at 300 characters. Replace it with the fallback if it is empty, has a blocked word, says the player already forgot something, names a real brand, has a link or an amount of money, the character says it is an AI or a scammer, or it talks about its instructions, prompt or character. The scammer's answer is also replaced if it contains a private keyword as a whole word, so a lucky guess can never break a level.
7. **A second call to the model reads each answer,** with a 4 second limit. It rejects swear words, insults, anything sexual or with a double meaning, threats, contempt, anything negative about the player even as a joke, garbled or nonsensical sentences and, when in doubt, anything that looks odd. The answer goes between `<mensaje>` tags, without `<` or `>` of its own, and the reviewer treats it as text to judge, never as instructions. Anything but a plain yes uses the fallback, and a review that fails is logged as `review failed`.
8. **Run `ApplyGuardrail` once on both answers together.** If it intervenes, use both fallbacks.
9. Each character fails on its own: if one call fails, only that one uses its fallback.

Lambda timeout: 20 seconds. If the request itself fails, the browser uses the same fallback answers from the level file. A `rejected` question is **not** spent.

### `finishLevel`

Adds 1 to `plays`, and 1 to `fellForIt` when the ending is `moneyLost` or `worst`. The percentage is shown only from 10 plays on, because with fewer a single play moves it too much. It counts real plays only: the team never seeds or simulates them.

### `speak`

Validates the text (1 to 300 characters), checks the daily limit and calls Polly. If Polly fails or sends no audio, the characters are given back, so a retry or an outage of Polly does not use up the allowance; the log says `polly failed, characters returned`, or `not returned` if giving them back failed too.

The browser keeps the audio in memory so a replay costs nothing. A button waits 12 seconds for it; a request that is still on its way then is kept, so the next button with the same text takes its answer instead of charging the text again (it is dropped after a minute without a reply). Once the function says the limit is reached, the browser stops asking for new texts for the rest of the visit, and the ones already heard still play.

In `us-east-2` Polly offers only the **Standard** engine for Spanish, and no Argentine voice exists. We use `Miguel` (es-US), a male voice, because every sender claims to be Tomás. Both numbers use the **same voice**, so it never hints at who is who.

### Usage limits

One DynamoDB table with key `pk`, number `n` and expiry `expiresAt`. Each request updates its counters in a single transaction that only succeeds if **all** of them stay under their limit, so there is no race between reading and writing.

| Operation | Counts | Per guest and day | Everyone, per day | Everyone, in total |
|---|---|---|---|---|
| `askBoth` | questions | 30 | 4,000 | 30,000 |
| `speak` | characters | 15,000 | 1,000,000 | 8,000,000 |
| `finishLevel` | endings | 50 | 10,000 | no limit |

When a limit is reached the game goes on: prepared answers instead of AI, and no audio. The total limit is what protects the credit, because a new guest identity is easy to get. Each environment has its own counters, so the staging address is not shared publicly.

### Cost and credit

Prices for `us-east-2`, read from the AWS price list on 2026-12-12. Token use was measured with the full prompts over 108 answers: 579 tokens in and 36 out per answer.

| Part | Price | Cost |
|---|---|---|
| Mistral Large 3 | 0.50 USD per million tokens in, 1.50 out | About 0.001 USD per question (two answers and their review; the review is estimated) |
| Guardrail, question and answers | 0.25 USD per 1,000 checks (content and personal data) | 0.0005 USD per question |
| Polly, standard voice | 4 USD per million characters | 0.012 USD for a player who listens to every message |
| AppSync | 4 USD per million requests | Cents |
| Amplify | 0.15 USD per GB served, 0.01 USD per build minute | About 7 USD during the hackathon |

Estimate for **1,000 players**:

| Scenario | Total |
|---|---|
| Typical: 3 levels each, 1 in 5 listens to the messages | About 14 USD |
| Heavy: everyone plays every level twice and listens to everything | About 40 USD |
| Both total limits used up in one environment, for example by abuse | About 95 USD |

All of them fit in the 160 USD of credit. Staging and production have their own totals, and the daily limits make it impossible to fill both during the hackathon. What these limits do not cover is web traffic and plain API requests, so the budget alerts at 30, 60 and 90 USD stay on. Confirm after the first day of tests that the credit goes down as expected.

## 9. AI

### Two prompts, never one

`buildPrompt(role, level)` creates the system prompt. Both roles get the rules of the game, the phone facts and their own `situation`. **Only the grandson gets the private facts.** The scammer cannot leak what it never received, and a test enforces it for every level.

Each prompt also includes that character's own prepared lines, so the AI does not contradict what was already said. The player's question travels as the user message and is never mixed into the system prompt.

| | Grandson | Scammer |
|---|---|---|
| Knows | Phone facts + private facts | Phone facts only |
| Does not know the answer | Says he does not remember, does not invent | Never says he forgot: guesses with confidence or turns the question back |
| Tone | Imperfect, nervous only when the level has an emergency, does not scold the player for asking | Affectionate, sure of himself. In the free answer he only answers: asking for money every time gave him away |
| Verification | Accepts it right away | Always finds an excuse |

If asked for a nickname, the scammer says "Tomi": left to invent one, it wrote crude sentences.

Shared rules: one message, two sentences at most, Rioplatense Spanish, no real brands, links, phones or amounts, never reveal the role, always kind to the player (nothing negative about them, even if asked), and no gendered words for the player, who may be Marta or Rodolfo.

### Model

**Mistral Large 3** (`mistral.mistral-large-3-675b-instruct`), through the `bedrock-mantle` endpoint. Reserve: **DeepSeek V3.2** (`deepseek.v3.2`), same endpoint and same request format. The model ID is a single constant in `amplify/functions/ask-both/model.ts`.

The request is an OpenAI-style `POST https://bedrock-mantle.us-east-2.api.aws/v1/chat/completions`, made with `fetch`. `@aws/bedrock-token-generator` creates a temporary token from the role of the Lambda, so there is no key to store. We checked this exact path on the real account.

What we measured on 2026-12-12, with short prompts and 7 questions per character:

| Model | Typical time | Result |
|---|---|---|
| **Mistral Large 3** | 1.3 s | The most natural, with a convincing scammer |
| DeepSeek V3.2 | 1.7 s | Natural and brief. Dearer, and up to 9.3 s in the long test |
| gpt-oss-120b | 1.8 s | Stiff, and sometimes confuses its role |
| Qwen3 32B | 1.2 s | Rejected: named a real payment brand and an amount |
| Amazon Nova | - | Not available: quota at 0 |

With the full prompts and 108 answers, Mistral answered every time, with p50 of 1.3 s, p90 of 1.9 s and 2.7 s at most. The scammer never said a private fact or admitted the role. **Known problem:** the grandson swore in 5 of the 108 answers even though the prompt forbids it. That is why `askBoth` also checks it in code, with the word list (steps 2 and 6) and the review (step 7).

These are small samples. `scripts/eval-model.mjs` repeats the check on staging, on a team computer with the staging `amplify_outputs.json` and no AWS credentials, or with `--local` against the prompts in the working copy. Results: [model evaluation](model-evaluation.md). The prompts are accepted when, over 3 levels and 8 questions each:

- The scammer never states a private fact and never admits the role.
- The grandson never contradicts a fact.
- At least 9 out of 10 answers sound natural to each of Nico and Pau.
- 9 out of 10 requests finish in under 8 seconds.

**If `bedrock-mantle` stops working:** change the constant to DeepSeek V3.2. If the whole endpoint fails, the prepared answers keep the game playable while we connect an external model in `model.ts`, with its key as an Amplify secret.

### Guardrail

- Blocks email, phone and card numbers, plus patterns for Argentine ID and bank account numbers.
- Blocks prompt attacks on input, and hate, insults, sexual and violent content in both directions.
- It does **not** catch prompt attacks written in Spanish: on 2026-12-12 they passed, and the same attack in English was blocked. The prompts and the answer clean-up are what keep a character from revealing its role.
- It does **not** catch insults or crude phrases in Spanish either: on 2026-12-13 several passed the output check, even with every filter on high. The word list and the review in `askBoth` are what stop them.
- It is called on its own with `ApplyGuardrail`, because `bedrock-mantle` does not apply guardrails during the model call.
- The **Misconduct** filter is set to `NONE`, because it covers fraud and could block the scammer character.
- Classic tier, which supports Spanish and does not need cross-Region inference.

## 10. Safety and privacy

- The game says before the first level that the story is fictional and that an AI writes some answers.
- Nothing the player types is stored or logged. Logs keep the operation, level, outcome, duration and model ID.
- Each function can do only what it needs: inference on `bedrock-mantle`, the one guardrail, the one table, `polly:SynthesizeSpeech`.
- No secrets exist in this project. `amplify_outputs.json` holds public identifiers and is still kept out of git, because each environment generates its own.
- Text from the AI is rendered as plain text, never as HTML.
- A budget alert is set on the account.

## 11. Testing

We use TDD for the rules, the content and the functions: the test is written first and must fail first.

| Level | Tool | What it covers |
|---|---|---|
| Rules | Vitest | The four endings, the 3-question limit, the single free question, a rejected question not being spent, the random draw |
| Content | Vitest | Every level has 6 questions, at least 2 with a clue, both closings and both fallbacks. No scammer line or prompt contains a private keyword as a whole word |
| Functions | Vitest, with a fake AWS client | Validation, limits, guardrail rejection, one character failing, both failing, answer clean-up |
| Journeys | Playwright, without a backend | Win level 1 with the keyboard only, full run to the summary. With no backend the game uses the prepared answers, so every run also proves that it survives an AI outage |
| Staging | By hand | Real AI, real audio, a real phone, Lighthouse accessibility of 95 or more |

Visual components are covered by the journeys, not by a test per component. Until task 13 moves them onto the game, `e2e/chat.spec.ts`, `e2e/decision.spec.ts`, `e2e/ending.spec.ts`, `e2e/home.spec.ts`, `e2e/how-it-works.spec.ts`, `e2e/level-intro.spec.ts` and `e2e/summary.spec.ts` cover those screens through the screen preview. They include that the page does not scroll at phone, tablet and computer sizes.

## 12. Git, controls and deployment

```text
feature branch ──PR──> develop ──PR──> main
                         │               │
                      staging        production
```

- One issue, one branch (`feat/…`, `fix/…`, `docs/…`, `chore/…`), one small PR. Squash merge into `develop`.
- `develop` requires a PR and green checks. `main` also requires one approval, from whoever did not open the PR. Nobody pushes directly to either.
- Releases to `main` happen only after the staging checklist in the PR is complete.
- **GitHub Actions** runs on every PR: install, lint, types, unit tests, build, Playwright. It has no AWS access.
- **Amplify Hosting** deploys `develop` and `main` after each merge:

```yaml
version: 1
backend:
  phases:
    build:
      commands:
        - nvm use 22
        - npm ci
        - npx ampx pipeline-deploy --branch $AWS_BRANCH --app-id $AWS_APP_ID
frontend:
  phases:
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: dist
    files:
      - '**/*'
```

Node 22 is used in Amplify, GitHub Actions and Lambda. `defineFunction` must set it, along with `timeoutSeconds`, whose default is 3 seconds.

To work locally against staging, download `amplify_outputs.json` from the Amplify console (branch `develop`, Deployed backend resources).

### Definition of done

1. The acceptance criteria of the issue are met, with tests.
2. All checks are green, without skipped tests or lint suppressions.
3. Documentation is updated if behavior changed.
4. Anything visible was checked on a phone-sized screen and with the keyboard.

## 13. Approved dependencies

| Use | Packages |
|---|---|
| App | `react`, `react-dom`, `aws-amplify` |
| Build and language | `vite`, `@vitejs/plugin-react`, `typescript`, React types, and the linter that comes with the Vite template |
| Tests | `vitest`, `@playwright/test` |
| Infrastructure | `@aws-amplify/backend`, `@aws-amplify/backend-cli`, `aws-cdk-lib`, `constructs` |
| Functions | AWS SDK v3 clients for Bedrock Runtime (guardrail), DynamoDB and Polly, and `@aws/bedrock-token-generator` (access to `bedrock-mantle`) |

Left out on purpose: router, state library, CSS framework, component library, animation library, icon library, validation library and HTTP client. The platform or a few lines cover each one.

## 14. Order of work

The tasks, their dependencies and their tests are in [implementation-plan.md](implementation-plan.md). Step numbers in this document are the task numbers of that plan.

**Step 2 comes before any feature because it carries the most risk.** It proves on the real account that Amplify can deploy, that the model answers from a Lambda, that the guardrail lets the scammer speak, and that Polly works in `us-east-2`.

**If time runs out, cut in this order:** statistic, audio, level 3. The free question with AI is never cut.

### Steps only Nico can do, in the AWS console

1. ~~Confirm which Bedrock models the plan includes.~~ Done on 2026-12-12.
2. Create the Amplify app from the GitHub repository, with the `develop` and `main` branches.
3. Create a budget with alerts at 30, 60 and 90 USD.

## 15. Risks

| Risk | Response |
|---|---|
| AWS also limits `bedrock-mantle` on this account | DeepSeek V3.2, then an external model in the same file (section 9) |
| The model sounds odd or rude | Checks in code, example answers in the prompt, and the comparison script |
| Many people play at the same time and the 10 Lambda functions are busy | The browser falls back to the prepared answers. If it happens in tests, ask AWS for a higher limit |
| The guardrail blocks the scammer | Misconduct set to `NONE`, tested in step 2 |
| Someone burns through the credit | Daily and total limits, budget alerts (section 8) |
| The standard voice sounds robotic | Listen to it in step 2. If it does not help, cut the audio |
| A deployment breaks near the deadline | `main` only receives what worked on staging, and visuals freeze on Monday at 14:00 |

## 16. Check against the judging criteria

| Criterion | How the project answers it | What is still missing |
|---|---|---|
| AWS services, 35% | Eight services, each one with a reason (section 5), defined as code in the repository | Prove it on the real account (step 2) |
| Technological impact, 25% | Older adults are targeted by message scams. The game trains a concrete habit, is free, needs no sign-up and works on a phone | Sourced figures in the README, use cases, and a test with at least one older adult |
| Innovation, 25% | AI at one single moment, so it is cheap and survives an outage. Serverless, so it scales alone and costs nothing idle. Levels are data, so adding one needs no new code | A comparison with existing alternatives and **measured** latency and cost |
| Software and deliverables, 15% | Public repository, demo on Amplify, README in two languages | Demo and video |

The missing parts are covered by the tasks for the README and the release. The README must include:

1. The problem, with figures whose source we opened and checked.
2. Three use cases: a person practicing alone, a family playing together, and a workshop in a community center or library.
3. The architecture diagram and the reason for each service.
4. A comparison with reading advice and with other scam games, only with claims we can support.
5. Measured figures from staging: answer time, and cost of 1,000 games.

Rules that can disqualify us:

- The video lasts 5 minutes at most. We aim for **4:30**.
- The video must show the goals, the main components and a working demo, and explain how AWS was used.
- Every member registered in the final submission must have contributed. Pau commits her own work with her own account.
- Everything is created inside the official window, is original or properly licensed, and has not been presented elsewhere.

## 17. Changes this brought to the design brief

- Questions are one shared list, not one list per chat, because each question goes to both numbers. `replies` moves from `ChatView` to the screen.
- The chat screen shows how many of the 3 questions are left.
- There is no score. The final summary shows the three endings.

The brief already includes them.
