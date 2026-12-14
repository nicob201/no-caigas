import { DynamoDBClient, TransactionCanceledException, type TransactWriteItemsCommand } from '@aws-sdk/client-dynamodb'
import { afterEach, expect, test, vi } from 'vitest'
import { returnQuota, takeQuota } from './quota'

const now = new Date('2026-12-12T15:00:00Z')
const mine = 'quota#askBoth#2026-12-12#guest-1'
const today = 'quota#askBoth#2026-12-12#all'
const ever = 'quota#askBoth#total'

afterEach(() => vi.restoreAllMocks())

// Applies a transaction the way DynamoDB does: every condition holds or nothing is written.
// Taking adds under a maximum; giving back (`:back`) subtracts only from a counter that has that much.
function fakeTable(counters: Record<string, number> = {}) {
  const sent: TransactWriteItemsCommand[] = []
  vi.spyOn(DynamoDBClient.prototype, 'send').mockImplementation((async (command: TransactWriteItemsCommand) => {
    sent.push(command)
    const updates = command.input.TransactItems!.map(({ Update }) => {
      const values = Update!.ExpressionAttributeValues!
      const pk = Update!.Key!.pk.S!
      const holds = values[':back']
        ? pk in counters && counters[pk] >= Number(values[':amount'].N)
        : (counters[pk] ?? 0) <= Number(values[':max'].N)
      return { pk, amount: Number((values[':back'] ?? values[':amount']).N), holds }
    })
    const reasons = updates.map(({ holds }) => ({ Code: holds ? 'None' : 'ConditionalCheckFailed' }))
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

test('giving back what was taken leaves every counter as it was', async () => {
  const { counters } = fakeTable()
  await takeQuota('speak', 'guest-1', now, 80)

  await returnQuota('speak', 'guest-1', now, 80)

  expect(Object.values(counters)).toEqual([0, 0, 0])
})

test('giving back only subtracts what was taken, not what others took', async () => {
  const { counters } = fakeTable({ 'quota#speak#2026-12-12#guest-1': 100, 'quota#speak#2026-12-12#all': 5000, 'quota#speak#total': 9000 })

  await returnQuota('speak', 'guest-1', now, 80)

  expect(counters).toEqual({ 'quota#speak#2026-12-12#guest-1': 20, 'quota#speak#2026-12-12#all': 4920, 'quota#speak#total': 8920 })
})

test('giving back goes to the day it was taken, whatever day it is when it fails', async () => {
  const lateNight = new Date('2026-12-12T23:59:59Z')
  const { counters } = fakeTable()
  await takeQuota('speak', 'guest-1', lateNight, 80)
  vi.useFakeTimers({ toFake: ['Date'] }).setSystemTime(new Date('2026-12-13T00:00:02Z'))

  await returnQuota('speak', 'guest-1', lateNight, 80)

  vi.useRealTimers()
  expect(Object.keys(counters).every((pk) => !pk.includes('2026-12-13'))).toBe(true)
  expect(Object.values(counters)).toEqual([0, 0, 0])
})

test('a counter never goes below zero: nothing is given back and it throws', async () => {
  const before = { 'quota#speak#2026-12-12#guest-1': 80, 'quota#speak#2026-12-12#all': 10, 'quota#speak#total': 90 }
  const { counters } = fakeTable({ ...before })

  await expect(returnQuota('speak', 'guest-1', now, 80)).rejects.toThrow()

  expect(counters).toEqual(before)
})

test('giving back finishLevel touches no total counter', async () => {
  const { counters } = fakeTable()
  await takeQuota('finishLevel', 'guest-1', now)

  await returnQuota('finishLevel', 'guest-1', now)

  expect(counters).toEqual({ 'quota#finishLevel#2026-12-12#guest-1': 0, 'quota#finishLevel#2026-12-12#all': 0 })
})
