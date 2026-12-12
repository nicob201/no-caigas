import { DynamoDBClient, TransactionCanceledException, type TransactWriteItemsCommand } from '@aws-sdk/client-dynamodb'
import { afterEach, expect, test, vi } from 'vitest'
import { takeQuota } from './quota'

const now = new Date('2026-12-12T15:00:00Z')
const mine = 'quota#askBoth#2026-12-12#guest-1'
const today = 'quota#askBoth#2026-12-12#all'
const ever = 'quota#askBoth#total'

afterEach(() => vi.restoreAllMocks())

// Applies a transaction the way DynamoDB does: every condition holds or nothing is written.
function fakeTable(counters: Record<string, number> = {}) {
  const sent: TransactWriteItemsCommand[] = []
  vi.spyOn(DynamoDBClient.prototype, 'send').mockImplementation((async (command: TransactWriteItemsCommand) => {
    sent.push(command)
    const updates = command.input.TransactItems!.map(({ Update }) => ({
      pk: Update!.Key!.pk.S!,
      amount: Number(Update!.ExpressionAttributeValues![':amount'].N),
      max: Number(Update!.ExpressionAttributeValues![':max'].N),
    }))
    const reasons = updates.map(({ pk, max }) => ({ Code: (counters[pk] ?? 0) > max ? 'ConditionalCheckFailed' : 'None' }))
    if (reasons.some(({ Code }) => Code !== 'None')) {
      throw new TransactionCanceledException({ message: 'cancelled', $metadata: {}, CancellationReasons: reasons })
    }
    for (const { pk, amount } of updates) counters[pk] = (counters[pk] ?? 0) + amount
  }) as never)
  return { counters, sent }
}

test('a request is counted for the guest, the day and the total, in one transaction', async () => {
  const { counters, sent } = fakeTable()

  expect(await takeQuota('askBoth', 'guest-1', now)).toBe(true)

  expect(counters).toEqual({ [mine]: 1, [today]: 1, [ever]: 1 })
  expect(sent).toHaveLength(1)
})

test('the last question under every limit is allowed', async () => {
  fakeTable({ [mine]: 29, [today]: 3999, [ever]: 29_999 })

  expect(await takeQuota('askBoth', 'guest-1', now)).toBe(true)
})

test.each([
  ['guest', mine, 30],
  ['daily', today, 4000],
  ['total', ever, 30_000],
])('a reached %s limit refuses and leaves every counter unchanged', async (_name, key, limit) => {
  const before = { [mine]: 1, [today]: 1, [ever]: 1, [key]: limit }
  const { counters } = fakeTable({ ...before })

  expect(await takeQuota('askBoth', 'guest-1', now)).toBe(false)

  expect(counters).toEqual(before)
})

test('an amount of 80 adds 80', async () => {
  const { counters } = fakeTable()

  await takeQuota('speak', 'guest-1', now, 80)

  expect(Object.values(counters)).toEqual([80, 80, 80])
})

test('finishLevel has no total counter', async () => {
  const { counters } = fakeTable()

  await takeQuota('finishLevel', 'guest-1', now)

  expect(Object.keys(counters)).toEqual(['quota#finishLevel#2026-12-12#guest-1', 'quota#finishLevel#2026-12-12#all'])
})

test('daily counters expire after two days and the total never does', async () => {
  const { sent } = fakeTable()

  await takeQuota('askBoth', 'guest-1', now)

  const inTwoDays = String(now.getTime() / 1000 + 2 * 24 * 60 * 60)
  const expiries = sent[0].input.TransactItems!.map(({ Update }) => Update!.ExpressionAttributeValues![':expiresAt']?.N)
  expect(expiries).toEqual([inTwoDays, inTwoDays, undefined])
})

test('a failure that is not a reached limit is not hidden', async () => {
  vi.spyOn(DynamoDBClient.prototype, 'send').mockImplementation((async () => {
    throw new Error('table not found')
  }) as never)

  await expect(takeQuota('askBoth', 'guest-1', now)).rejects.toThrow('table not found')
})
