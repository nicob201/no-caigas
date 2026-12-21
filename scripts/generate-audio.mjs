// Makes the audio of the permanent version with Amazon Polly, only for the messages that have none.
// Needs an AWS session and the AWS CLI:  node scripts/generate-audio.mjs
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const audio = new URL('../src/audio/', import.meta.url)
const bundle = await build({
  entryPoints: [fileURLToPath(new URL('messages.ts', audio))],
  bundle: true,
  format: 'esm',
  write: false,
})
const { fixedMessages, fileName } = await import(`data:text/javascript,${encodeURIComponent(bundle.outputFiles[0].text)}`)

for (const text of fixedMessages()) {
  const path = fileURLToPath(new URL(await fileName(text), audio))
  if (existsSync(path)) continue
  // The same voice as amplify/functions/speak/handler.ts. The text is an argument, never part of a shell command.
  execFileSync(
    'aws',
    ['polly', 'synthesize-speech', '--region', 'us-east-2', '--engine', 'standard', '--voice-id', 'Miguel',
      '--language-code', 'es-US', '--output-format', 'mp3', `--text=${text}`, path],
    { stdio: ['ignore', 'ignore', 'inherit'] },
  )
  console.log(`${path}  ${text}`)
}
