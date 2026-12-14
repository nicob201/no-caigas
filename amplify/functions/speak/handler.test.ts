import { DynamoDBClient, TransactionCanceledException, type TransactWriteItemsCommand } from '@aws-sdk/client-dynamodb'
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

// Only AWS is replaced: the quota table and Polly. The table's second call is the one that gives characters back.
function fakeAws({ quota = true, polly: pollyDoes = 'reads', giveBack = true } = {}) {
  let tableCalls = 0
  const table = vi.spyOn(DynamoDBClient.prototype, 'send').mockImplementation((async () => {
    tableCalls++
    if (!quota) {
      const CancellationReasons = [{ Code: 'ConditionalCheckFailed' }]
      throw new TransactionCanceledException({ message: 'cancelled', $metadata: {}, CancellationReasons })
    }
    if (tableCalls === 2 && !giveBack) throw new Error('table not available')
  }) as never)
  const polly = vi.spyOn(PollyClient.prototype, 'send').mockImplementation((async () => {
    if (pollyDoes === 'fails') throw new Error('ThrottlingException')
    if (pollyDoes === 'empty') return {}
    return { AudioStream: { transformToByteArray: async () => new TextEncoder().encode('mp3 bytes') } }
  }) as never)
  return { table, polly }
}

const amountsOf = (command: unknown, name: ':amount' | ':back') =>
  (command as TransactWriteItemsCommand).input.TransactItems!.map(({ Update }) => Update!.ExpressionAttributeValues![name].N)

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

  test('a read that works gives nothing back', async () => {
    const { table } = fakeAws()

    await speak(text)

    expect(table).toHaveBeenCalledTimes(1)
  })

  test.each([
    ['Polly throws', 'fails', 'ThrottlingException'],
    ['Polly sends no audio', 'empty', 'no audio from Polly'],
  ] as const)('when %s it gives the characters back and the call fails', async (_name, polly, message) => {
    const { table } = fakeAws({ polly })

    await expect(speak(text)).rejects.toThrow(message)

    expect(table).toHaveBeenCalledTimes(2)
    expect(amountsOf(table.mock.calls[1][0], ':back')).toEqual(['-15', '-15', '-15'])
  })

  test('it gives back to the counters it took from, also when the call goes past midnight', async () => {
    vi.useFakeTimers({ toFake: ['Date'] }).setSystemTime(new Date('2026-12-12T23:59:59Z'))
    const { table, polly } = fakeAws({ polly: 'fails' })
    polly.mockImplementation((async () => {
      vi.setSystemTime(new Date('2026-12-13T00:00:03Z'))
      throw new Error('ThrottlingException')
    }) as never)

    await expect(speak(text)).rejects.toThrow()

    vi.useRealTimers()
    const counters = (call: number) =>
      (table.mock.calls[call][0] as unknown as TransactWriteItemsCommand).input.TransactItems!.map(({ Update }) => Update!.Key!.pk.S)
    expect(counters(1)).toEqual(counters(0))
  })

  test('a failure while giving back is logged and does not hide the Polly error', async () => {
    fakeAws({ polly: 'fails', giveBack: false })

    await expect(speak(text)).rejects.toThrow('ThrottlingException')

    expect(log.mock.calls.join(' ')).toContain('polly failed, characters not returned')
  })

  test('a Polly failure has its own outcome in the log, without the text', async () => {
    fakeAws({ polly: 'fails' })

    await expect(speak(text)).rejects.toThrow()

    expect(log).toHaveBeenCalledTimes(1)
    expect(log.mock.calls.join(' ')).toContain('"outcome":"polly failed, characters returned"')
    expect(log.mock.calls.join(' ')).not.toContain('Tomi')
  })

  test('logs how the call went, never the text', async () => {
    fakeAws()

    await speak(text)

    expect(log).toHaveBeenCalledTimes(1)
    expect(log.mock.calls.join(' ')).toContain('"operation":"speak"')
    expect(log.mock.calls.join(' ')).not.toContain('Tomi')
  })
})
