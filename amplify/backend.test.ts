import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'

// Amplify Hosting builds have no Docker, and only a branch deployment bundles
// the Lambda functions Amplify adds, so a sandbox synth would not catch this.
function synth(branch: string): { Type: string; Properties: Record<string, unknown> }[] {
  const outdir = mkdtempSync(join(tmpdir(), 'synth-'))
  const script = "import('./amplify/backend.ts').then(() => process.emit('message', 'amplifySynth'))"
  try {
    execFileSync('npx', ['--no-install', 'tsx', '-e', script], {
      env: {
        ...process.env,
        CDK_DOCKER: 'false',
        CDK_OUTDIR: outdir,
        CDK_CONTEXT_JSON: JSON.stringify({
          'amplify-backend-namespace': 'test',
          'amplify-backend-name': branch,
          'amplify-backend-type': 'branch',
        }),
      },
      stdio: 'pipe',
    })
    return readdirSync(outdir)
      .filter((file) => file.endsWith('.template.json'))
      .flatMap((file) => Object.values(JSON.parse(readFileSync(join(outdir, file), 'utf8')).Resources ?? {})) as ReturnType<typeof synth>
  } finally {
    rmSync(outdir, { recursive: true, force: true })
  }
}

test('the backend synthesizes for a branch deployment without Docker', () => {
  expect(synth('develop')).not.toHaveLength(0)
}, 60_000)

// Both branches deploy to the same account, where guardrail names are unique.
test('each branch gets its own guardrail name', () => {
  const guardrailName = (branch: string) =>
    synth(branch).find((resource) => resource.Type === 'AWS::Bedrock::Guardrail')?.Properties.Name

  const develop = guardrailName('develop')

  expect(develop).toBeDefined()
  expect(guardrailName('main')).not.toBe(develop)
}, 120_000)

test('guests reach askBoth, which has its guardrail, its counters and its permissions', () => {
  const resources = synth('develop')
  const ofType = (type: string) => resources.filter((resource) => resource.Type === type).map(({ Properties }) => Properties)

  expect(ofType('AWS::AppSync::GraphQLApi')).toMatchObject([{ AuthenticationType: 'AWS_IAM' }])
  expect(ofType('AWS::DynamoDB::Table')).toMatchObject([
    {
      KeySchema: [{ AttributeName: 'pk', KeyType: 'HASH' }],
      BillingMode: 'PAY_PER_REQUEST',
      TimeToLiveSpecification: { AttributeName: 'expiresAt', Enabled: true },
    },
  ])
  expect(ofType('AWS::Lambda::Function')).toContainEqual(
    expect.objectContaining({
      Runtime: 'nodejs22.x',
      Timeout: 20,
      Environment: {
        Variables: expect.objectContaining({ GUARDRAIL_ID: expect.anything(), COUNTERS_TABLE: expect.anything() }),
      },
    }),
  )
  const statements = ofType('AWS::IAM::Policy').flatMap(
    (policy) => (policy.PolicyDocument as { Statement: { Action: string | string[] }[] }).Statement,
  )
  expect(statements.flatMap(({ Action }) => Action)).toEqual(
    expect.arrayContaining(['dynamodb:UpdateItem', 'bedrock:ApplyGuardrail', 'bedrock-mantle:CreateInference']),
  )
}, 60_000)

// The statistic only counts: it gets the counters and nothing of the model or the guardrail.
test('finishLevel only reaches the counters', () => {
  const lambdas = synth('develop')
    .filter((resource) => resource.Type === 'AWS::Lambda::Function')
    .map(({ Properties }) => Properties)
  const withVariable = (name: string) =>
    expect.objectContaining({ Timeout: 10, Environment: { Variables: expect.objectContaining({ [name]: expect.anything() }) } })

  expect(lambdas).toContainEqual(withVariable('COUNTERS_TABLE'))
  expect(lambdas).not.toContainEqual(withVariable('GUARDRAIL_ID'))
}, 60_000)
