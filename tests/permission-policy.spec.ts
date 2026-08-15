import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PermissionPolicyStore } from '../src/permission-policy.js'

describe('granular permission policy', () => {
  it('applies global then project rules with last match winning', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'gavin-policy-work-'))
    const dshHome = await mkdtemp(join(tmpdir(), 'gavin-policy-home-'))
    const globalDirectory = join(dshHome, 'profiles', 'gavin-harness')
    await mkdir(globalDirectory, { recursive: true })
    await writeFile(join(globalDirectory, 'permissions.json'), JSON.stringify({
      version: 1,
      default: 'deny',
      rules: [{ id: 'global-shell', tool: '*bash*', action: 'ask' }],
    }))
    const store = new PermissionPolicyStore(cwd, dshHome)
    await store.add('allow', '*bash*', '*test*')
    expect((await store.decide('tool-bash', 'run tests')).action).toBe('allow')
    expect((await store.decide('tool-bash', 'delete release')).action).toBe('ask')
    expect((await store.decide('filesystem', 'read')).action).toBe('deny')
  })
})
