import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CheckpointManager } from '../src/checkpoints.js'

describe('workspace checkpoints', () => {
  it('restores tracked workspace files and preserves excluded secrets', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'gavin-checkpoint-work-'))
    const dshHome = await mkdtemp(join(tmpdir(), 'gavin-checkpoint-home-'))
    await writeFile(join(cwd, 'example.txt'), 'before\n')
    await writeFile(join(cwd, '.env'), 'TOKEN=before\n')
    const manager = new CheckpointManager(cwd, 10, dshHome)
    const checkpoint = manager.create('before edit', 'session-1')
    expect(execFileSync('git', [
      `--git-dir=${join(manager.root, 'objects.git')}`, 'config', '--get', 'core.autocrlf',
    ], { encoding: 'utf8' }).trim()).toBe('false')

    await writeFile(join(cwd, 'example.txt'), 'after\n')
    await writeFile(join(cwd, '.env'), 'TOKEN=after\n')
    expect(manager.hasChanges(checkpoint.id)).toBe(true)

    const restored = manager.restore(checkpoint.id, 'session-1')
    expect(await readFile(join(cwd, 'example.txt'), 'utf8')).toBe('before\n')
    expect(await readFile(join(cwd, '.env'), 'utf8')).toBe('TOKEN=after\n')
    expect(restored.safetyCheckpoint.reason).toContain('Safety snapshot')
  })

  it('keeps only the configured number of checkpoint references', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'gavin-checkpoint-limit-'))
    const dshHome = await mkdtemp(join(tmpdir(), 'gavin-checkpoint-limit-home-'))
    const manager = new CheckpointManager(cwd, 2, dshHome)
    await writeFile(join(cwd, 'value.txt'), '1')
    manager.create('one')
    await writeFile(join(cwd, 'value.txt'), '2')
    manager.create('two')
    await writeFile(join(cwd, 'value.txt'), '3')
    manager.create('three')
    expect(manager.list().map(item => item.reason)).toEqual(['three', 'two'])
  })
})
