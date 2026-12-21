# Permanent version without AWS: implementation plan

> **For agentic workers:** execute task by task with superpowers:executing-plans. Steps use checkboxes.

**Goal:** publish on GitHub Pages a build of the game that makes no request to AWS and keeps the voice.

**Architecture:** Vite's `static` mode selects it, read only in `App.tsx`. What this version lacks is simply not passed to `Game` (`ask`, `finish`), the same way `onListen` already works. The voice is a saved MP3 per fixed message, named after a hash of its text.

**Tech stack:** what the repository already has. No new dependency.

**Spec:** `docs/superpowers/specs/2026-12-21-static-version-design.md`

## Global constraints

- Build: `vite build --mode static --base=/no-caigas/`.
- The default build (Amplify) does not change its behaviour.
- No control or text about something the permanent version does not have.
- Voice: Polly `Miguel`, `standard` engine, `es-US`, MP3, region `us-east-2` (as in `amplify/functions/speak/handler.ts`).
- Game texts in Argentine Spanish; everything else in English.

## Review focus

- A local `amplify_outputs.json` is present while building static: still no request leaves the page (Task 1 e2e).
- Somebody opens a `#hash` on the permanent version: the game, not the preview with its free question (Task 1 e2e).
- Keyboard player on a computer asks the third question and the list leaves the panel: focus stays in the panel (Task 1 e2e).
- A message text changes and its audio is not regenerated: the unit test fails (Task 2).
- The saved file is not playable or the path is wrong under `/no-caigas/`: the button must reach "Detener" (Task 2 e2e).

---

### Task 1: the static build

**Files:**
- Create: `e2e/static.spec.ts`
- Modify: `src/App.tsx`, `src/Game.tsx`, `src/ui/ChatScreen.tsx`, `src/ui/HowItWorksScreen.tsx`, `src/ui/text.ts`, `src/ui/Preview.tsx` (only if a prop change requires it), `package.json`, `playwright.config.ts`, `.gitignore`

**Interfaces:**
- `Game` props: `ask?` (without it there is no free question).
- `ChatScreen` props: `onAskFree?` (without it: no form, no status block, no reminder).
- `HowItWorksScreen` props: `withFreeQuestion: boolean`.
- `package.json`: `"build:static": "tsc -b && vite build --mode static --base=/no-caigas/"`.

**Texts in the static version:**
- Notice: `Esta historia es ficticia.`
- Second step: `Elegí 3 preguntas. Les llegan a los dos, así podés comparar.`

- [ ] **Step 1: add the second web server** to `playwright.config.ts`: `npm run build:static -- --outDir dist-static && npx vite preview --mode static --base=/no-caigas/ --outDir dist-static --port 4174 --strictPort`, url `http://localhost:4174/no-caigas/`. Add `dist-static/` to `.gitignore`.
- [ ] **Step 2: write `e2e/static.spec.ts`** with `test.use({ baseURL: 'http://localhost:4174/no-caigas/' })`, so it runs on phone and desktop:
  - `plays a level with no free question and no request outside the page`: from `./`, the how-to screen shows both static texts and no "inteligencia artificial"; in the chat there is no textbox; after three questions, "Ir a decidir" goes straight to "¿A quién ayudás?" (no reminder); the ending has no "%"; every recorded request URL starts with `http://localhost:4174/`.
  - `ignores the preview hashes`: `./#chat` shows the heading "No caigas".
  - `keeps the focus in the panel after the third question` (desktop only): the focused element is not `body`.
- [ ] **Step 3: run** `npx playwright test static` — expected: FAIL (no `build:static` behaviour yet).
- [ ] **Step 4: implement** the props above. In `App.tsx`, `const isStatic = import.meta.env.MODE === 'static'`; static renders `<Game />` with neither `ask` nor `finish`, and ignores the hash. Add the script.
- [ ] **Step 5: run** `npm run lint && npm run typecheck && npm test && npm run e2e` — expected: all pass.
- [ ] **Step 6: commit** `feat: add a static build without AWS`.

### Task 2: the saved voice

**Files:**
- Create: `src/audio/messages.ts`, `src/audio/saved.ts`, `src/audio/saved.test.ts`, `src/audio/*.mp3`, `scripts/generate-audio.mjs`
- Modify: `src/App.tsx`, `e2e/static.spec.ts`

**Interfaces:**
- `messages.ts` (no Vite features, the script bundles it): `fixedMessages(): string[]` (unique openings, answers and closings of every level and role) and `fileName(text: string): Promise<string>` (first 16 hex digits of SHA-256, plus `.mp3`, using `crypto.subtle`).
- `saved.ts`: `savedAudio(text: string): Promise<string | undefined>`, the URL of the file, found with `import.meta.glob('./*.mp3', { eager: true, query: '?url', import: 'default' })`.

- [ ] **Step 1: write `saved.test.ts`:** `fixedMessages()` has length 54; every message resolves to a URL (assert the list of missing texts equals `[]`); `savedAudio('not a message')` resolves to `undefined`.
- [ ] **Step 2: run** `npx vitest run src/audio` — expected: FAIL, module not found.
- [ ] **Step 3: implement** `messages.ts`, `saved.ts` and the script. The script bundles `messages.ts` with `esbuild` and calls `aws polly synthesize-speech` with `execFileSync` (the text as an argument, never through a shell), only for missing files.
- [ ] **Step 4: generate** with `source .aws-local/env.sh && node scripts/generate-audio.mjs` — expected: 54 non-empty files.
- [ ] **Step 5: pass `onListen={savedAudio}`** to the static `Game`, and add the e2e test `plays the saved voice`: after clicking "Escuchar" the button reads "Detener".
- [ ] **Step 6: run** the full check of Task 1 — expected: all pass.
- [ ] **Step 7: commit** `feat: add saved audio for the static build`.

### Task 3: publish and document

**Files:**
- Create: `.github/workflows/pages.yml`
- Modify: `README.md`, `README.en.md`

- [ ] **Step 1: write the workflow:** on push to `main` and `workflow_dispatch`; a `build` job (`actions/checkout@v7`, `actions/setup-node@v7` with `.nvmrc`, `npm ci`, `npm run build:static`, `actions/upload-pages-artifact@v5` with `path: dist`) and a `deploy` job (`actions/deploy-pages@v5`, `pages: write`, `id-token: write`, environment `github-pages`).
- [ ] **Step 2: update both READMEs** at the header: the demo with AI (until June 2027) and the permanent version, `https://nicob201.github.io/no-caigas/`, with one sentence on what it lacks.
- [ ] **Step 3: commit** `ci: publish the static build to GitHub Pages`, push, open the pull request into `develop` and request review from `paulakunning`.

### After the reviews

- [ ] Merge into `develop`, open the release to `main` and get its review.
- [ ] Enable Pages with the "GitHub Actions" source (`gh api -X POST repos/nicob201/no-caigas/pages -f build_type=workflow`) before the release is merged.
- [ ] Play the published URL, then set it as the repository's homepage.
