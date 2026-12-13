import { DynamoDBClient, UpdateItemCommand } from '@aws-sdk/client-dynamodb'
import { endingTexts, levels } from '../../../src/content'
import type { Schema } from '../../data/resource'
import { takeQuota } from '../quota'

const dynamo = new DynamoDBClient({ region: 'us-east-2' })

// The endings where the player sent the money to the scammer.
const fellFor = ['moneyLost', 'worst']

// Nothing the player did goes to the log, only the level and how the call went.
export const handler: Schema['finishLevel']['functionHandler'] = async (event) => {
  const start = Date.now()
  const { identity } = event
  const guestId = identity && 'cognitoIdentityId' in identity ? identity.cognitoIdentityId : undefined
  const { levelId, ending } = event.arguments
  if (!guestId) throw new Error('not a guest')
  if (!levels.some(({ id }) => id === levelId) || !Object.keys(endingTexts).includes(ending)) {
    throw new Error('unknown level or ending')
  }

  const log = (outcome: string) =>
    console.log(JSON.stringify({ operation: 'finishLevel', levelId, outcome, ms: Date.now() - start }))
  if (!(await takeQuota('finishLevel', guestId, new Date()))) {
    log('limit reached')
    return { plays: 0, fellForIt: 0 }
  }

  const { Attributes } = await dynamo.send(
    new UpdateItemCommand({
      TableName: process.env.COUNTERS_TABLE,
      Key: { pk: { S: `stats#${levelId}` } },
      // ADD also with 0, so the first play of a level, a win, still creates fellForIt.
      UpdateExpression: 'ADD plays :plays, fellForIt :fell',
      ExpressionAttributeValues: { ':plays': { N: '1' }, ':fell': { N: fellFor.includes(ending) ? '1' : '0' } },
      ReturnValues: 'ALL_NEW',
    }),
  )
  log('counted')
  return { plays: Number(Attributes?.plays?.N ?? 0), fellForIt: Number(Attributes?.fellForIt?.N ?? 0) }
}
