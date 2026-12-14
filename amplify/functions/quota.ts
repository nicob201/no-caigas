import { DynamoDBClient, TransactionCanceledException, TransactWriteItemsCommand } from '@aws-sdk/client-dynamodb'

export type Operation = 'askBoth' | 'speak' | 'finishLevel'

// Section 8 of the design. askBoth counts questions, speak characters, finishLevel endings.
const limits: Record<Operation, { guest: number; day: number; total?: number }> = {
  askBoth: { guest: 30, day: 4_000, total: 30_000 },
  speak: { guest: 15_000, day: 1_000_000, total: 8_000_000 },
  finishLevel: { guest: 50, day: 10_000 },
}

const dynamo = new DynamoDBClient({ region: 'us-east-2' })
const twoDays = 2 * 24 * 60 * 60

// The counters an operation of this guest adds to: the guest's day, everyone's day and, if it has one, the total.
function counterKeys(operation: Operation, guestId: string, now: Date) {
  const today = `quota#${operation}#${now.toISOString().slice(0, 10)}`
  return { mine: `${today}#${guestId}`, everyone: `${today}#all`, ever: `quota#${operation}#total` }
}

export async function takeQuota(operation: Operation, guestId: string, now: Date, amount = 1) {
  const { guest, day, total } = limits[operation]
  const keys = counterKeys(operation, guestId, now)
  const expiresAt = Math.floor(now.getTime() / 1000) + twoDays

  const add = (pk: string, limit: number, expiry?: number) => ({
    Update: {
      TableName: process.env.COUNTERS_TABLE,
      Key: { pk: { S: pk } },
      UpdateExpression: expiry ? 'ADD #n :amount SET expiresAt = :expiresAt' : 'ADD #n :amount',
      ConditionExpression: 'attribute_not_exists(#n) OR #n <= :max',
      ExpressionAttributeNames: { '#n': 'n' },
      ExpressionAttributeValues: {
        ':amount': { N: String(amount) },
        ':max': { N: String(limit - amount) },
        ...(expiry && { ':expiresAt': { N: String(expiry) } }),
      },
    },
  })

  const TransactItems = [add(keys.mine, guest, expiresAt), add(keys.everyone, day, expiresAt)]
  if (total) TransactItems.push(add(keys.ever, total))

  try {
    // ponytail: a write conflict on the shared counters fails the request and the
    // browser falls back; retry here if CloudWatch shows it happening.
    await dynamo.send(new TransactWriteItemsCommand({ TransactItems }))
    return true
  } catch (error) {
    const reached =
      error instanceof TransactionCanceledException &&
      error.CancellationReasons?.some(({ Code }) => Code === 'ConditionalCheckFailed')
    if (reached) return false
    throw error
  }
}

// Gives back what takeQuota took, when the work it paid for did not happen. Pass the same `now`, so the
// day is the same one. A counter never goes below zero: if one would, nothing is given back and it throws.
export async function returnQuota(operation: Operation, guestId: string, now: Date, amount = 1) {
  const { mine, everyone, ever } = counterKeys(operation, guestId, now)
  const subtract = (pk: string) => ({
    Update: {
      TableName: process.env.COUNTERS_TABLE,
      Key: { pk: { S: pk } },
      UpdateExpression: 'ADD #n :back',
      ConditionExpression: '#n >= :amount',
      ExpressionAttributeNames: { '#n': 'n' },
      ExpressionAttributeValues: { ':back': { N: String(-amount) }, ':amount': { N: String(amount) } },
    },
  })

  const TransactItems = [subtract(mine), subtract(everyone)]
  if (limits[operation].total) TransactItems.push(subtract(ever))
  await dynamo.send(new TransactWriteItemsCommand({ TransactItems }))
}
