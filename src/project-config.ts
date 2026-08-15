import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

export interface ValidationCheckConfig {
  readonly name: string
  readonly command: string
  readonly timeoutMs?: number
}

export interface HarnessProjectConfig {
  readonly version: 1
  readonly checkpoints: {
    readonly enabled: boolean
    readonly maxEntries: number
  }
  readonly repoMap: {
    readonly autoInject: boolean
    readonly maxChars: number
  }
  readonly validation: {
    readonly afterTurn: boolean
    readonly autoRepair: boolean
    readonly checks: readonly ValidationCheckConfig[]
  }
}

export const DEFAULT_PROJECT_CONFIG: HarnessProjectConfig = {
  version: 1,
  checkpoints: {
    enabled: true,
    maxEntries: 30,
  },
  repoMap: {
    autoInject: false,
    maxChars: 6000,
  },
  validation: {
    afterTurn: false,
    autoRepair: false,
    checks: [],
  },
}

export function projectStateDirectory(cwd: string): string {
  return join(cwd, '.gavin-harness')
}

export function projectConfigPath(cwd: string): string {
  return join(projectStateDirectory(cwd), 'config.json')
}

function finiteInteger(value: unknown, fallback: number, minimum: number, maximum: number): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= minimum && value <= maximum
    ? value
    : fallback
}

function validationChecks(value: unknown): readonly ValidationCheckConfig[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item): ValidationCheckConfig[] => {
    if (item === null || typeof item !== 'object') return []
    const record = item as Record<string, unknown>
    if (typeof record.name !== 'string' || !/^[a-z][a-z0-9_-]{0,31}$/.test(record.name)) return []
    if (typeof record.command !== 'string' || record.command.trim() === '') return []
    const timeoutMs = finiteInteger(record.timeoutMs, 120_000, 1_000, 900_000)
    return [{ name: record.name, command: record.command, timeoutMs }]
  })
}

export function normalizeProjectConfig(value: unknown): HarnessProjectConfig {
  const root = value !== null && typeof value === 'object' ? value as Record<string, unknown> : {}
  const checkpoints = root.checkpoints !== null && typeof root.checkpoints === 'object'
    ? root.checkpoints as Record<string, unknown>
    : {}
  const repoMap = root.repoMap !== null && typeof root.repoMap === 'object'
    ? root.repoMap as Record<string, unknown>
    : {}
  const validation = root.validation !== null && typeof root.validation === 'object'
    ? root.validation as Record<string, unknown>
    : {}
  return {
    version: 1,
    checkpoints: {
      enabled: typeof checkpoints.enabled === 'boolean' ? checkpoints.enabled : DEFAULT_PROJECT_CONFIG.checkpoints.enabled,
      maxEntries: finiteInteger(checkpoints.maxEntries, DEFAULT_PROJECT_CONFIG.checkpoints.maxEntries, 1, 200),
    },
    repoMap: {
      autoInject: typeof repoMap.autoInject === 'boolean' ? repoMap.autoInject : DEFAULT_PROJECT_CONFIG.repoMap.autoInject,
      maxChars: finiteInteger(repoMap.maxChars, DEFAULT_PROJECT_CONFIG.repoMap.maxChars, 1_000, 30_000),
    },
    validation: {
      afterTurn: typeof validation.afterTurn === 'boolean' ? validation.afterTurn : DEFAULT_PROJECT_CONFIG.validation.afterTurn,
      autoRepair: typeof validation.autoRepair === 'boolean' ? validation.autoRepair : DEFAULT_PROJECT_CONFIG.validation.autoRepair,
      checks: validationChecks(validation.checks),
    },
  }
}

export async function loadProjectConfig(cwd: string): Promise<HarnessProjectConfig> {
  try {
    return normalizeProjectConfig(JSON.parse(await readFile(projectConfigPath(cwd), 'utf8')))
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return DEFAULT_PROJECT_CONFIG
    if (error instanceof SyntaxError) throw new Error(`Invalid JSON in ${projectConfigPath(cwd)}: ${error.message}`)
    throw error
  }
}

export async function writeProjectConfig(cwd: string, config: HarnessProjectConfig): Promise<void> {
  const path = projectConfigPath(cwd)
  await mkdir(dirname(path), { recursive: true })
  const temporary = `${path}.${process.pid}.tmp`
  await writeFile(temporary, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 })
  await rename(temporary, path)
}

export async function updateProjectConfig(
  cwd: string,
  update: (current: HarnessProjectConfig) => HarnessProjectConfig,
): Promise<HarnessProjectConfig> {
  const next = normalizeProjectConfig(update(await loadProjectConfig(cwd)))
  await writeProjectConfig(cwd, next)
  return next
}
