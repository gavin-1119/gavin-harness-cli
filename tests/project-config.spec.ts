import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { initializeProject } from '../src/project-init.js'
import { loadProjectConfig, normalizeProjectConfig, projectConfigPath } from '../src/project-config.js'

describe('project configuration', () => {
  it('normalizes untrusted values into bounded defaults', () => {
    const config = normalizeProjectConfig({
      checkpoints: { enabled: false, maxEntries: 50_000 },
      repoMap: { autoInject: true, maxChars: 10 },
      validation: { afterTurn: true, checks: [{ name: 'lint', command: 'pnpm lint' }, { name: '../bad', command: 'x' }] },
    })
    expect(config.checkpoints.enabled).toBe(false)
    expect(config.checkpoints.maxEntries).toBe(30)
    expect(config.repoMap.maxChars).toBe(6000)
    expect(config.validation.checks).toHaveLength(1)
  })

  it('initializes a project without overwriting existing configuration', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'gavin-init-'))
    const first = await initializeProject(cwd)
    expect(first.created.some(path => path.endsWith('config.json'))).toBe(true)
    const original = await readFile(projectConfigPath(cwd), 'utf8')
    const second = await initializeProject(cwd)
    expect(second.existing.some(path => path.endsWith('config.json'))).toBe(true)
    expect(await readFile(projectConfigPath(cwd), 'utf8')).toBe(original)
    expect((await loadProjectConfig(cwd)).repoMap.autoInject).toBe(true)
  })

  it('reports malformed project JSON', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'gavin-config-invalid-'))
    await initializeProject(cwd)
    await writeFile(projectConfigPath(cwd), '{')
    await expect(loadProjectConfig(cwd)).rejects.toThrow('Invalid JSON')
  })
})
