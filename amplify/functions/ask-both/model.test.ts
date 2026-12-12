import { afterEach, expect, test, vi } from 'vitest'
import { askModel, MODEL_ID } from './model'

vi.mock('@aws/bedrock-token-generator', () => ({
  getTokenProvider: () => async () => 'test-token',
}))

afterEach(() => vi.unstubAllGlobals())

const answering = (response: Response) => {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => response)
  vi.stubGlobal('fetch', fetch)
  return fetch
}

test('sends the prompt and the question apart, with the tested settings and a time limit', async () => {
  const fetch = answering(Response.json({ choices: [{ message: { content: 'Hola abue' } }] }))

  expect(await askModel('Sos Tomás.', '¿Dónde estás?')).toBe('Hola abue')

  const [url, init] = fetch.mock.calls[0]
  expect(url).toBe('https://bedrock-mantle.us-east-2.api.aws/v1/chat/completions')
  expect(init!.headers).toMatchObject({ Authorization: 'Bearer test-token' })
  expect(init!.signal).toBeInstanceOf(AbortSignal)
  expect(JSON.parse(init!.body as string)).toEqual({
    model: MODEL_ID,
    max_tokens: 120,
    temperature: 0.8,
    messages: [
      { role: 'system', content: 'Sos Tomás.' },
      { role: 'user', content: '¿Dónde estás?' },
    ],
  })
})

// The body of an error can repeat the question, and errors end up in the log.
test('an HTTP error names the status and leaves the body out', async () => {
  answering(new Response('you asked: ¿Dónde estás?', { status: 429 }))

  const error = (await askModel('Sos Tomás.', '¿Dónde estás?').catch((failure: unknown) => failure)) as Error

  expect(error.name).toBe('ModelHttp429')
  expect(String(error)).not.toContain('¿Dónde estás?')
})

test('a reply without text is an empty answer', async () => {
  answering(Response.json({ choices: [{ message: { content: null } }] }))

  expect(await askModel('Sos Tomás.', '¿Dónde estás?')).toBe('')
})
