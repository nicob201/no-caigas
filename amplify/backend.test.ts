import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'

// Amplify Hosting builds have no Docker, and only a branch deployment bundles
// the Lambda functions Amplify adds, so a sandbox synth would not catch this.
function synth(branch: string): { Type: string; Properties: { Name?: string } }[] {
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
