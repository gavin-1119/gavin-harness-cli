import { createHash, randomBytes } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  existsSync, mkdirSync, readFileSync, renameSync, writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

export interface CheckpointRecord {
  readonly id: string
  readonly commit: string
  readonly createdAt: string
  readonly cwd: string
  readonly reason: string
  readonly sessionId?: string
}

interface CheckpointIndex {
  readonly version: 1
  readonly entries: readonly CheckpointRecord[]
}

export interface RestoreResult {
  readonly restored: CheckpointRecord
  readonly safetyCheckpoint: CheckpointRecord
}

const SHADOW_EXCLUDES = [
  '.git/',
  'node_modules/',
  '.venv/',
  'venv/',
  'dist/',
  'build/',
  'coverage/',
  '.env',
  '.env.*',
  '!.env.example',
  '*.pem',
  '*.key',
  '*.p12',
  '.npmrc',
  '.pypirc',
]

function compactTimestamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

function checkpointRoot(cwd: string, dshHome?: string): string {
  const canonical = resolve(cwd)
  const workspaceHash = createHash('sha256').update(canonical).digest('hex').slice(0, 16)
  const home = dshHome ?? process.env.DSH_HOME ?? join(homedir(), '.dsh')
  return join(home, 'profiles', 'gavin-harness', 'checkpoints', workspaceHash)
}

export class CheckpointManager {
  readonly cwd: string
  readonly root: string
  private readonly gitDirectory: string
  private readonly indexPath: string

  constructor(cwd: string, private readonly maxEntries = 30, dshHome?: string) {
    this.cwd = resolve(cwd)
    this.root = checkpointRoot(this.cwd, dshHome)
    this.gitDirectory = join(this.root, 'objects.git')
    this.indexPath = join(this.root, 'index.json')
  }

  create(reason: string, sessionId?: string): CheckpointRecord {
    this.ensureStore()
    this.git(['add', '-A', '--', '.'])
    const tree = this.git(['write-tree'])
    const current = this.readIndex().entries
    const parent = current.at(-1)?.commit
    const commitArgs = ['commit-tree', tree]
    if (parent !== undefined) commitArgs.push('-p', parent)
    commitArgs.push('-m', reason.slice(0, 200))
    const commit = this.git(commitArgs, {
      GIT_AUTHOR_NAME: 'Gavin Harness',
      GIT_AUTHOR_EMAIL: 'checkpoint@localhost',
      GIT_COMMITTER_NAME: 'Gavin Harness',
      GIT_COMMITTER_EMAIL: 'checkpoint@localhost',
    })
    const record: CheckpointRecord = {
      id: `${compactTimestamp(new Date())}-${randomBytes(3).toString('hex')}`,
      commit,
      createdAt: new Date().toISOString(),
      cwd: this.cwd,
      reason: reason.slice(0, 200),
      ...(sessionId === undefined ? {} : { sessionId }),
    }
    this.git(['update-ref', `refs/gavin-harness/checkpoints/${record.id}`, commit])
    const entries = [...current, record]
    const dropped = entries.slice(0, Math.max(0, entries.length - this.maxEntries))
    for (const item of dropped) this.git(['update-ref', '-d', `refs/gavin-harness/checkpoints/${item.id}`])
    this.writeIndex({ version: 1, entries: entries.slice(-this.maxEntries) })
    return record
  }

  list(): readonly CheckpointRecord[] {
    return [...this.readIndex().entries].reverse()
  }

  get(id: string): CheckpointRecord | undefined {
    const exact = this.readIndex().entries.find(entry => entry.id === id)
    if (exact !== undefined) return exact
    const matches = this.readIndex().entries.filter(entry => entry.id.startsWith(id))
    return matches.length === 1 ? matches[0] : undefined
  }

  hasChanges(id: string): boolean {
    const record = this.get(id)
    if (record === undefined) throw new Error(`Unknown checkpoint: ${id}`)
    const result = spawnSync('git', [
      `--git-dir=${this.gitDirectory}`,
      `--work-tree=${this.cwd}`,
      'diff', '--quiet', record.commit, '--', '.',
    ], { cwd: this.cwd, encoding: 'utf8' })
    if (result.error !== undefined) throw result.error
    if (result.status === 0) return false
    if (result.status === 1) return true
    throw new Error((result.stderr || `git diff exited with ${String(result.status)}`).trim())
  }

  restore(id: string, sessionId?: string): RestoreResult {
    const restored = this.get(id)
    if (restored === undefined) throw new Error(`Unknown or ambiguous checkpoint: ${id}`)
    const safetyCheckpoint = this.create(`Safety snapshot before restoring ${restored.id}`, sessionId)
    this.git(['read-tree', '--reset', '-u', restored.commit])
    return { restored, safetyCheckpoint }
  }

  private ensureStore(): void {
    mkdirSync(this.root, { recursive: true, mode: 0o700 })
    if (!existsSync(this.gitDirectory)) {
      execFileSync('git', ['init', '--bare', this.gitDirectory], {
        cwd: this.cwd,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      const info = join(this.gitDirectory, 'info')
      mkdirSync(info, { recursive: true, mode: 0o700 })
      writeFileSync(join(info, 'exclude'), `${SHADOW_EXCLUDES.join('\n')}\n`, { mode: 0o600 })
    }
    // A shadow checkpoint must restore the bytes it captured. In particular,
    // do not inherit Windows' common global core.autocrlf=true setting.
    this.git(['config', 'core.autocrlf', 'false'])
  }

  private git(args: readonly string[], extraEnv: NodeJS.ProcessEnv = {}): string {
    return execFileSync('git', [
      `--git-dir=${this.gitDirectory}`,
      `--work-tree=${this.cwd}`,
      ...args,
    ], {
      cwd: this.cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 16 * 1024 * 1024,
      env: { ...process.env, ...extraEnv },
    }).trim()
  }

  private readIndex(): CheckpointIndex {
    try {
      const parsed = JSON.parse(readFileSync(this.indexPath, 'utf8')) as CheckpointIndex
      return parsed.version === 1 && Array.isArray(parsed.entries) ? parsed : { version: 1, entries: [] }
    } catch (error: unknown) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { version: 1, entries: [] }
      throw error
    }
  }

  private writeIndex(index: CheckpointIndex): void {
    const temporary = `${this.indexPath}.${process.pid}.tmp`
    writeFileSync(temporary, `${JSON.stringify(index, null, 2)}\n`, { mode: 0o600 })
    renameSync(temporary, this.indexPath)
  }
}

export function formatCheckpointList(entries: readonly CheckpointRecord[]): string {
  if (entries.length === 0) return 'No checkpoints for this workspace.'
  return entries.map(entry => `${entry.id}  ${entry.createdAt}  ${entry.reason}`).join('\n')
}
