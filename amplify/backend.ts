import { defineBackend } from '@aws-amplify/backend'
import { Names, Stack } from 'aws-cdk-lib'
import { CfnGuardrail } from 'aws-cdk-lib/aws-bedrock'
import { AttributeType, BillingMode, Table } from 'aws-cdk-lib/aws-dynamodb'
import { PolicyStatement } from 'aws-cdk-lib/aws-iam'
import { auth } from './auth/resource'
import { data } from './data/resource'
import { askBoth } from './functions/ask-both/resource'
import { finishLevel } from './functions/finish-level/resource'
import { speak } from './functions/speak/resource'

const backend = defineBackend({ auth, data, askBoth, finishLevel, speak })

// The game has no accounts, so nobody may create one through the public API.
backend.auth.resources.cfnResources.cfnUserPool.adminCreateUserConfig = {
  allowAdminCreateUserOnly: true,
}

const ai = backend.createStack('ai')
const blockedMessage = 'Ese mensaje no se puede enviar.'
const block = (type: string) => ({ type, action: 'BLOCK' })
const filter = (type: string, inputStrength: string, outputStrength = inputStrength) => ({
  type,
  inputStrength,
  outputStrength,
})

const guardrail = new CfnGuardrail(ai, 'Guardrail', {
  // Guardrail names are unique per account, and every branch shares the account.
  name: Names.uniqueResourceName(ai, { maxLength: 50 }),
  blockedInputMessaging: blockedMessage,
  blockedOutputsMessaging: blockedMessage,
  sensitiveInformationPolicyConfig: {
    piiEntitiesConfig: ['EMAIL', 'PHONE', 'CREDIT_DEBIT_CARD_NUMBER'].map(block),
    regexesConfig: [
      { name: 'national-id', pattern: String.raw`\b\d{1,2}\.?\d{3}\.?\d{3}\b`, action: 'BLOCK' },
      { name: 'bank-account', pattern: String.raw`\b\d{22}\b`, action: 'BLOCK' },
    ],
  },
  contentPolicyConfig: {
    // The classic tier supports Spanish without cross-Region inference.
    contentFiltersTierConfig: { tierName: 'CLASSIC' },
    filtersConfig: [
      filter('PROMPT_ATTACK', 'MEDIUM', 'NONE'),
      filter('HATE', 'HIGH'),
      filter('SEXUAL', 'HIGH'),
      filter('INSULTS', 'MEDIUM'),
      filter('VIOLENCE', 'MEDIUM'),
      // Covers fraud, so it would block the scammer character.
      filter('MISCONDUCT', 'NONE'),
    ],
  },
})

// Usage limits and the anonymous statistic. Not part of the GraphQL schema.
const counters = new Table(backend.createStack('counters'), 'Counters', {
  partitionKey: { name: 'pk', type: AttributeType.STRING },
  billingMode: BillingMode.PAY_PER_REQUEST,
  timeToLiveAttribute: 'expiresAt',
})

backend.askBoth.addEnvironment('GUARDRAIL_ID', guardrail.attrGuardrailId)
backend.askBoth.addEnvironment('COUNTERS_TABLE', counters.tableName)

const allow = (actions: string[], resource: string) =>
  backend.askBoth.resources.lambda.addToRolePolicy(new PolicyStatement({ actions, resources: [resource] }))

const { region, account, partition } = Stack.of(ai)
allow(['bedrock-mantle:CreateInference'], `arn:${partition}:bedrock-mantle:${region}:${account}:project/*`)
// The Lambda signs a short-term token, and that action has no resource to name.
allow(['bedrock-mantle:CallWithBearerToken'], '*')
allow(['bedrock:ApplyGuardrail'], guardrail.attrGuardrailArn)
allow(['dynamodb:UpdateItem'], counters.tableArn)

// The statistic only counts: the table and nothing of the model or the guardrail.
backend.finishLevel.addEnvironment('COUNTERS_TABLE', counters.tableName)
backend.finishLevel.resources.lambda.addToRolePolicy(
  new PolicyStatement({ actions: ['dynamodb:UpdateItem'], resources: [counters.tableArn] }),
)

// The voice: the table for the usage limits and Polly. SynthesizeSpeech has no resource to name.
backend.speak.addEnvironment('COUNTERS_TABLE', counters.tableName)
backend.speak.resources.lambda.addToRolePolicy(
  new PolicyStatement({ actions: ['dynamodb:UpdateItem'], resources: [counters.tableArn] }),
)
backend.speak.resources.lambda.addToRolePolicy(
  new PolicyStatement({ actions: ['polly:SynthesizeSpeech'], resources: ['*'] }),
)
