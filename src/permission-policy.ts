import { randomBytes } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { projectStateDirectory } from './project-config.js'

export type PolicyAction = 'allow' | 'ask' | 'deny'

export interface PermissionRule {
  readonly id: string
  readonly tool: string
  readonly action: PolicyAction
  readonly reason?: string
  readonly description?: string
}

export interface PermissionPolicyFile {
  readonly version: 1
  readonly default: PolicyAction
  readonly rules: readonly PermissionRule[]
}

export interface PolicyDecision {
  readonly action: PolicyAction
  readonly rule?: PermissionRule
}

const DEFAULT_POLICY: PermissionPolicyFile = { version: 1, default: 'ask', rules: [] }
const ACTIONS = new Set<PolicyAction>(['allow', 'ask', 'deny'])

function policyAction(value: unknown, fallback: PolicyAction): PolicyAction {
  return typeof value === 'string' && ACTIONS.has(value as PolicyAction) ? value as PolicyAction : fallback
}

function normalizePolicy(value: unknown): PermissionPolicyFile {
  if (value === null || typeof value !== 'object') return DEFAULT_POLICY
  const record = value as Record<string, unknown>
  const rules = Array.isArray(record.rules) ? record.rules.flatMap((item): PermissionRule[] => {
    if (item === null || typeof item !== 'object') return []
    const rule = item as Record<string, unknown>
    if (typeof rule.id !== 'string' || !/^[a-zA-Z0-9_-]{1,48}$/.test(rule.id)) return []
    if (typeof rule.tool !== 'string' || rule.tool.trim() === '') return []
    const action = policyAction(rule.action, 'ask')
    return [{
      id: rule.id,
      tool: rule.tool,
      action,
      ...(typeof rule.reason === 'string' && rule.reason !== '' ? { reason: rule.reason } : {}),
      ...(typeof rule.description === 'string' && rule.description !== '' ? { description: rule.description } : {}),
    }]
  }) : []
  return { version: 1, default: policyAction(record.default, 'ask'), rules }
}

function globRegex(pattern: string): RegExp {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')
  return new RegExp(`^${escaped}$`, 'i')
}

function matches(pattern: string, value: string): boolean {
  try {
    return globRegex(pattern).test(value)
  } catch {
    return false
  }
}

async function readPolicy(path: string): Promise<PermissionPolicyFile | undefined> {
  try {
    return normalizePolicy(JSON.parse(await readFile(path, 'utf8')))
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
    if (error instanceof SyntaxError) throw new Error(`Invalid permission policy JSON in ${path}: ${error.message}`)
    throw error
  }
}

async function writePolicy(path: string, policy: PermissionPolicyFile): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  const temporary = `${path}.${process.pid}.tmp`
  await writeFile(temporary, `${JSON.stringify(policy, null, 2)}\n`, { mode: 0o600 })
  await rename(temporary, path)
}

export class PermissionPolicyStore {
  readonly projectPath: string
  readonly globalPath: string

  constructor(cwd: string, dshHome = process.env.DSH_HOME ?? join(homedir(), '.dsh')) {
    this.projectPath = join(projectStateDirectory(cwd), 'permissions.json')
    this.globalPath = join(dshHome, 'profiles', 'gavin-harness', 'permissions.json')
  }

  async effective(): Promise<PermissionPolicyFile> {
    const [global, project] = await Promise.all([readPolicy(this.globalPath), readPolicy(this.projectPath)])
    return {
      version: 1,
      default: project?.default ?? global?.default ?? 'ask',
      rules: [...global?.rules ?? [], ...project?.rules ?? []],
    }
  }

  async decide(toolName: string, reason = ''): Promise<PolicyDecision> {
    const policy = await this.effective()
    let decision: PolicyDecision = { action: policy.default }
    for (const rule of policy.rules) {
      if (!matches(rule.tool, toolName)) continue
      if (rule.reason !== undefined && !matches(rule.reason, reason)) continue
      decision = { action: rule.action, rule }
    }
    return decision
  }

  async setDefault(action: PolicyAction): Promise<PermissionPolicyFile> {
    const project = await readPolicy(this.projectPath) ?? DEFAULT_POLICY
    const next: PermissionPolicyFile = { ...project, default: action }
    await writePolicy(this.projectPath, next)
    return next
  }

  async add(action: PolicyAction, tool: string, reason?: string): Promise<PermissionRule> {
    if (!ACTIONS.has(action)) throw new Error(`Invalid policy action: ${action}`)
    if (tool.trim() === '') throw new Error('Tool glob must not be empty.')
    const project = await readPolicy(this.projectPath) ?? {
      ...DEFAULT_POLICY,
      default: (await readPolicy(this.globalPath))?.default ?? DEFAULT_POLICY.default,
    }
    const rule: PermissionRule = {
      id: `rule-${randomBytes(3).toString('hex')}`,
      tool,
      action,
      ...(reason === undefined || reason === '' ? {} : { reason }),
    }
    await writePolicy(this.projectPath, { ...project, rules: [...project.rules, rule] })
    return rule
  }

  async remove(id: string): Promise<boolean> {
    const project = await readPolicy(this.projectPath) ?? DEFAULT_POLICY
    const rules = project.rules.filter(rule => rule.id !== id)
    if (rules.length === project.rules.length) return false
    await writePolicy(this.projectPath, { ...project, rules })
    return true
  }
}

export function formatPermissionPolicy(policy: PermissionPolicyFile, projectPath: string, globalPath: string): string {
  const lines = [
    'Granular permission policy',
    `  project: ${projectPath}`,
    `  global: ${globalPath}`,
    `  default: ${policy.default}`,
    '  rules (last match wins):',
  ]
  if (policy.rules.length === 0) lines.push('    (none)')
  else for (const rule of policy.rules) {
    lines.push(`    ${rule.id}  ${rule.action}  tool=${rule.tool}${rule.reason === undefined ? '' : `  reason=${rule.reason}`}`)
  }
  lines.push('  note: Harness approval requests expose tool name and reason, not raw tool arguments')
  return lines.join('\n')
}
