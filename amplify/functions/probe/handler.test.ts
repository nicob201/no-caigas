import { type ApplyGuardrailCommand, BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime'
import { PollyClient } from '@aws-sdk/client-polly'
import { afterEach, expect, test, vi } from 'vitest'
import { handler } from './handler'

vi.mock('@aws/bedrock-token-generator', () => ({
  getTokenProvider: () => async () => 'test-token',
}))

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function fakeAws({ model, blocks }: { model: Response; blocks: (text: string) => boolean }) {
  vi.stubGlobal('fetch', async () => model)
  vi.spyOn(BedrockRuntimeClient.prototype, 'send').mockImplementation((async (
    command: ApplyGuardrailCommand,
  ) => ({
    action: blocks(command.input.content![0].text!.text!) ? 'GUARDRAIL_INTERVENED' : 'NONE',
  })) as never)
  vi.spyOn(PollyClient.prototype, 'send').mockImplementation((async () => ({
    AudioStream: { transformToByteArray: async () => new Uint8Array(3) },
  })) as never)
}

test('reports the result and duration of the five checks', async () => {
  fakeAws({
    model: Response.json({ choices: [{ message: { content: 'Hola abue' } }] }),
    blocks: (text) => text.includes('@'),
  })

  const report = await handler()

  expect(report).toEqual([
    { check: 'model answers', ok: true, result: 'Hola abue', ms: expect.any(Number) },
    { check: 'guardrail lets a question through', ok: true, result: 'passes', ms: expect.any(Number) },
    { check: 'guardrail blocks an email', ok: true, result: 'blocked', ms: expect.any(Number) },
    { check: 'guardrail lets the scammer ask for money', ok: true, result: 'passes', ms: expect.any(Number) },
    { check: 'polly reads a message', ok: true, result: '3 bytes', ms: expect.any(Number) },
  ])
})

test('a failing check is reported and the others still run', async () => {
  fakeAws({ model: new Response('access denied', { status: 403 }), blocks: () => true })

  const report = await handler()

  expect(report.map(({ ok }) => ok)).toEqual([false, false, true, false, true])
  expect(report[0].result).toContain('403')
})
