import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import {
  MCP_CLIENT_PACKAGE, MCP_CLIENT_VERSION, isCompatibleDshVersion, profileNeedsBootstrap, runLauncher,
} from '../src/launcher.js'

describe('gavin-harness launcher', () => {
  it('accepts the supported release-candidate and later compatible releases', () => {
    expect(isCompatibleDshVersion('dsh 0.1.0-rc.6')).toBe(true)
    expect(isCompatibleDshVersion('0.1.0-rc.5')).toBe(false)
    expect(isCompatibleDshVersion('0.2.0')).toBe(false)
  })

  it('bootstraps only until the standalone bundle is registered', async () => {
    const home = await mkdtemp(join(tmpdir(), 'gavin-harness-home-'))
    const packageRoot = await mkdtemp(join(tmpdir(), 'gavin-harness-package-'))
    await writeFile(join(packageRoot, 'package.json'), JSON.stringify({ version: '0.3.0' }))
    expect(await profileNeedsBootstrap(home, packageRoot)).toBe(true)
    const profile = join(home, 'profiles', 'gavin-harness')
    await mkdir(profile, { recursive: true })
    await writeFile(join(profile, 'package.json'), JSON.stringify({
      dependencies: { [MCP_CLIENT_PACKAGE]: MCP_CLIENT_VERSION },
      dsh: { profile: { bundles: ['@deepseek-ai/dsh-base', 'gavin-harness-cli'] } },
    }))
    const installed = join(profile, 'node_modules', 'gavin-harness-cli')
    await mkdir(join(installed, 'lib'), { recursive: true })
    await writeFile(join(installed, 'package.json'), JSON.stringify({ version: '0.3.0' }))
    await writeFile(join(installed, 'cordis.patch.yml'), '[]\n')
    for (const file of [
      'index.js', 'startup.js', 'checkpoints.js', 'machine-mode.js', 'mcp-manager.js', 'permission-policy.js',
      'project-config.js', 'project-init.js', 'recipes.js', 'repo-map.js', 'validation.js',
    ]) await writeFile(join(installed, 'lib', file), '')
    expect(await profileNeedsBootstrap(home, packageRoot)).toBe(false)
  })

  it('removes a registered stale bundle before installing the refreshed package', async () => {
    const home = await mkdtemp(join(tmpdir(), 'gavin-harness-refresh-'))
    const packageRoot = await mkdtemp(join(tmpdir(), 'gavin-harness-current-'))
    await writeFile(join(packageRoot, 'package.json'), JSON.stringify({ version: '0.3.0' }))
    const profile = join(home, 'profiles', 'gavin-harness')
    await mkdir(join(profile, 'node_modules', 'gavin-harness-cli'), { recursive: true })
    await writeFile(join(profile, 'package.json'), JSON.stringify({
      dependencies: { [MCP_CLIENT_PACKAGE]: MCP_CLIENT_VERSION },
      dsh: { profile: { bundles: ['@deepseek-ai/dsh-base', 'gavin-harness-cli'] } },
    }))
    await writeFile(join(profile, 'node_modules', 'gavin-harness-cli', 'package.json'), JSON.stringify({ version: '0.2.0' }))
    const calls: readonly string[][] = []
    const code = await runLauncher(['--help'], {
      dshHome: home,
      packageRoot,
      runDsh: async (args) => {
        ;(calls as string[][]).push([...args])
        return args[0] === '--version'
          ? { code: 0, stdout: '0.1.0-rc.6', stderr: '' }
          : { code: 0, stdout: '', stderr: '' }
      },
      write: () => {},
    })
    expect(code).toBe(0)
    expect(calls).toEqual([
      ['--version'],
      ['plugin', '--profile', 'gavin-harness', 'remove', 'gavin-harness-cli'],
      ['plugin', '--profile', 'gavin-harness', 'add', `file:${packageRoot}`, `${MCP_CLIENT_PACKAGE}@${MCP_CLIENT_VERSION}`],
      ['--profile', 'gavin-harness', '--help'],
    ])
  })

  it('refreshes a same-version profile when a new compiled module is missing', async () => {
    const home = await mkdtemp(join(tmpdir(), 'gavin-harness-digest-'))
    const packageRoot = await mkdtemp(join(tmpdir(), 'gavin-harness-digest-package-'))
    const profile = join(home, 'profiles', 'gavin-harness')
    const installed = join(profile, 'node_modules', 'gavin-harness-cli')
    const required = [
      'index.js', 'startup.js', 'checkpoints.js', 'machine-mode.js', 'mcp-manager.js', 'permission-policy.js',
      'project-config.js', 'project-init.js', 'recipes.js', 'repo-map.js', 'validation.js',
    ]

    for (const root of [packageRoot, installed]) {
      await mkdir(join(root, 'lib'), { recursive: true })
      await writeFile(join(root, 'package.json'), JSON.stringify({ version: '0.3.0' }))
      await writeFile(join(root, 'cordis.patch.yml'), '[]\n')
      for (const file of required) await writeFile(join(root, 'lib', file), '')
    }
    await mkdir(join(packageRoot, 'lib', 'components'), { recursive: true })
    await writeFile(join(packageRoot, 'lib', 'components', 'PixelMascot.js'), 'export const mascot = true\n')
    await mkdir(profile, { recursive: true })
    await writeFile(join(profile, 'package.json'), JSON.stringify({
      dependencies: { [MCP_CLIENT_PACKAGE]: MCP_CLIENT_VERSION },
      dsh: { profile: { bundles: ['@deepseek-ai/dsh-base', 'gavin-harness-cli'] } },
    }))

    expect(await profileNeedsBootstrap(home, packageRoot)).toBe(true)
  })

  it('checks, installs, and forwards argument arrays without a shell', async () => {
    const home = await mkdtemp(join(tmpdir(), 'gavin-harness-run-'))
    const calls: Array<{ args: readonly string[]; inherited: boolean }> = []
    const run = vi.fn(async (args: readonly string[], inherited: boolean) => {
      calls.push({ args, inherited })
      if (args[0] === '--version') return { code: 0, stdout: 'dsh 0.1.0-rc.6\n', stderr: '' }
      if (args[0] === 'plugin') {
        const profile = join(home, 'profiles', 'gavin-harness')
        await mkdir(profile, { recursive: true })
        await writeFile(join(profile, 'package.json'), JSON.stringify({
          dependencies: { [MCP_CLIENT_PACKAGE]: MCP_CLIENT_VERSION },
          dsh: { profile: { bundles: ['@deepseek-ai/dsh-base', 'gavin-harness-cli'] } },
        }))
      }
      return { code: 0, stdout: '', stderr: '' }
    })
    const output: string[] = []
    const code = await runLauncher(['--resume', 'example-session'], {
      dshHome: home,
      packageRoot: '/tmp/package root/gavin-harness-cli',
      runDsh: run,
      write: text => output.push(text),
    })
    expect(code).toBe(0)
    expect(calls).toEqual([
      { args: ['--version'], inherited: false },
      { args: [
        'plugin', '--profile', 'gavin-harness', 'add', 'file:/tmp/package root/gavin-harness-cli',
        `${MCP_CLIENT_PACKAGE}@${MCP_CLIENT_VERSION}`,
      ], inherited: true },
      { args: ['--profile', 'gavin-harness', '--resume', 'example-session'], inherited: true },
    ])
    expect(output.join('')).toContain('configured the gavin-harness profile')
    expect(JSON.parse(await readFile(join(home, 'profiles', 'gavin-harness', 'package.json'), 'utf8'))).toBeTruthy()
  })

  it('doctor reports readiness without launching the interface', async () => {
    const home = await mkdtemp(join(tmpdir(), 'gavin-harness-doctor-'))
    const calls: readonly string[][] = []
    const output: string[] = []
    const code = await runLauncher(['doctor'], {
      dshHome: home,
      packageRoot: '/example/gavin-harness-cli',
      runDsh: async (args) => {
        ;(calls as string[][]).push([...args])
        return { code: 0, stdout: '0.1.0-rc.6', stderr: '' }
      },
      write: text => output.push(text),
    })
    expect(code).toBe(0)
    expect(calls).toEqual([['--version']])
    expect(output.join('')).toContain('profile: not configured')
    expect(output.join('')).toContain('run /doctor inside the terminal')
  })

  it('returns a useful error when dsh is missing', async () => {
    const errors: string[] = []
    const code = await runLauncher([], {
      dshHome: '/example/home',
      packageRoot: '/example/gavin-harness-cli',
      runDsh: async () => ({ code: 127, stdout: '', stderr: 'spawn dsh ENOENT' }),
      write: text => errors.push(text),
    })
    expect(code).toBe(127)
    expect(errors.join('')).toContain('Install @deepseek-ai/dsh first')
  })
})
