import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { detectValidationChecks, runValidation } from '../src/validation.js'

describe('validation runner', () => {
  it('detects package scripts and reports pass/fail results', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'gavin-validation-'))
    await writeFile(join(cwd, 'package.json'), JSON.stringify({ scripts: { lint: 'exit 0', test: 'exit 1' } }))
    const checks = await detectValidationChecks(cwd)
    expect(checks.map(check => check.name)).toEqual(['lint', 'test'])
    const command = `${JSON.stringify(process.execPath)} -e "process.exit(0)"`
    const results = await runValidation(cwd, [{ name: 'smoke', command, timeoutMs: 5_000 }])
    expect(results).toMatchObject([{ name: 'smoke', ok: true, exitCode: 0 }])
  })
})
