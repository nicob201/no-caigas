import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'

// Amplify Hosting builds have no Docker, and only a branch deployment bundles
// the Lambda functions Amplify adds, so a sandbox synth would not catch this.
test('the backend synthesizes for a branch deployment without Docker', () => {
  const outdir = mkdtempSync(join(tmpdir(), 'synth-'))
  const script = "import('./amplify/backend.ts').then(() => process.emit('message', 'amplifySynth'))"
  try {
    expect(() =>
      execFileSync('npx', ['--no-install', 'tsx', '-e', script], {
        env: {
          ...process.env,
          CDK_DOCKER: 'false',
          CDK_OUTDIR: outdir,
          CDK_CONTEXT_JSON: JSON.stringify({
            'amplify-backend-namespace': 'test',
            'amplify-backend-name': 'develop',
            'amplify-backend-type': 'branch',
          }),
        },
        stdio: 'pipe',
      }),
    ).not.toThrow()
  } finally {
    rmSync(outdir, { recursive: true, force: true })
  }
}, 60_000)
