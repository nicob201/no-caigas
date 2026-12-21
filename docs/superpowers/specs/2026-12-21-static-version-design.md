# Permanent version without AWS

Small change. Approved on 2026-12-21.

## Intent

The AWS account is on the free plan and closes on 2027-06-12, or earlier if the credit runs out. The game must stay playable after that without anybody having to remember or do anything.

## Goals

- A second build of the game, published on GitHub Pages now, next to the Amplify one.
- It makes no request to AWS.
- It keeps the voice: the same Polly voice, from audio files in the repository.

**Non-goals:** AI answers in this version, the statistic, moving the AI to another provider, deleting anything in AWS.

**Anti-goals:** the Amplify version changes its behaviour, or the permanent version shows a control or a text about something it does not have.

## Constraints

- The audio has to be generated before the account closes.
- The browser tests run without `amplify_outputs.json` and use the free question, so a missing configuration cannot be what selects this version.
- `main` receives changes only through a release from `develop`, and each pull request needs Pau's approval.

## Approaches

1. **Publish the permanent version now (picked).** Both links work until the account closes, then one stays. Nothing to do later.
2. Leave it ready and switch by hand later. Somebody has to remember, and the audio still has to be generated now.

For the voice: saved Polly files (picked) keep one voice everywhere; the browser voice changes with the device and may have no Spanish voice.

## How

- `vite build --mode static --base=/no-caigas/` selects the version.
- No free question, and no text that mentions it or the AI.
- No statistic.
- "Escuchar" plays a saved file for each fixed message: 54 texts, 3,247 characters, about 0.013 USD with the standard voice.
- A test fails when a fixed message has no audio file.
- A GitHub Actions workflow publishes it on every push to `main`.
- Both READMEs show the two links: with AI (until June 2027) and permanent. The repository's sidebar link points to the permanent one.

## Left to the builder

How a text maps to its audio file, the script that generates the files, and the exact wording of the adjusted texts, in Argentine Spanish like the rest of the game.
