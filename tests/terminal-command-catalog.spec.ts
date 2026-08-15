import { describe, expect, it } from 'vitest'
import { TERMINAL_COMMANDS } from '../src/index.js'

describe('terminal command catalog contract', () => {
  it('publishes unique command names covered by the exhaustive dispatcher', () => {
    const names = TERMINAL_COMMANDS.map(command => command.name)
    expect(new Set(names).size).toBe(names.length)
    expect(names).toContain('doctor')
    expect(names).toContain('mcp')
    expect(names).toContain('checkpoint')
    expect(names).toContain('map')
    expect(names).toContain('policy')
    expect(names).toContain('recipe')
    expect(names).toContain('validate')
    expect(names).toHaveLength(36)
  })
})
