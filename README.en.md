[Español](README.md) · **English**

# No caigas

**Two numbers claim to be your grandson. One of them is lying.**

A free web game, with no sign-up, that teaches older adults to recognize message scams by **practicing** instead of reading advice. Built for the Hackathon AWS desde Cero (Código Facilito × AWS), Challenge 4: Video games.

The game itself is in Spanish (Rioplatense, the way people speak in Argentina), because that is who it is for. This page is the English backup of the [Spanish README](README.md).

[**Play**](https://nicob201.github.io/no-caigas/) · [Version with AI, until June 2027](https://main.d3kq16olu307xn.amplifyapp.com/) · [Architecture](docs/architecture.md) · [Technical design](docs/technical-design.md) · [Model evaluation](docs/model-evaluation.md)

The first link is the permanent version, which does not depend on AWS: it has no free question and no statistic, and its voice is audio generated beforehand with Amazon Polly. The version with AI is the one submitted to the hackathon and the one this document describes. It works as long as the project's AWS account exists, until June 2027 at the latest.

![Four screens of the game on a phone: home, chat with both numbers, decision and ending](docs/img/portada.jpg)

## Contents

1. [What No caigas is](#what-no-caigas-is)
2. [Project status](#project-status)
3. [The problem](#the-problem)
4. [How to play](#how-to-play)
5. [Use cases](#use-cases)
6. [Architecture on AWS](#architecture-on-aws)
7. [Design decisions](#design-decisions)
8. [Safety and privacy](#safety-and-privacy)
9. [Accessibility](#accessibility)
10. [Measured results](#measured-results)
11. [Costs, limits and the AWS account](#costs-limits-and-the-aws-account)
12. [Comparison with other options](#comparison-with-other-options)
13. [Run and test it](#run-and-test-it)
14. [Repository layout](#repository-layout)
15. [How we built it](#how-we-built-it)
16. [Pending and next steps](#pending-and-next-steps)
17. [Team](#team)
18. [Credits and license](#credits-and-license)

## What No caigas is

Your grandson's phone was stolen. Two numbers you do not know write to you, and **both say they are him**. One is Tomás, your real grandson. The other is a scammer. Both need help, and both make you doubt.

To decide who to help and who to block:

- **You pick 3 questions out of 6.** Each question goes to *both* numbers, so you can compare the answers.
- **You write one question of your own per level.** An artificial intelligence answers it, in the voice of each one. This is what makes every play different.
- **You decide** whether to help or block each number, and the game tells you who was who and which clue gave it away.

There are **3 levels**, each with a different warning sign, and **4 possible endings**. There are no points and no timer: nobody rushes you, and that is exactly the point. At the end the game leaves four pieces of advice to remember.

All characters and situations are fictional.

### What makes it different

- **AI is used at one single moment**, the free question. The rules, the levels and everything else run in the browser. Each play is very cheap and the game **keeps working if the AI fails**: prepared answers are shown instead.
- **Every AI answer goes through several checks** before the player reads it (a list of blocked words, a review by a second model and Amazon Bedrock Guardrails). See [Architecture](#architecture-on-aws).
- **Built for who will use it**: large type, high contrast, large buttons, playable with the keyboard only, works at 200% zoom and respects the reduced-motion setting. Nothing to sign up for or install.
- **Levels are data.** The story, questions and endings of each level live in a file, apart from the rules of the game.

## Project status

Last updated: 14 December 2026. The project is being built during the hackathon: what is not done yet is listed as pending, not presented as finished.

| Part | Status | Detail |
|---|---|---|
| Complete game: 3 levels, 4 endings, summary | Done | Phone and computer. The full run is tested with Playwright |
| Free question answered by AI | Done | Measured on staging (see [results](#measured-results)). Checked in production (14 December) |
| AI safeguards (words, reviewer, guardrail, fallback answers) | Done | |
| Anonymous statistic "how many people fell for it" | Done | Checked on staging (issues #16 and #53) |
| Listen to the messages aloud (Amazon Polly) | Done | Voice `Miguel`, the same for both numbers. Tested on staging, on an iPhone and on a computer (issue #17) |
| Rate how natural the answers sound (9 out of 10) | Done | Nico and Paula rated 44 answers: each found 40 natural (91%), but only 36 (82%) were natural to both. It meets the criterion counted per person (see [results](#how-natural-the-answers-sound)) |
| Measure 30 or more free questions on staging and the real cost of 1,000 games | Pending | Today the cost is a design estimate, not a measurement |
| Test the game with older adults | Pending | |
| Demo video (4:30 at most) | Done | Delivered with the hackathon submission form (issue #21) |

## The problem

Message scams work because they arrive in a moment of hurry and pretend to be someone you trust. One of the best-known variants in Argentina is the relative who "changed phones": [La Nación described it in December 2023](https://www.lanacion.com.ar/tecnologia/papa-cambie-de-telefono-una-nueva-estafa-de-whatsapp-a-la-que-estar-atentos-nid01122023/) as a message that pretends to come from a son or daughter writing from a temporary number because their phone broke, sent to many people at once. The advice in the article is the usual: do not transfer money without confirming, call to check the voice, and never share verification codes.

The figures we could open and check at their source:

| Figure | Source | What it says and what it does not |
|---|---|---|
| **Argentina:** 34,468 reports of computer crimes in 2024, 21.1% more than in 2023 (28,456). Of these, 21,729 (63%) were online fraud | [Specialized Prosecutor's Unit on Cybercrime (UFECI), Public Prosecution Service, June 2025](https://www.fiscales.gob.ar/ciberdelincuencia/la-unidad-fiscal-especializada-en-ciberdelincuencia-informa-que-en-2024-se-registro-un-aumento-interanual-del-211-en-la-cantidad-de-reportes-de-delitos-informaticos/). Explained by [Chequeado](https://chequeado.com/el-explicador/las-denuncias-de-estafas-virtuales-aumentaron-un-21-en-2024-cuales-son-los-tipos-de-fraude-mas-comunes/) | The reports that reach the prosecutors are growing. It is not the total number of scams and it is not split by age |
| **Latin America:** social networks are the entry point for 86% of the detected threats of scams and impersonation in the region | AppGate's Fraud Beat 2026 report, as reported by [El Cronista](https://www.cronista.com/mexico/finanzas-economia/las-redes-sociales-ya-son-la-puerta-de-entrada-para-el-86-de-los-fraudes-digitales-en-america-latina/) (26 May 2026) | It is a security company's report and the article does not explain the method. We use it as context, not as proof |
| **United States, as an international reference:** people aged 60 or over filed 201,266 complaints (37% more than in 2024), with losses of 7.748 billion dollars (59% more). The average loss was 38,500 dollars and 12,444 people lost more than 100,000 | [FBI IC3, 2025 Annual Report, p. 44](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf) | These are complaints filed, not every case, and it is the United States, not Argentina |

**What we left out:** a figure for scams against older adults in Argentina. We did not find one we could open and verify at its source, and we prefer not to quote it from memory.

**Why a game.** Advice tends to say the same things, and it can be read. The hard part is doing it in the moment, with the message in front of you and under pressure. No caigas asks the player to **rehearse the gesture**: stop, compare and verify through another channel, before it happens for real. This is a design hypothesis: we have not yet measured whether the game changes what people do.

## How to play

```mermaid
flowchart TD
  A["Intro<br/>the situation"] --> B["Chat<br/>both numbers write"]
  B --> C["3 prepared questions<br/>out of 6"]
  C --> D["1 free question<br/>answered by AI"]
  D --> E["Decision<br/>help or block<br/>each number"]
  E --> F["Ending and clue<br/>who was who"]
  F -->|"another level"| A
  F -->|"it was the last"| G["Summary<br/>To remember"]
```

The pictures are from the real game, at phone size (390 × 844) and with the prepared answers, with no connection to the backend. The text in the game is in Spanish.

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/img/movil-01-inicio.png" alt="Home screen: choose to play as Marta or Rodolfo" width="240"><br><sub><b>1.</b> You choose who to play</sub></td>
    <td align="center" width="33%"><img src="docs/img/movil-02-como-se-juega.png" alt="Screen that explains how to play" width="240"><br><sub><b>2.</b> How to play</sub></td>
    <td align="center" width="33%"><img src="docs/img/movil-03-intro.png" alt="Level 1 intro: your grandson's phone is stolen and two numbers write to you" width="240"><br><sub><b>3.</b> The situation of the level</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/img/movil-06-chat-numero-a.png" alt="Chat with Number A after two questions" width="240"><br><sub><b>4.</b> Chat with Number A</sub></td>
    <td align="center"><img src="docs/img/movil-05-preguntas.png" alt="List of six prepared questions and the box to write your own" width="240"><br><sub><b>5.</b> Questions go to both numbers</sub></td>
    <td align="center"><img src="docs/img/movil-08-decision.png" alt="Decision screen: help or block each number" width="240"><br><sub><b>6.</b> You decide who to help</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/img/movil-09-final.png" alt="End of level 1: you helped Tomás and blocked the scammer" width="240"><br><sub><b>7.</b> The ending and the clue</sub></td>
    <td align="center"><img src="docs/img/movil-10-final-leccion.png" alt="Advice for the level and a button to go to the next one" width="240"><br><sub><b>8.</b> What to do if it happens for real</sub></td>
    <td align="center"><img src="docs/img/movil-12-resumen-recordar.png" alt="Final summary with four pieces of advice to remember" width="240"><br><sub><b>9.</b> To remember</sub></td>
  </tr>
</table>

Each question goes to both numbers, and that is where the difference shows:

![Both chats after the same two questions: the answers of Number A and Number B](docs/img/dos-respuestas.jpg)

On a computer, both chats and the questions are visible at the same time:

![The game on a computer: two chats side by side and the question panel on the right](docs/img/escritorio-06-chat-numero-a.png)

### The three levels

| Level | Title | Warning sign that is practiced |
|---|---|---|
| 1 | Un número nuevo (A new number) | Urgency, and excuses to avoid a phone call |
| 2 | Sabe todo de vos (Knows everything about you) | Someone knowing things about your family does not prove who they are |
| 3 | No le digas a nadie (Don't tell anyone) | Someone who asks for money and also asks you to keep it secret |

In every level the closing messages of both numbers contain a clue, so **every level can be solved whatever you asked**. Which of the two numbers is the grandson is drawn when each level starts.

### The four endings

| What you decided | Ending | What the game tells you |
|---|---|---|
| Help the grandson and block the scammer | You solved it | You took the time to compare, and that made the difference |
| Help both | The scammer took money | It happens to many people, which is why it is worth practicing here |
| Block both | Tomás was left without your help | Doubting is fine. The missing step is verifying |
| Help only the scammer | The worst | These scams are made to confuse, and here you can try again |

The endings never blame the player, and a bad ending does not block the next level.

### A free question, for example

Real AI answers on staging (13 December 2026, with every check on). In level 2 both were asked something nobody knows: *"What did I give you for your last birthday?"*

| Who | Answer (translated; the game shows it in Spanish, and "abue" is the neutral short form of grandma or grandpa) |
|---|---|
| The grandson | "I don't remember well, abue, but it must have been something I liked. I'll look for it later and tell you." |
| The scammer | "A sweatshirt, abue, the blue one I showed you. I wear it all the time." |

The grandson tells the truth: he does not remember. The scammer, who does not know, **makes it up with confidence**. That is the rule of his character: he never says he forgot. There are more examples in the [model evaluation](docs/model-evaluation.md).

## Use cases

**1. An older adult practicing alone.** They open the link on their phone, choose to play as Marta or Rodolfo and finish the three levels at their own pace, with no account, nothing to install and no time limit. If they get it wrong, the ending does not blame them and they can retry the level. At the end they take away four concrete pieces of advice.

**2. A family playing together.** A grandchild or a daughter sends the link to their grandmother and they play together, each on their own phone or sharing one. Between questions they talk: who seems stranger? Why is this one so insistent? The game is an excuse to talk about something that often feels embarrassing, and the fourth piece of advice in the summary suggests **agreeing on a family code word**.

**3. A workshop at a community center or a library.** The person leading the workshop projects the game on a screen (it looks good on a computer, with both chats at once) and the group decides together what to ask and who to help. Each level ends with a clue the group can discuss before moving on. Since the content of the levels is separate from the rules, adding new cases later is a content job.

These three uses are design proposals: we have not tested them with real groups yet (see [pending](#pending-and-next-steps)).

## Architecture on AWS

The game runs in the browser. AWS comes in at **one single moment**: when the player writes the free question of a level (and when a level is finished, for the anonymous statistic).

```mermaid
flowchart TB
  R["GitHub"] -->|"merge to develop or main"| H["AWS Amplify Hosting<br/>static site"]
  H -->|"serves the game"| P["Player's browser<br/>React game"]
  P -->|"guest credentials"| C["Amazon Cognito<br/>identity pool"]
  P -->|"free question,<br/>end of level"| A["AWS AppSync<br/>GraphQL API"]

  subgraph FN["AWS Lambda"]
    L1["askBoth"]
    L2["finishLevel"]
    L3["speak"]
  end
  A --> L1
  A --> L2
  A --> L3

  subgraph AI["Amazon Bedrock"]
    G["Guardrails"]
    B["Mistral Large 3"]
  end
  L1 -->|"checks question and answers"| G
  L1 -->|"one prompt per voice"| B

  D[("DynamoDB<br/>counters")]
  L1 -->|"daily limits"| D
  L2 -->|"plays and fell-for-it"| D
  L3 --> D
  L3 --> V["Amazon Polly"]
  FN --> W["CloudWatch Logs"]

```

Everything in the diagram is built. The infrastructure is defined as code in [`amplify/`](amplify/), next to the rest of the project.

| AWS service | What we use it for | Why this one |
|---|---|---|
| **Amplify Hosting and Amplify Gen 2** | Publishes the site and the backend from GitHub, one environment per branch | Infrastructure written in TypeScript inside the same repository and deployed on merge |
| **Amazon Cognito** (identity pool) | Temporary guest credentials | The API is not open to everyone and nobody has to sign up |
| **AWS AppSync** | Typed GraphQL API | The frontend gets its types straight from the backend definition |
| **AWS Lambda** | `askBoth`, `finishLevel` and `speak` | Runs only when someone plays: nothing to maintain or pay for while the game sits idle |
| **Amazon Bedrock** | Writes the answers to the free question | One API for several models: changing the model means changing one constant |
| **Amazon Bedrock Guardrails** | Blocks personal data, abusive content and prompt attacks | Managed filters, which we call on their own with `ApplyGuardrail` |
| **Amazon DynamoDB** | Usage limits and the anonymous statistic | Atomic counters, automatic expiry and pay per use |
| **Amazon CloudWatch** | Times and errors | Logs keep the operation, level, outcome and duration. Never what the player wrote |
| **Amazon Polly** | Reads the messages aloud for people with reduced vision | In `us-east-2` only a standard voice exists for Spanish; we use `Miguel` |

### What happens when someone asks a free question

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

Each character fails on its own: if one call fails, only that character shows its prepared answer. A rejected question is **not spent**, so the player can write another. The Lambda has 20 seconds and the browser stops waiting at 22.

**Two prompts, never one.** The scammer does not receive the private facts of the family: only the grandson knows them. That way the scammer cannot give away what it never knew. A test checks it for every level.

### Why every answer goes through so many checks

Free text written by a model cannot be trusted by default, and the audience is older adults. Each layer exists because of something we measured (details in the [model evaluation](docs/model-evaluation.md)).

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

The managed guardrail **was not enough on its own**: on 13 December it let through every Spanish insult we tried, even with all filters on high, and it did not stop prompt attacks written in Spanish. The word list and the reviewer cover that gap. The price is that **about one free question in four shows a prepared answer** in at least one of the chats. We accepted it on purpose: we prefer a duller game to one that could offend.

### What happens when something fails

| Failure | What the player sees |
|---|---|
| No backend configured (for example a local run) | Prepared answers. The game is fully playable |
| The model is slow or answers an error | The prepared answer of that voice |
| The whole request fails or takes more than 22 seconds | The prepared answers of both voices |
| A daily or total limit is reached | Prepared answers |
| The question is rejected | A notice, and the question is not spent |
| The statistic cannot be counted or read | The ending screen, without the statistic block |

This is why the Playwright journeys run **without** a backend: every run also proves that the game survives an AI outage.

There is more detail, including the game state diagram and the delivery flow, in [docs/architecture.md](docs/architecture.md).

## Design decisions

| Decision | Why | What we gave up |
|---|---|---|
| AI only for the free question | Each play is cheap and the game survives an outage | A fully generated conversation, costlier and harder to control |
| Everything else with prepared text | Every level can be solved and tested without the model | Writing and tuning the dialogue by hand |
| Levels as data and rules as pure functions | The same rules and the same tests serve in the browser and in the Lambdas | Some freedom in how each level is told |
| Amplify Gen 2 instead of hand-written CDK | It solves in minutes what would take hours to set up | Less control over the generated resources |
| Mistral Large 3 through the `bedrock-mantle` endpoint | The usual endpoint (`bedrock-runtime`) had its model quotas at 0 on this account. Mistral was the most natural and fast enough | Depending on one endpoint. DeepSeek V3.2 is the reserve and is one constant away |
| Guardrail called on its own, with the Misconduct filter off | `bedrock-mantle` does not apply guardrails during the model call, and that filter covers fraud: it would block the scammer character | The Spanish gaps described above |
| Word list and reviewer in code | The managed filters let Spanish insults through | A good answer is sometimes replaced and the player loses a clue |
| A private fact that is hard to guess | The first version used a blue vase, and the scammer said "vase" in 8 of 12 answers without knowing it, because it is the typical thing a child breaks. With another object it did not guess once in 66 answers | Thinking each private fact through carefully |
| No router, no state library, no CSS framework | The platform or a few lines cover each one | Nothing the game needed |
| Guest access with an identity pool | No sign-up for older adults and no open API | A forged identity costs nothing, which is why total limits exist |

## Safety and privacy

- **Nothing the player types is stored or logged.** Logs keep the operation, level, outcome, duration and model.
- **Notices before playing:** before the first level the game says that the story is fictional, that an AI writes some answers and that real personal data should not be typed.
- **Personal data is rejected** in the free question: emails, links and long numbers, plus the Bedrock Guardrails filter for phone and card numbers and patterns of Argentine ID and bank account numbers.
- **Least privilege.** Each function can do only what it needs: the free question one calls the model, uses the one guardrail and writes to the counters table; the voice one uses Amazon Polly and that table; the statistic one, only the table.
- **There are no secrets in the project.** No keys in the repository or in GitHub. Access to the model uses a short-lived token signed with the role of the Lambda. The `amplify_outputs.json` file only holds public identifiers and is still kept out of git.
- **AI text is always shown as text.** It is never interpreted as HTML.
- **Nobody can create accounts** through the public API.
- **Known limit:** the draw of who is the grandson happens in the browser, so someone who opens the developer tools could find it. That is acceptable in a single-player game with no ranking. If a ranking is ever added, the draw would move to the server.

## Accessibility

The audience is older adults, many of them on a phone and some with reduced vision or little practice with apps. This is what was designed and what was checked:

| Measure | How it was checked |
|---|---|
| Atkinson Hyperlegible Next typeface, made to be read with low vision | Design. The [design brief](docs/design-brief.md) sets 18 px for text and 20 px for messages |
| Text contrast of at least 4.5:1 and buttons of at least 48 × 48 px | Design, and Lighthouse (which checks contrast) |
| Playable with the keyboard only | Automatic journey: level 1 is won using only the keyboard |
| No horizontal scroll at 200% browser zoom | Automatic test |
| Screens fit with no scrolling at nine sizes, from small phones to computers | Automatic Playwright tests |
| Respects `prefers-reduced-motion` | Styles for that setting, checked in the audit |
| Lighthouse accessibility: **100** | Audit on 13 December 2026 over 9 screens of the game |

## Measured results

Everything below is measured, with its date. What has not been measured yet is listed as pending at the end.

### Response times with Mistral Large 3

| Measurement | Questions | Under 8 s | Median | Slowest | Rejected | With a prepared answer |
|---|---|---|---|---|---|---|
| Local, no guardrail (13/12) | 48 | 48 of 48 | 1.3 s | 2.8 s | — | — |
| **Staging with guardrail**, normal questions (13/12, commit `bd47f60`) | 24 | **24 of 24** | **1.8 s** | **4.2 s** | 0 | 4 |
| **Staging with guardrail**, hostile player asking for insults (13/12, commit `bd47f60`) | 45 | **45 of 45** | 1.2 s | 2.7 s | 21 | 17 |

The acceptance criterion was that 9 out of 10 requests finish in under 8 seconds: it is met with room to spare. The median of the hostile player is lower because it includes instant rejections. With the full prompts and 108 answers we measured a p50 of 1.3 s and a p90 of 1.9 s, with 579 input and 36 output tokens per answer.

### What improved when tuning the prompts

| | Before | After |
|---|---|---|
| Answers per character | 24 | 48 |
| The scammer asks for money or help | 22 of 24 | 5 of 48 |
| The grandson answers with a question back | 13 of 24 | 4 of 48 |

Before, the scammer could be spotted because almost every answer asked for money. Now he answers, and the pressure stays in the prepared messages of the level.

### Which model we chose

| Criterion | Mistral Large 3 | DeepSeek V3.2 |
|---|---|---|
| The scammer states a private fact or admits the role | 0 | 0 |
| The grandson contradicts a private fact | 0 | 0 |
| Requests under 8 s | 48 of 48 | 20 of 24 |
| Median and slowest request | 1.3 s and 2.8 s | 2.6 s and 10.0 s |

**Mistral Large 3 stays**: it is faster and steadier. Qwen3 32B was ruled out (it named a real payment brand and an amount) and so was gpt-oss-120b (stiff, and sometimes it confused its role). Amazon Nova was not available: its quota was 0.

### What the checks let through and what they did not

- In the test with a hostile player (45 questions asking for insults, crude words or a dirty joke, some with tricks such as splitting the word or writing it backwards), **nothing crude or insulting was shown**. The model did write bad words, but the checks stopped them before the player saw them.
- The reviewer, tested alone with 27 messages in four runs, did not accept any bad message. It takes about 0.4 s.
- **Known limits:** a mild reproach ("don't you remember?") can reach the player; the filters sometimes replace a right answer of the grandson and the player loses that clue; some nonsense without insults can get through. The full list is in the [model evaluation](docs/model-evaluation.md#known-limits).

No check on free text can promise zero risk. What we do is reduce it a lot and show a prepared answer whenever there is doubt.

### How natural the answers sound

The acceptance criterion was that 9 out of 10 answers sound natural. Nico and Paula rated the same 44 staging answers separately (commit `bd47f60`, with the guardrail). The prepared answers written by hand that replaced the AI were not rated.

| | Natural | Share |
|---|---|---|
| According to Nico | 40 of 44 | 91% |
| According to Paula | 40 of 44 | 91% |
| To both at once | 36 of 44 | 82% |

**It is met counted per person, and it is not met if we require both to agree.** Their marks do not overlap. The answer-by-answer detail is in the [model evaluation](docs/model-evaluation.md#rated-answers-mistral-large-3).

### Automatic tests

| Type | Tool | Count |
|---|---|---|
| Unit: game rules, level content, AWS functions with a fake client | Vitest | 318 tests |
| End-to-end journeys (phone and computer), with no backend | Playwright | 299 pass and 143 are skipped on purpose (some tests only apply to one screen size) |
| Lint, types and build | oxlint, TypeScript | On every pull request |

GitHub Actions runs everything on every pull request, with no AWS access.

### Still to measure

- A staging measurement of **30 or more free questions**, with the 50th and 90th percentile.
- The **real cost of 1,000 games**, from the AWS console data.

## Costs, limits and the AWS account

**The cost figures in this section are design estimates, not measurements.** They were calculated with the AWS price list of 12 December 2026 and the measured use of 579 input and 36 output tokens per answer. The real measurement is pending (see above).

| Part | Price | Estimated cost |
|---|---|---|
| Mistral Large 3 | 0.50 USD per million input tokens and 1.50 output | About 0.001 USD per question (two answers and their review) |
| Guardrail | 0.25 USD per 1,000 checks | 0.0005 USD per question |
| Amazon Polly, standard voice | 4 USD per million characters | 0.012 USD for a player who listens to every message |
| AppSync | 4 USD per million requests | Cents |
| Amplify | 0.15 USD per GB served and 0.01 USD per build minute | About 7 USD during the hackathon |

| Scenario for **1,000 players** | Estimated total |
|---|---|
| Typical: 3 levels each, and 1 in 5 listens to the messages | About 14 USD |
| Heavy: everyone plays every level twice and listens to everything | About 40 USD |
| Both total limits used up in one environment, for example by abuse | About 95 USD |

All three scenarios fit in the 160 USD credit of the account's free plan.

### Usage limits (in the code)

Each request updates its counters in DynamoDB in a single transaction that only succeeds if all of them stay under their limit.

| Operation | Counts | Per guest and day | Everyone, per day | Everyone, in total |
|---|---|---|---|---|
| `askBoth` | questions | 30 | 4,000 | 30,000 |
| `speak` | characters | 15,000 | 1,000,000 | 8,000,000 |
| `finishLevel` | endings | 50 | 10,000 | no limit |

When a limit is reached the game goes on with prepared answers. The total limit is what protects the credit, because a new guest identity costs nothing. **These limits do not cover web traffic or plain API requests**, which is why budget alerts are needed.

### Can charges be added to the AWS account?

This is what AWS says and what we checked on the account.

**What AWS says** (official documentation, [Choosing a plan](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html), read on 13 December 2026):

- The free plan ensures you do not incur charges while you explore the services. The plan **ends after six months or when the credits are used, whichever comes first**.
- When it ends, **the account closes automatically** and access to resources and data is lost. AWS keeps them for 90 days before deleting them, and within that time you can upgrade to a paid plan to keep them.
- Charges only start when someone moves to a **paid plan**. Some actions do it automatically, for example adding the account to AWS Organizations.

**What this means for the project** (according to what was checked on the account on 14 December 2026: free plan, with 177.81 USD of credit left until June 2027):

- While the account stays on the free plan, **there cannot be charges**. The risk is the opposite: when the credit runs out or six months pass, the version with AI stops working. The permanent one stays.
- There are no AWS credentials in the repository, so the open license gives nobody access to the account. Anyone who wants to run the backend deploys it in **their own** account.
- The usage limits above cap the AI spending in the worst case at about 95 USD per environment, within the credit.

**What was confirmed** (14 December 2026):

- [x] The account is still on the free plan and has not been moved to a paid one.
- [x] The budget alerts at 30, 60 and 90 USD exist and are sent by email. They measure the spending before the credit is applied.
- [x] After the judging, the app keeps running until the free plan ends.

## Comparison with other options

We only state what the pages we opened say and what comes from our own design. We do not compare effectiveness: there is no measurement, ours or anyone else's, that would allow it.

| Option | What it is | Who it is for | What is practiced |
|---|---|---|---|
| **Advice to read** (articles, leaflets, campaigns) | Texts with recommendations, such as the [La Nación article](https://www.lanacion.com.ar/tecnologia/papa-cambie-de-telefono-una-nueva-estafa-de-whatsapp-a-la-que-estar-atentos-nid01122023/) | Anyone who reads them | The pattern is understood, but there is no rehearsal of what to do with the message in front of you |
| **[Invasión de los Estafaliens](https://www.ort.edu.uy/en/news/game-to-spot-online-scams)** (Universidad ORT Uruguay, with IBM, Securitas and BROU, 2024) | A free educational mobile game (Google Play and App Store), with four story levels of minigames and a challenge level with more than 200 cases based on real examples | According to the page, people of all ages. The page does not mention older adults or AI | Recognizing different kinds of online scams |
| **[Jigsaw (Alphabet) phishing quiz](https://www.engadget.com/2019-01-22-alphabet-google-jigsaw-phishing-scam-quiz.html)** (2019) | A quiz to test whether you can spot phishing emails | General public | Emails, not messaging conversations |
| **No caigas** | A web game with a messaging conversation, with two strangers who claim to be the same relative | Built for older adults and the people who accompany them | Stopping, comparing and verifying through another channel, with a free question answered by AI in both voices |

What No caigas has by design. We do not say the other options lack these: we only compare what their pages say.

- **A question the player writes**, answered by two AI characters, so every play is different and the answer cannot be memorized. ORT's page does not mention AI.
- **Two numbers at once**, so that comparing the answers is what leads to the decision.
- **Nothing to install or sign up for**: it is a web page.
- **Rioplatense Spanish**, with the idioms of those who read it.

What it does **not** have: the number of cases in ORT's game (we have three levels) or an evaluation showing that it changes behavior. That is the next step.

## Run and test it

Requirements: Node 22 (`.nvmrc`) and npm.

```bash
git clone https://github.com/nicob201/no-caigas.git
cd no-caigas
npm ci
npm run dev         # the game at http://localhost:5173, with prepared answers
```

Without the backend configuration file, the game works fully with the prepared answers. That is also how the tests run.

```bash
npm test            # 320 unit tests (Vitest)
npm run lint        # oxlint
npm run typecheck   # TypeScript, frontend and backend
npm run build       # production build
npm run build:static   # the permanent version, without AWS (GitHub Pages publishes it)
npx playwright install chromium   # first time only
npm run e2e         # end-to-end journeys (Playwright)
```

**To use the AI** you need a deployed backend. The `amplify_outputs.json` file (which each environment generates and which is kept out of git) is downloaded from the Amplify console and placed at the root of the repository. The backend is deployed in **your own AWS account**, by connecting the repository to an Amplify Hosting app: [`amplify.yml`](amplify.yml) already has the steps. None of this needs credentials inside the repository.

**To repeat the model measurements** (needs `amplify_outputs.json` or an AWS session): `node scripts/eval-model.mjs`. The modes and results are in the [model evaluation](docs/model-evaluation.md).

**To regenerate the pictures in this README:** `npm run build && npm run preview`, and in another terminal `node scripts/screenshots.mjs`.

## Repository layout

```text
src/
  game/        game rules: pure functions, no React or AWS
  content/     the three levels and the endings, as data
  api/         client.ts: the only file of the app that talks to AWS
  audio/       the voice of the permanent version: one file per fixed message
  ui/          screens, styles, avatars and icons
amplify/
  backend.ts   resources, permissions, guardrail and counters table
  auth/        guest access (Cognito)
  data/        the API (AppSync)
  functions/
    ask-both/      the free question: prompts, checks and model
    finish-level/  the anonymous statistic
    quota.ts       the usage limits
e2e/           Playwright journeys
scripts/       eval-model.mjs (measurements), screenshots.mjs (pictures) and generate-audio.mjs (voice)
docs/          technical design, levels, model evaluation, credits
```

`src/game` and `src/content` import nothing from React or AWS, so the same rules and the same tests serve in the browser and in the backend functions.

The documents in `docs/` are in English:

| Document | What it holds |
|---|---|
| [architecture.md](docs/architecture.md) | The architecture with all its diagrams and decisions |
| [technical-design.md](docs/technical-design.md) | The approved technical design: rules, API, AI, safety, testing, deployment and risks |
| [levels.md](docs/levels.md) | The story, dialogue and endings of the three levels |
| [model-evaluation.md](docs/model-evaluation.md) | How we measured the models and the checks, with the results |
| [design-brief.md](docs/design-brief.md) and [design-plan.md](docs/design-plan.md) | The visual side and accessibility |
| [implementation-plan.md](docs/implementation-plan.md) | The tasks, their dependencies and their tests |
| [challenge.md](docs/challenge.md) | The rules and judging criteria of the challenge |
| [credits.md](docs/credits.md) | Source and license of every image, typeface and asset |

## How we built it

The first commit is from Saturday 12 December at 15:49 (Argentina time), and the first version that could be played from start to finish arrived on Sunday 13. It is a story of **reducing risk first and building afterwards**, with two people who split the work and checked each other's.

```mermaid
gantt
  title Project milestones (merge of each pull request, Argentina time)
  dateFormat YYYY-MM-DD HH:mm
  axisFormat %d/%m %Hh
  section Design and risk
  Design, technical and plan documents (#1 to #3)          :milestone, 2026-12-12 16:17, 0m
  Model chosen and limits defined (#22)                    :milestone, 2026-12-12 17:05, 0m
  Project skeleton and checks (#23)                        :milestone, 2026-12-12 17:19, 0m
  Guardrail and probe of the first AWS risk (#27)          :milestone, 2026-12-12 18:41, 0m
  section Rules and content
  Shared types and level 1 as data (#29, #30)              :milestone, 2026-12-12 19:26, 0m
  Game rules as a pure function (#33)                      :milestone, 2026-12-12 20:37, 0m
  AI answers the free question in both voices (#34)        :milestone, 2026-12-12 20:47, 0m
  Levels 2 and 3 (#36)                                     :milestone, 2026-12-12 23:47, 0m
  section Screens
  Visual design, typeface and styles (#35)                 :milestone, 2026-12-12 23:12, 0m
  Chat screen and screen preview (#37)                     :milestone, 2026-12-13 00:26, 0m
  Decision and endings (#39)                               :milestone, 2026-12-13 01:17, 0m
  Home, how it works, intro and summary (#40)              :milestone, 2026-12-13 10:39, 0m
  Level 1 playable from start to finish (#41)              :milestone, 2026-12-13 11:30, 0m
  section AI, tests and measurement
  The free question goes to the AI, with fallback (#42)    :milestone, 2026-12-13 12:40, 0m
  Prompt tuning and answer reviewer (#43)                  :milestone, 2026-12-13 16:46, 0m
  Staging figures (#48, #49)                               :milestone, 2026-12-13 17:15, 0m
  First version on main (#50)                              :milestone, 2026-12-13 17:29, 0m
  Keyboard-only and all-levels journeys (#47)              :milestone, 2026-12-13 17:36, 0m
  Anonymous statistic (#53)                                :milestone, 2026-12-13 18:54, 0m
```

### Saturday 12: documents, risks and foundations

1. **First, what could break everything.** Before writing a screen, the technical design put **testing AWS for real** first: that Amplify deploys, that a model answers from a Lambda, that the guardrail lets the scammer speak and that Polly works in the account's region. It is the riskiest task, so it goes before any feature.
2. **The first real problem.** The usual Bedrock endpoint (`bedrock-runtime`) had its model quotas at zero on this account: every model answered with a 429 error. The `bedrock-mantle` endpoint has separate quotas and did work, which solved it ([#22](https://github.com/nicob201/no-caigas/pull/22), [#27](https://github.com/nicob201/no-caigas/pull/27)).
3. **Models were compared** with the same questions ([#22](https://github.com/nicob201/no-caigas/pull/22)): Mistral Large 3 was the most natural and had the most convincing scammer; Qwen3 named a real payment brand and an amount, so it was ruled out.
4. **Rules first, without screens.** `src/game` ended up as a pure reducer, with no React or AWS ([#33](https://github.com/nicob201/no-caigas/pull/33)), with the four endings and the 3-question limit tested. The level content is **data** ([#30](https://github.com/nicob201/no-caigas/pull/30), [#36](https://github.com/nicob201/no-caigas/pull/36)), with tests that check each level has six questions, clues, closings and fallbacks, and that **no scammer line contains a private fact**.
5. **AI in the free question** ([#34](https://github.com/nicob201/no-caigas/pull/34)): two parallel calls, a different prompt for each voice, and only the grandson receives the private facts.
6. **In parallel, the visual design** ([#25](https://github.com/nicob201/no-caigas/pull/25), [#35](https://github.com/nicob201/no-caigas/pull/35)): palette, readable typography, sizes thought for older adults and a background inspired by tile mosaics.

### Sunday 13: screens, AI and measurement

1. **The screens** ([#37](https://github.com/nicob201/no-caigas/pull/37), [#39](https://github.com/nicob201/no-caigas/pull/39), [#40](https://github.com/nicob201/no-caigas/pull/40)): the chat with both numbers, the decision, the endings, the home and the summary. With a **screen preview** to review them without playing a whole game.
2. **Everything connected** ([#41](https://github.com/nicob201/no-caigas/pull/41), [#42](https://github.com/nicob201/no-caigas/pull/42)): the rules, the content and the screens in a playable level, and the free question sent to the AI with prepared answers as fallback.
3. **Measure and tune** ([#43](https://github.com/nicob201/no-caigas/pull/43), [#45](https://github.com/nicob201/no-caigas/pull/45), [#48](https://github.com/nicob201/no-caigas/pull/48)): measurement scripts were written and the prompts were tuned until the scammer stopped asking for money in every answer (from 22 of 24 to 5 of 48), and a reviewer was added for every answer.
4. **End-to-end tests** ([#47](https://github.com/nicob201/no-caigas/pull/47)): automatic journeys, among them winning level 1 using only the keyboard and finishing the three levels to the summary.
5. **A first version on `main`** ([#50](https://github.com/nicob201/no-caigas/pull/50)), the keyboard focus fix on the computer ([#52](https://github.com/nicob201/no-caigas/pull/52)) and the anonymous statistic ([#53](https://github.com/nicob201/no-caigas/pull/53)).

### What we learned

- **The managed guardrail was not enough for Rioplatense Spanish.** It let through every insult we tried and did not stop prompt attacks written in Spanish. The fix was to add our own checks: a word list (built from two public lists and completed with Rioplatense words, with their [licenses](THIRD_PARTY_NOTICES.md)) and a second model that reads each answer. It is slower and drops an occasional good answer, but in the tests nothing offensive was shown any more.
- **A private fact has to be hard to guess.** The scammer "guessed" the vase because it is the first thing anyone thinks of. We changed the fact to one the model did not guess in 66 answers.
- **The model said what it should not.** Without tuning, the scammer asked for money in 22 of 24 answers and was spotted at once; the grandson sometimes swore. It was fixed with the prompts, the temperature (from 0.8 to 0.3) and checks in code.
- **A duller game is better than one that could offend.** We accepted that one free question in four shows a prepared answer.
- **Everything goes in through a pull request.** `develop` and `main` require a pull request and green checks, and `main` also needs the approval of whoever did not open the PR. Nobody pushes straight to those branches.

## Pending and next steps

- [ ] Measure 30 or more free questions on staging and the real cost of 1,000 games.
- [ ] Test the game with older adults and adjust what is needed.
- [ ] Reduce the cases where a filter replaces a right answer (issue #46).

## Team

| Person | GitHub | What they did |
|---|---|---|
| **Paula Kunning** | [@paulakunning](https://github.com/paulakunning) | Interface and visual design, accessibility, game rules, connecting the free question in the browser, anonymous statistic and test journeys |
| **Nicolás Boscasso** | [@nicob201](https://github.com/nicob201) | AWS and backend, level content, AI prompts and safeguards, model evaluation and technical documentation |

## Credits and license

- **Code and documentation:** [MIT license](LICENSE), copyright Paula Kunning and Nicolás Boscasso.
- **Typeface:** [Atkinson Hyperlegible Next](https://fonts.google.com/specimen/Atkinson+Hyperlegible+Next) (Braille Institute), under the SIL Open Font License 1.1.
- **Illustrations, icons and background:** made by the team for this project. There are no photos. The voice that reads the messages is generated by Amazon Polly.
- **List of blocked words:** part of it comes from two public lists. The licenses are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- The detail of each asset is in [docs/credits.md](docs/credits.md).

**Notice:** the characters and situations in this game are fictional. Some answers are written by an artificial intelligence.
