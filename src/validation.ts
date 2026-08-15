import { spawn } from 'node:child_process'
import { access, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ValidationCheckConfig } from './project-config.js'

export interface ValidationResult {
  readonly name: string
  readonly command: string
  readonly ok: boolean
  readonly exitCode: number | null
  readonly durationMs: number
  readonly output: string
  readonly timedOut: boolean
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

async function packageChecks(cwd: string): Promise<readonly ValidationCheckConfig[]> {
  try {
    const manifest = JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8')) as { scripts?: Record<string, unknown> }
    const scripts = manifest.scripts ?? {}
    const runner = await exists(join(cwd, 'pnpm-lock.yaml'))
      ? 'pnpm'
      : await exists(join(cwd, 'yarn.lock')) ? 'yarn' : await exists(join(cwd, 'bun.lockb')) ? 'bun' : 'npm run'
    const commandFor = (name: string): string => runner === 'npm run' ? `npm run ${name}` : `${runner} ${name}`
    return ['lint', 'typecheck', 'test'].flatMap(name => (
      typeof scripts[name] === 'string'
        ? [{ name, command: commandFor(name), timeoutMs: name === 'test' ? 300_000 : 120_000 }]
        : []
    ))
  } catch {
    return []
  }
}

export async function detectValidationChecks(cwd: string): Promise<readonly ValidationCheckConfig[]> {
  const javascript = await packageChecks(cwd)
  if (javascript.length > 0) return javascript
  if (await exists(join(cwd, 'Cargo.toml'))) return [{ name: 'test', command: 'cargo test', timeoutMs: 300_000 }]
  if (await exists(join(cwd, 'go.mod'))) return [{ name: 'test', command: 'go test ./...', timeoutMs: 300_000 }]
  if (await exists(join(cwd, 'pyproject.toml')) || await exists(join(cwd, 'pytest.ini'))) {
    return [{ name: 'test', command: 'python -m pytest', timeoutMs: 300_000 }]
  }
  return []
}

export async function runValidationCheck(cwd: string, check: ValidationCheckConfig): Promise<ValidationResult> {
  const started = Date.now()
  return await new Promise(resolve => {
    const child = spawn(check.command, {
      cwd,
      shell: true,
      env: { ...process.env, GAVIN_HARNESS_VALIDATION: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let output = ''
    let timedOut = false
    const append = (chunk: Buffer | string): void => {
      output += String(chunk)
      if (output.length > 24_000) output = output.slice(-24_000)
    }
    child.stdout?.on('data', append)
    child.stderr?.on('data', append)
    const timeout = setTimeout(() => {
      timedOut = true
      child.kill('SIGTERM')
    }, check.timeoutMs ?? 120_000)
    child.once('error', error => {
      clearTimeout(timeout)
      resolve({
        name: check.name,
        command: check.command,
        ok: false,
        exitCode: null,
        durationMs: Date.now() - started,
        output: error.message,
        timedOut,
      })
    })
    child.once('close', code => {
      clearTimeout(timeout)
      resolve({
        name: check.name,
        command: check.command,
        ok: code === 0 && !timedOut,
        exitCode: code,
        durationMs: Date.now() - started,
        output: output.trim(),
        timedOut,
      })
    })
  })
}

export async function runValidation(
  cwd: string,
  configured: readonly ValidationCheckConfig[],
  requested: readonly string[] = [],
): Promise<readonly ValidationResult[]> {
  const available = configured.length > 0 ? configured : await detectValidationChecks(cwd)
  const selected = requested.length === 0 ? available : available.filter(check => requested.includes(check.name))
  if (requested.length > 0) {
    const missing = requested.filter(name => !available.some(check => check.name === name))
    if (missing.length > 0) throw new Error(`Unknown validation checks: ${missing.join(', ')}`)
  }
  const results: ValidationResult[] = []
  for (const check of selected) results.push(await runValidationCheck(cwd, check))
  return results
}

export function formatValidationResults(results: readonly ValidationResult[]): string {
  if (results.length === 0) return 'No validation checks are configured or detected.'
  return results.map(result => {
    const status = result.ok ? 'PASS' : result.timedOut ? 'TIMEOUT' : 'FAIL'
    const summary = `${status} ${result.name} (${(result.durationMs / 1000).toFixed(1)}s) — ${result.command}`
    if (result.ok || result.output === '') return summary
    return `${summary}\n${result.output.slice(-4_000)}`
  }).join('\n\n')
}
