import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { McpManager, type LoaderEntryLike, type LoaderLike } from '../src/mcp-manager.js'

class FakeLoader implements LoaderLike {
  readonly mutableStore: Record<string, LoaderEntryLike> = {}
  readonly store: Readonly<Record<string, LoaderEntryLike>> = this.mutableStore
  private sequence = 0

  async create(options: { readonly name: string; readonly config?: unknown }): Promise<string> {
    const id = `runtime-${++this.sequence}`
    const entry: LoaderEntryLike = {
      id,
      options,
      update: async (next) => {
        ;(entry as { options: { name: string; config?: unknown } }).options = { ...entry.options, ...next }
      },
    }
    this.mutableStore[id] = entry
    return id
  }

  async remove(id: string): Promise<void> {
    delete this.mutableStore[id]
  }

  async await(): Promise<void> {}
}

describe('managed MCP configuration', () => {
  it('persists, live-loads, tests, and removes a stdio server', async () => {
    const dshHome = await mkdtemp(join(tmpdir(), 'gavin-mcp-'))
    const loader = new FakeLoader()
    const manager = new McpManager(loader, dshHome)
    await expect(manager.add({
      name: 'local', transport: 'stdio', command: process.execPath, args: ['server.js'],
    })).resolves.toBe('added')
    expect(await manager.test('local')).toContain('command found')
    expect(Object.keys(loader.store)).toHaveLength(1)
    const patch = await readFile(manager.patchPath, 'utf8')
    expect(patch).toContain('mcp-local')
    expect(patch).toContain('@deepseek-ai/dsh-mcp-client')
    await expect(manager.remove('local')).resolves.toBe(true)
    expect(Object.keys(loader.store)).toHaveLength(0)
  })

  it('stores only environment-variable names for HTTP headers', async () => {
    const dshHome = await mkdtemp(join(tmpdir(), 'gavin-mcp-http-'))
    const manager = new McpManager(undefined, dshHome)
    await manager.add({
      name: 'remote', transport: 'streamable-http', url: 'https://example.com/mcp',
      headers: { Authorization: 'MCP_AUTH_TOKEN' },
    })
    const registry = await readFile(manager.storePath, 'utf8')
    const patch = await readFile(manager.patchPath, 'utf8')
    expect(registry).toContain('MCP_AUTH_TOKEN')
    expect(patch).toContain('process.env.MCP_AUTH_TOKEN')
    expect(registry).not.toContain('Bearer secret')
  })
})
