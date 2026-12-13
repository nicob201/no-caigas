import { DynamoDBClient, TransactionCanceledException, UpdateItemCommand } from '@aws-sdk/client-dynamodb'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { handler } from './handler'

afterEach(() => {
  vi.restoreAllMocks()
})

type Attributes = Record<string, { N: string }>

// Only the table is replaced. An UpdateItemCommand is the statistic; anything else is the quota transaction.
function fakeTable({ quota = true, attributes = { plays: { N: '12' }, fellForIt: { N: '4' } } as Attributes } = {}) {
  return vi.spyOn(DynamoDBClient.prototype, 'send').mockImplementation((async (command: object) => {
    if (command instanceof UpdateItemCommand) return { Attributes: attributes }
    if (!quota) {
      const CancellationReasons = [{ Code: 'ConditionalCheckFailed' }]
      throw new TransactionCanceledException({ message: 'cancelled', $metadata: {}, CancellationReasons })
    }
  }) as never)
}

const finish = (args: { levelId?: string; ending?: string } = {}, identity: object = { cognitoIdentityId: 'guest-1' }) =>
  handler({ arguments: { levelId: 'level1', ending: 'win', ...args }, identity } as never, {} as never, () => {})

// What was written to the statistic, leaving out the quota transaction.
const statistics = (table: ReturnType<typeof fakeTable>) =>
  table.mock.calls.flatMap(([command]) => (command instanceof UpdateItemCommand ? [command.input] : []))

describe('finishLevel', () => {
  test('a win adds one play and nobody who fell', async () => {
    const table = fakeTable()

    await finish({ ending: 'win' })

    expect(statistics(table)).toMatchObject([
      {
        Key: { pk: { S: 'stats#level1' } },
        UpdateExpression: 'ADD plays :plays, fellForIt :fell',
        ExpressionAttributeValues: { ':plays': { N: '1' }, ':fell': { N: '0' } },
        ReturnValues: 'ALL_NEW',
      },
    ])
  })

  test.each([
    ['stranded', '0'],
    ['moneyLost', '1'],
    ['worst', '1'],
  ])('%s adds one play and %s who fell', async (ending, fell) => {
    const table = fakeTable()

    await finish({ ending })

    expect(statistics(table)).toMatchObject([
      { ExpressionAttributeValues: { ':plays': { N: '1' }, ':fell': { N: fell } } },
    ])
  })

  test('counts each level apart', async () => {
    const table = fakeTable()

    await finish({ levelId: 'level2' })

    expect(statistics(table)).toMatchObject([{ Key: { pk: { S: 'stats#level2' } } }])
  })

  test('returns the counters of the level', async () => {
    fakeTable()

    expect(await finish()).toEqual({ plays: 12, fellForIt: 4 })
  })

  test('the first play of a level returns fellForIt 0 and not a missing value', async () => {
    fakeTable({ attributes: { plays: { N: '1' } } })

    expect(await finish()).toEqual({ plays: 1, fellForIt: 0 })
  })

  test.each([{ levelId: 'level9' }, { ending: 'draw' }])(
    'rejects an unknown level or ending without touching the table',
    async (args) => {
      const table = fakeTable()

      await expect(finish(args)).rejects.toThrow()

      expect(table).not.toHaveBeenCalled()
    },
  )

  test('rejects a caller that is not a guest without touching the table', async () => {
    const table = fakeTable()

    await expect(finish({}, {})).rejects.toThrow()

    expect(table).not.toHaveBeenCalled()
  })

  test('when the quota is reached it does not count', async () => {
    const table = fakeTable({ quota: false })

    expect(await finish()).toEqual({ plays: 0, fellForIt: 0 })

    expect(statistics(table)).toEqual([])
  })
})
