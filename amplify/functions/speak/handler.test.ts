import { DynamoDBClient, TransactionCanceledException, TransactWriteItemsCommand } from '@aws-sdk/client-dynamodb'
import { PollyClient } from '@aws-sdk/client-polly'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { handler } from './handler'

const text = 'Abue, soy Tomi.'
const log = vi.fn()

beforeEach(() => {
  log.mockReset()
  vi.spyOn(console, 'log').mockImplementation(log)
})

afterEach(() => {
  vi.restoreAllMocks()
})

// Only AWS is replaced: the quota table and Polly.
function fakeAws({ quota = true } = {}) {
  const table = vi.spyOn(DynamoDBClient.prototype, 'send').mockImplementation((async () => {
    if (!quota) {
      const CancellationReasons = [{ Code: 'ConditionalCheckFailed' }]
      throw new TransactionCanceledException({ message: 'cancelled', $metadata: {}, CancellationReasons })
    }
  }) as never)
  const polly = vi.spyOn(PollyClient.prototype, 'send').mockImplementation((async () => ({
    AudioStream: { transformToByteArray: async () => new TextEncoder().encode('mp3 bytes') },
  })) as never)
  return { table, polly }
}

const speak = (said: string, identity: object = { cognitoIdentityId: 'guest-1' }) =>
  handler({ arguments: { text: said }, identity } as never, {} as never, () => {})

describe('speak', () => {
  test('reads the text with Miguel, standard voice, as MP3 in base64', async () => {
    const { polly } = fakeAws()

    expect(await speak(text)).toEqual({ audioBase64: Buffer.from('mp3 bytes').toString('base64') })

    expect(polly.mock.calls.map(([command]) => command.input)).toEqual([
      { Text: text, VoiceId: 'Miguel', Engine: 'standard', LanguageCode: 'es-US', OutputFormat: 'mp3' },
    ])
  })

  test.each(['', '   ', 'a'.repeat(301)])('rejects a text of no or too many characters without spending anything', async (said) => {
    const { table, polly } = fakeAws()

    await expect(speak(said)).rejects.toThrow()

    expect(table).not.toHaveBeenCalled()
    expect(polly).not.toHaveBeenCalled()
  })

  test('accepts 300 characters', async () => {
    const { polly } = fakeAws()

    await speak('a'.repeat(300))

    expect(polly).toHaveBeenCalledTimes(1)
  })

  test('rejects a caller that is not a guest without spending anything', async () => {
    const { table, polly } = fakeAws()

    await expect(speak(text, {})).rejects.toThrow()

    expect(table).not.toHaveBeenCalled()
    expect(polly).not.toHaveBeenCalled()
  })

  test('counts the characters of the text, not the requests', async () => {
    const { table } = fakeAws()

    await speak(text)

    const [command] = table.mock.calls[0] as unknown as [TransactWriteItemsCommand]
    const amounts = command.input.TransactItems!.map(({ Update }) => Update!.ExpressionAttributeValues![':amount'].N)
    expect(amounts).toEqual(['15', '15', '15'])
  })

  test('when the quota is reached it returns no audio and does not call Polly', async () => {
    const { polly } = fakeAws({ quota: false })

    expect(await speak(text)).toEqual({})

    expect(polly).not.toHaveBeenCalled()
  })

  test('logs how the call went, never the text', async () => {
    fakeAws()

    await speak(text)

    expect(log).toHaveBeenCalledTimes(1)
    expect(log.mock.calls.join(' ')).toContain('"operation":"speak"')
    expect(log.mock.calls.join(' ')).not.toContain('Tomi')
  })
})
