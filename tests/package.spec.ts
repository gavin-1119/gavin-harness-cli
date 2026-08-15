import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'

describe('public package', () => {
  it('ships one dsh bundle and one executable', async () => {
    const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')) as {
      name?: string
      bin?: Record<string, string>
      dsh?: { bundle?: { patch?: string } }
      files?: string[]
      exports?: Record<string, unknown>
      repository?: { url?: string }
      engines?: { node?: string }
    }
    expect(manifest.name).toBe('gavin-harness-cli')
    expect(manifest.repository?.url).toBe('git+https://github.com/gavin-1119/gavin-harness-cli.git')
    expect(manifest.engines?.node).toBe('>=22.13.0')
    expect(manifest.bin).toEqual({ 'gavin-harness': 'bin/gavin-harness.js' })
    expect(manifest.dsh?.bundle?.patch).toBe('./cordis.patch.yml')
    expect(manifest.files).toContain('cordis.patch.yml')
    expect(manifest.files).toContain('docs')
    expect(manifest.files).toContain('recipes')
    expect(manifest.files).toContain('examples')
    expect(manifest.files).toContain('SECURITY.md')
    expect(manifest.files).toContain('SUPPORT.md')
    expect(manifest.exports).toHaveProperty('./checkpoints')
    expect(manifest.exports).toHaveProperty('./mcp-manager')
    expect(manifest.exports).toHaveProperty('./recipes')
  })
})
