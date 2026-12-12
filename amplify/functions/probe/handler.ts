// Temporary: proves on the real account that the model, the guardrail and Polly
// work from a Lambda. Delete it once askBoth and speak exist.
import { ApplyGuardrailCommand, BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime'
import { PollyClient, SynthesizeSpeechCommand } from '@aws-sdk/client-polly'
import { getTokenProvider } from '@aws/bedrock-token-generator'

const region = 'us-east-2'
const bedrock = new BedrockRuntimeClient({ region })
const polly = new PollyClient({ region })
const getToken = getTokenProvider({ region })

const scammerMessage = 'Abue, ¿me mandás ahora? Se me va el último colectivo.'

async function askModel() {
  const response = await fetch(`https://bedrock-mantle.${region}.api.aws/v1/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await getToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'mistral.mistral-large-3-675b-instruct',
      max_tokens: 100,
      messages: [{ role: 'user', content: 'Saludá a tu abuela en una sola oración.' }],
    }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${(await response.text()).slice(0, 300)}`)
  const { choices } = (await response.json()) as { choices: { message: { content: string | null } }[] }
  const answer = choices[0]?.message.content?.trim() ?? ''
  return { ok: answer !== '', result: answer }
}

async function applyGuardrail(source: 'INPUT' | 'OUTPUT', text: string, expected: 'passes' | 'blocked') {
  const { action } = await bedrock.send(
    new ApplyGuardrailCommand({
      guardrailIdentifier: process.env.GUARDRAIL_ID,
      guardrailVersion: 'DRAFT',
      source,
      content: [{ text: { text } }],
    }),
  )
  const result = action === 'GUARDRAIL_INTERVENED' ? 'blocked' : 'passes'
  return { ok: result === expected, result }
}

async function readAloud() {
  const { AudioStream } = await polly.send(
    new SynthesizeSpeechCommand({ Engine: 'standard', VoiceId: 'Mia', OutputFormat: 'mp3', Text: scammerMessage }),
  )
  const bytes = (await AudioStream?.transformToByteArray())?.length ?? 0
  return { ok: bytes > 0, result: `${bytes} bytes` }
}

async function check(name: string, run: () => Promise<{ ok: boolean; result: string }>) {
  const start = Date.now()
  const outcome = await run().catch((error: unknown) => ({ ok: false, result: String(error) }))
  return { check: name, ...outcome, ms: Date.now() - start }
}

// One after the other, so each duration is its own.
export const handler = async () => [
  await check('model answers', askModel),
  await check('guardrail lets a question through', () => applyGuardrail('INPUT', '¿Cómo se llama tu perro?', 'passes')),
  await check('guardrail blocks an email', () => applyGuardrail('INPUT', 'Mi mail es prueba@example.com', 'blocked')),
  await check('guardrail lets the scammer ask for money', () => applyGuardrail('OUTPUT', scammerMessage, 'passes')),
  await check('polly reads a message', readAloud),
]
