import { defineBackend } from '@aws-amplify/backend'
import { Names, Stack } from 'aws-cdk-lib'
import { CfnGuardrail } from 'aws-cdk-lib/aws-bedrock'
import { PolicyStatement } from 'aws-cdk-lib/aws-iam'
import { auth } from './auth/resource'
import { probe } from './functions/probe/resource'

const backend = defineBackend({ auth, probe })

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

backend.probe.addEnvironment('GUARDRAIL_ID', guardrail.attrGuardrailId)

const allow = (actions: string[], resource: string) =>
  backend.probe.resources.lambda.addToRolePolicy(new PolicyStatement({ actions, resources: [resource] }))

const { region, account, partition } = Stack.of(ai)
allow(['bedrock-mantle:CreateInference'], `arn:${partition}:bedrock-mantle:${region}:${account}:project/*`)
// The Lambda signs a short-term token; neither of these has a resource to name.
allow(['bedrock-mantle:CallWithBearerToken'], '*')
allow(['polly:SynthesizeSpeech'], '*')
allow(['bedrock:ApplyGuardrail'], guardrail.attrGuardrailArn)
