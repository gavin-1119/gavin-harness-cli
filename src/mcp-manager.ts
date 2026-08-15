import { access, mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { constants } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, isAbsolute, join } from 'node:path'

export interface StdioMcpServer {
  readonly name: string
  readonly transport: 'stdio'
  readonly command: string
  readonly args: readonly string[]
}

export interface HttpMcpServer {
  readonly name: string
  readonly transport: 'streamable-http'
  readonly url: string
  /** Header name to environment-variable name. Values are never stored here. */
  readonly headers: Readonly<Record<string, string>>
}

export type ManagedMcpServer = StdioMcpServer | HttpMcpServer

interface McpStoreFile {
  readonly version: 1
  readonly servers: readonly ManagedMcpServer[]
}

export interface LoaderEntryLike {
  readonly id: string
  readonly options: { readonly name: string; readonly config?: unknown }
  update(options: { readonly config?: unknown; readonly disabled?: boolean }, create?: boolean, force?: boolean): Promise<void>
}

export interface LoaderLike {
  readonly store: Readonly<Record<string, LoaderEntryLike>>
  create(options: { readonly name: string; readonly config?: unknown; readonly disabled?: boolean }): Promise<string>
  remove(id: string): Promise<void>
  await(): Promise<void>
}

const MCP_MODULE = '@deepseek-ai/dsh-mcp-client'
const BEGIN_MARKER = '# BEGIN GAVIN_HARNESS_MANAGED_MCP'
const END_MARKER = '# END GAVIN_HARNESS_MANAGED_MCP'

function validateName(name: string): void {
  if (!/^[A-Za-z0-9_-]{1,32}$/.test(name)) {
    throw new Error('MCP server name must match [A-Za-z0-9_-]{1,32}.')
  }
}

function normalizeServer(value: unknown): ManagedMcpServer | undefined {
  if (value === null || typeof value !== 'object') return undefined
  const record = value as Record<string, unknown>
  if (typeof record.name !== 'string' || !/^[A-Za-z0-9_-]{1,32}$/.test(record.name)) return undefined
  if (record.transport === 'stdio' && typeof record.command === 'string' && record.command !== '') {
    return {
      name: record.name,
      transport: 'stdio',
      command: record.command,
      args: Array.isArray(record.args) ? record.args.filter((arg): arg is string => typeof arg === 'string') : [],
    }
  }
  if (record.transport === 'streamable-http' && typeof record.url === 'string' && record.url !== '') {
    const headers = record.headers !== null && typeof record.headers === 'object'
      ? Object.fromEntries(Object.entries(record.headers as Record<string, unknown>)
          .filter((entry): entry is [string, string] => typeof entry[1] === 'string' && /^[A-Za-z_][A-Za-z0-9_]*$/.test(entry[1])))
      : {}
    return { name: record.name, transport: 'streamable-http', url: record.url, headers }
  }
  return undefined
}

function yamlString(value: string): string {
  return JSON.stringify(value)
}

function renderManagedPatch(servers: readonly ManagedMcpServer[]): string {
  const lines = [BEGIN_MARKER, '- insert:']
  for (const server of servers) {
    lines.push(
      `    - id: mcp-${server.name}`,
      `      name: ${yamlString(MCP_MODULE)}`,
      '      config:',
      `        serverName: ${yamlString(server.name)}`,
      `        transport: ${server.transport}`,
    )
    if (server.transport === 'stdio') {
      lines.push(`        command: ${yamlString(server.command)}`, `        args: ${JSON.stringify(server.args)}`)
    } else {
      lines.push(`        url: ${yamlString(server.url)}`)
      const headers = Object.entries(server.headers)
      if (headers.length > 0) {
        lines.push('        headers:')
        for (const [header, env] of headers) lines.push(`          ${yamlString(header)}: !!js process.env.${env}`)
      }
    }
    lines.push('        failOnStartupError: false')
  }
  lines.push(END_MARKER)
  return lines.join('\n')
}

function applyManagedPatch(current: string, servers: readonly ManagedMcpServer[]): string {
  const marker = new RegExp(`${BEGIN_MARKER}[\\s\\S]*?${END_MARKER}\\n?`, 'g')
  let base = current.replace(marker, '').replace(/^\s*\[\]\s*$/m, '').trimEnd()
  if (servers.length > 0) base = `${base}${base === '' ? '' : '\n\n'}${renderManagedPatch(servers)}`
  const substantive = base.split('\n').some(line => line.trim() !== '' && !line.trim().startsWith('#'))
  if (!substantive) base = `${base}${base === '' ? '' : '\n'}[]`
  return `${base.trimEnd()}\n`
}

function runtimeConfig(server: ManagedMcpServer): Record<string, unknown> {
  if (server.transport === 'stdio') {
    return {
      serverName: server.name,
      transport: 'stdio',
      command: server.command,
      args: [...server.args],
      failOnStartupError: false,
    }
  }
  const headers = Object.fromEntries(Object.entries(server.headers).flatMap(([name, env]) => {
    const value = process.env[env]
    return value === undefined ? [] : [[name, value]]
  }))
  return {
    serverName: server.name,
    transport: 'streamable-http',
    url: server.url,
    ...(Object.keys(headers).length === 0 ? {} : { headers }),
    failOnStartupError: false,
  }
}

function serverNameOf(entry: LoaderEntryLike): string | undefined {
  const config = entry.options.config
  if (config === null || typeof config !== 'object') return undefined
  const name = (config as Record<string, unknown>).serverName
  return typeof name === 'string' ? name : undefined
}

export class McpManager {
  readonly profileDirectory: string
  readonly patchPath: string
  readonly storePath: string

  constructor(private readonly loader?: LoaderLike, dshHome = process.env.DSH_HOME ?? join(homedir(), '.dsh')) {
    this.profileDirectory = join(dshHome, 'profiles', 'gavin-harness')
    this.patchPath = join(this.profileDirectory, 'cordis.patch.yml')
    this.storePath = join(this.profileDirectory, 'mcp.json')
  }

  async list(): Promise<readonly ManagedMcpServer[]> {
    try {
      const parsed = JSON.parse(await readFile(this.storePath, 'utf8')) as { version?: unknown; servers?: unknown }
      return parsed.version === 1 && Array.isArray(parsed.servers)
        ? parsed.servers.flatMap(server => {
            const normalized = normalizeServer(server)
            return normalized === undefined ? [] : [normalized]
          })
        : []
    } catch (error: unknown) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
      if (error instanceof SyntaxError) throw new Error(`Invalid MCP JSON in ${this.storePath}: ${error.message}`)
      throw error
    }
  }

  async add(server: ManagedMcpServer): Promise<'added' | 'updated'> {
    validateName(server.name)
    const current = await this.list()
    const updated = current.some(candidate => candidate.name === server.name)
    const servers = [...current.filter(candidate => candidate.name !== server.name), server]
    await this.persist(servers)
    await this.reload()
    return updated ? 'updated' : 'added'
  }

  async remove(name: string): Promise<boolean> {
    const current = await this.list()
    const servers = current.filter(server => server.name !== name)
    if (servers.length === current.length) return false
    const entry = this.runtimeEntries().find(candidate => serverNameOf(candidate) === name)
    if (entry !== undefined) await this.loader?.remove(entry.id)
    await this.persist(servers)
    return true
  }

  async reload(): Promise<string> {
    if (this.loader === undefined) return 'MCP configuration saved; restart gavin-harness to load it.'
    const servers = await this.list()
    for (const server of servers) {
      const current = this.runtimeEntries().find(entry => serverNameOf(entry) === server.name)
      if (current === undefined) await this.loader.create({ name: MCP_MODULE, config: runtimeConfig(server) })
      else await current.update({ config: runtimeConfig(server), disabled: false }, false, true)
    }
    await this.loader.await()
    return `Reloaded ${servers.length} managed MCP client${servers.length === 1 ? '' : 's'}.`
  }

  async test(name: string): Promise<string> {
    const server = (await this.list()).find(candidate => candidate.name === name)
    if (server === undefined) throw new Error(`Unknown managed MCP server: ${name}`)
    const runtime = this.runtimeEntries().find(entry => serverNameOf(entry) === name)
    const runtimeText = runtime === undefined ? 'not loaded' : `loaded as ${runtime.id}`
    if (server.transport === 'stdio') {
      const executable = await findExecutable(server.command)
      return `MCP ${name}: ${runtimeText}; stdio command ${executable === undefined ? 'not found' : `found at ${executable}`}.`
    }
    try {
      const response = await fetch(server.url, { method: 'GET', signal: AbortSignal.timeout(5_000) })
      return `MCP ${name}: ${runtimeText}; endpoint reachable (HTTP ${response.status}). This is a transport preflight, not a protocol health guarantee.`
    } catch (error: unknown) {
      return `MCP ${name}: ${runtimeText}; endpoint preflight failed: ${error instanceof Error ? error.message : String(error)}`
    }
  }

  private runtimeEntries(): readonly LoaderEntryLike[] {
    return this.loader === undefined
      ? []
      : Object.values(this.loader.store).filter(entry => entry.options.name === MCP_MODULE)
  }

  private async persist(servers: readonly ManagedMcpServer[]): Promise<void> {
    await mkdir(this.profileDirectory, { recursive: true })
    const store: McpStoreFile = { version: 1, servers }
    const storeTemporary = `${this.storePath}.${process.pid}.tmp`
    await writeFile(storeTemporary, `${JSON.stringify(store, null, 2)}\n`, { mode: 0o600 })
    await rename(storeTemporary, this.storePath)
    let current = '# Your patch layer for this dsh profile.\n[]\n'
    try {
      current = await readFile(this.patchPath, 'utf8')
    } catch (error: unknown) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
    const patchTemporary = `${this.patchPath}.${process.pid}.tmp`
    await writeFile(patchTemporary, applyManagedPatch(current, servers), { mode: 0o600 })
    await rename(patchTemporary, this.patchPath)
  }
}

async function findExecutable(command: string): Promise<string | undefined> {
  const candidates = isAbsolute(command) || command.includes('/') || command.includes('\\')
    ? [command]
    : (process.env.PATH ?? '').split(delimiter).flatMap(directory => {
        if (process.platform !== 'win32') return [join(directory, command)]
        const extensions = (process.env.PATHEXT ?? '.EXE;.CMD;.BAT').split(';')
        return extensions.map(extension => join(directory, `${command}${extension}`))
      })
  for (const candidate of candidates) {
    try {
      await access(candidate, constants.X_OK)
      return candidate
    } catch {
      // Try the next PATH entry.
    }
  }
  return undefined
}

export function parseHeaderEnv(values: readonly string[]): Readonly<Record<string, string>> {
  return Object.fromEntries(values.map(value => {
    const separator = value.indexOf('=')
    if (separator <= 0) throw new Error(`Invalid header environment mapping: ${value}`)
    const header = value.slice(0, separator)
    const env = value.slice(separator + 1)
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(env)) throw new Error(`Invalid environment variable name: ${env}`)
    return [header, env]
  }))
}

export function formatManagedMcp(servers: readonly ManagedMcpServer[], patchPath: string, storePath: string): string {
  const lines = ['Managed MCP servers', `  patch: ${patchPath}`, `  registry: ${storePath}`]
  if (servers.length === 0) lines.push('  (none)')
  else for (const server of servers) {
    lines.push(server.transport === 'stdio'
      ? `  ${server.name}  stdio  ${server.command} ${server.args.join(' ')}`.trimEnd()
      : `  ${server.name}  streamable-http  ${server.url}`)
  }
  return lines.join('\n')
}
