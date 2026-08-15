import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { access, readFile, readdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { satisfies } from 'semver'

export const PROFILE_NAME = 'gavin-harness'
export const BUNDLE_NAME = 'gavin-harness-cli'
export const EXECUTABLE_NAME = 'gavin-harness'
export const DSH_VERSION_RANGE = '>=0.1.0-rc.6 <0.2.0'
export const MCP_CLIENT_PACKAGE = '@deepseek-ai/dsh-mcp-client'
export const MCP_CLIENT_VERSION = '0.1.0-rc.6'

const REQUIRED_BUNDLE_FILES = [
  'cordis.patch.yml',
  'lib/index.js',
  'lib/startup.js',
  'lib/checkpoints.js',
  'lib/machine-mode.js',
  'lib/mcp-manager.js',
  'lib/permission-policy.js',
  'lib/project-config.js',
  'lib/project-init.js',
  'lib/recipes.js',
  'lib/repo-map.js',
  'lib/validation.js',
] as const

export interface CommandResult {
  readonly code: number
  readonly stdout: string
  readonly stderr: string
}

export interface LauncherOptions {
  readonly dshHome?: string
  readonly packageRoot?: string
  readonly runDsh?: (args: readonly string[], inherited: boolean) => Promise<CommandResult>
  readonly write?: (text: string) => void
}

export function isCompatibleDshVersion(output: string): boolean {
  const version = /\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?/.exec(output)?.[0]
  return version !== undefined && satisfies(version, DSH_VERSION_RANGE, { includePrerelease: true })
}

function defaultDshHome(): string {
  return process.env.DSH_HOME ?? join(homedir(), '.dsh')
}

function defaultPackageRoot(): string {
  return dirname(dirname(fileURLToPath(import.meta.url)))
}

interface ProfileState {
  readonly bundleRegistered: boolean
  readonly bundleNeedsRefresh: boolean
  readonly ready: boolean
}

async function packageVersion(root: string): Promise<string | undefined> {
  try {
    const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')) as { version?: unknown }
    return typeof manifest.version === 'string' ? manifest.version : undefined
  } catch {
    return undefined
  }
}

async function listBundleFiles(root: string, relative = ''): Promise<string[]> {
  const directory = join(root, relative)
  const entries = await readdir(directory, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const path = join(relative, entry.name)
    if (entry.isDirectory()) files.push(...await listBundleFiles(root, path))
    if (entry.isFile()) files.push(path)
  }
  return files
}

async function bundleDigest(root: string): Promise<string | undefined> {
  try {
    const files = ['cordis.patch.yml', ...(await listBundleFiles(join(root, 'lib'))).map(file => join('lib', file))]
      .sort((left, right) => left.localeCompare(right))
    const hash = createHash('sha256')
    for (const file of files) {
      hash.update(file)
      hash.update('\0')
      hash.update(await readFile(join(root, file)))
      hash.update('\0')
    }
    return hash.digest('hex')
  } catch {
    return undefined
  }
}

async function profileState(dshHome: string, packageRoot: string): Promise<ProfileState> {
  try {
    const manifest = JSON.parse(await readFile(
      join(dshHome, 'profiles', PROFILE_NAME, 'package.json'),
      'utf8',
    )) as { dependencies?: Record<string, unknown>; dsh?: { profile?: { bundles?: unknown } } }
    const bundles = manifest.dsh?.profile?.bundles
    const bundleRegistered = Array.isArray(bundles) && bundles.includes(BUNDLE_NAME)
    const installedRoot = join(dshHome, 'profiles', PROFILE_NAME, 'node_modules', BUNDLE_NAME)
    const [expectedVersion, installedVersion, expectedDigest, installedDigest, fileChecks] = await Promise.all([
      packageVersion(packageRoot),
      packageVersion(installedRoot),
      bundleDigest(packageRoot),
      bundleDigest(installedRoot),
      Promise.all(REQUIRED_BUNDLE_FILES.map(async file => {
        try {
          await access(join(installedRoot, file))
          return true
        } catch {
          return false
        }
      })),
    ])
    const bundleNeedsRefresh = bundleRegistered && (
      expectedVersion === undefined
      || installedVersion !== expectedVersion
      || (expectedDigest !== undefined && installedDigest !== expectedDigest)
      || fileChecks.some(present => !present)
    )
    const mcpReady = typeof manifest.dependencies?.[MCP_CLIENT_PACKAGE] === 'string'
    return {
      bundleRegistered,
      bundleNeedsRefresh,
      ready: bundleRegistered && !bundleNeedsRefresh && mcpReady,
    }
  } catch {
    return { bundleRegistered: false, bundleNeedsRefresh: false, ready: false }
  }
}

export async function profileNeedsBootstrap(dshHome: string, packageRoot = defaultPackageRoot()): Promise<boolean> {
  return !(await profileState(dshHome, packageRoot)).ready
}

async function spawnDsh(args: readonly string[], inherited: boolean): Promise<CommandResult> {
  return await new Promise(resolve => {
    const child = spawn('dsh', [...args], {
      shell: false,
      stdio: inherited ? 'inherit' : ['ignore', 'pipe', 'pipe'],
    })
    let stdout = ''
    let stderr = ''
    if (!inherited) {
      child.stdout?.setEncoding('utf8').on('data', chunk => { stdout += chunk })
      child.stderr?.setEncoding('utf8').on('data', chunk => { stderr += chunk })
    }
    const signals: NodeJS.Signals[] = ['SIGINT', 'SIGTERM', 'SIGHUP']
    const handlers = new Map<NodeJS.Signals, () => void>()
    for (const signal of signals) {
      const handler = (): void => { child.kill(signal) }
      handlers.set(signal, handler)
      process.once(signal, handler)
    }
    const finish = (result: CommandResult): void => {
      for (const [signal, handler] of handlers) process.removeListener(signal, handler)
      resolve(result)
    }
    child.once('error', error => finish({
      code: (error as NodeJS.ErrnoException).code === 'ENOENT' ? 127 : 1,
      stdout,
      stderr: `${stderr}${error.message}`,
    }))
    child.once('close', (code, signal) => finish({
      code: code ?? (signal === 'SIGINT' ? 130 : 1),
      stdout,
      stderr,
    }))
  })
}

export async function runLauncher(args: readonly string[], options: LauncherOptions = {}): Promise<number> {
  const dshHome = options.dshHome ?? defaultDshHome()
  const packageRoot = options.packageRoot ?? defaultPackageRoot()
  const runDsh = options.runDsh ?? spawnDsh
  const write = options.write ?? (text => process.stderr.write(text))

  const version = await runDsh(['--version'], false)
  if (version.code === 127) {
    write(`${EXECUTABLE_NAME}: dsh was not found. Install @deepseek-ai/dsh first:\n  npm install -g @deepseek-ai/dsh\n`)
    return 127
  }
  if (version.code !== 0) {
    write(`${EXECUTABLE_NAME}: could not run dsh --version.\n${version.stderr}`)
    return version.code
  }
  if (!isCompatibleDshVersion(version.stdout || version.stderr)) {
    write(`${EXECUTABLE_NAME}: unsupported dsh version (${(version.stdout || version.stderr).trim()}). Required: ${DSH_VERSION_RANGE}.\n`)
    return 1
  }

  const state = await profileState(dshHome, packageRoot)
  const needsBootstrap = !state.ready
  if (args.length === 1 && args[0] === 'doctor') {
    write(`${EXECUTABLE_NAME} doctor\n  dsh: ${(version.stdout || version.stderr).trim()}\n  profile: ${needsBootstrap ? 'not configured' : 'ready'}\n  package: ${packageRoot}\n  model credential: not read by the launcher; start ${EXECUTABLE_NAME} and run /doctor inside the terminal\n`)
    return 0
  }

  if (needsBootstrap) {
    write(`${EXECUTABLE_NAME}: ${state.bundleNeedsRefresh ? 'refreshing' : 'configuring'} the isolated terminal profile...\n`)
    if (state.bundleNeedsRefresh) {
      const removed = await runDsh([
        'plugin', '--profile', PROFILE_NAME, 'remove', BUNDLE_NAME,
      ], true)
      if (removed.code !== 0) {
        write(`${EXECUTABLE_NAME}: could not remove the stale bundle (exit code ${removed.code}).\n`)
        return removed.code
      }
    }
    // A file: install copies the package into the profile instead of linking
    // back to the global npm directory. Its peer imports can then resolve the
    // dsh-managed profiles/node_modules fallback and share dsh's Cordis graph.
    const installed = await runDsh([
      'plugin', '--profile', PROFILE_NAME, 'add', `file:${packageRoot}`, `${MCP_CLIENT_PACKAGE}@${MCP_CLIENT_VERSION}`,
    ], true)
    if (installed.code !== 0) {
      write(`${EXECUTABLE_NAME}: profile setup failed with exit code ${installed.code}.\n`)
      return installed.code
    }
    write(`${EXECUTABLE_NAME}: configured the ${PROFILE_NAME} profile.\n`)
  }

  return (await runDsh(['--profile', PROFILE_NAME, ...args], true)).code
}
