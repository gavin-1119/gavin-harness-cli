import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { inject } from '../src/index.ts'

const root = dirname(dirname(fileURLToPath(import.meta.url)))

describe('TUI plugin metadata', () => {
  it('declares every context service used during startup', () => {
    expect(inject).toEqual(expect.arrayContaining([
      'agentDefaultModel', 'agents', 'attachments', 'jobs', 'llm', 'sessions',
      'sessionPersistence', 'sessionQuery', 'sessionTitle', 'settings', 'subagents',
      'userQuestions', 'workspaceRegistry',
    ]))
  })

  it('passes every startup value from the profile into the terminal runner', () => {
    const patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8')
    expect(patch).toContain('resume: !!js ctx.tuiStartup.resume')
    expect(patch).toContain('prompt: !!js ctx.tuiStartup.prompt')
    expect(patch).toContain('output: !!js ctx.tuiStartup.output')
  })
})
