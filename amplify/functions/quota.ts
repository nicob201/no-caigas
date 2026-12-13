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

export async function takeQuota(operation: Operation, guestId: string, now: Date, amount = 1) {
  const { guest, day, total } = limits[operation]
  const today = `quota#${operation}#${now.toISOString().slice(0, 10)}`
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

  const TransactItems = [add(`${today}#${guestId}`, guest, expiresAt), add(`${today}#all`, day, expiresAt)]
  if (total) TransactItems.push(add(`quota#${operation}#total`, total))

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
