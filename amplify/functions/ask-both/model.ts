// The only file that knows who the model provider is.
import { getTokenProvider } from '@aws/bedrock-token-generator'

export const MODEL_ID = 'mistral.mistral-large-3-675b-instruct'

const region = 'us-east-2'
const getToken = getTokenProvider({ region })

// The defaults are the characters'. The reviewer changes them, and scripts/eval-model.mjs the model, to compare.
export async function askModel(
  system: string,
  question: string,
  { model = MODEL_ID, temperature = 0.3, maxTokens = 120, timeoutMs = 10_000 } = {},
) {
  const response = await fetch(`https://bedrock-mantle.${region}.api.aws/v1/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await getToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      temperature,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: question },
      ],
    }),
    signal: AbortSignal.timeout(timeoutMs),
  })
  // Only the status: the body can repeat what the player typed, and errors are logged.
  if (!response.ok) throw Object.assign(new Error('the model refused the request'), { name: `ModelHttp${response.status}` })

  const { choices } = (await response.json()) as { choices: { message: { content: string | null } }[] }
  return choices[0]?.message.content ?? ''
}
