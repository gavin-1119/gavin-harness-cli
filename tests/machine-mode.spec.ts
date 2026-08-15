import { describe, expect, it } from 'vitest'
import type { TuiControllerPort, TuiControllerSnapshot } from '../src/controller.js'
import { runMachineMode } from '../src/machine-mode.js'
import type { TerminalIo } from '../src/line-mode.js'

function fixture(): { controller: TuiControllerPort; output: string[] } {
  let snapshot: TuiControllerSnapshot = {
    phase: 'idle', cwd: '/workspace', commands: [], transcript: [], panel: null,
    sessionId: 'session-1', provider: 'example', model: 'model-1',
  }
  const listeners = new Set<() => void>()
  const output: string[] = []
  const controller: TuiControllerPort = {
    snapshot: () => snapshot,
    subscribe: listener => { listeners.add(listener); return () => { listeners.delete(listener) } },
    start: async () => {
      snapshot = { ...snapshot, phase: 'idle' }
      for (const listener of listeners) listener()
    },
    submit: async (text) => {
      snapshot = {
        ...snapshot,
        transcript: [{ id: 'answer', kind: 'assistant', text: `answer:${text}` }],
      }
      for (const listener of listeners) listener()
    },
    cancel: () => {},
    answerDecision: () => {},
    stop: async () => {},
  }
  const io: TerminalIo = {
    write: text => { output.push(text) },
    error: () => {},
    read: async () => undefined,
    onInterrupt: () => {},
    close: () => {},
  }
  return { controller, output: Object.assign(output, { io }) }
}

function idleFixture(): { controller: TuiControllerPort; io: TerminalIo; output: string[] } {
  const output: string[] = []
  const controller: TuiControllerPort = {
    snapshot: () => ({
      phase: 'idle', cwd: '/workspace', commands: [], transcript: [], panel: null,
      sessionId: 'session-empty', provider: 'example', model: 'model-1',
    }),
    subscribe: () => () => {}, start: async () => {}, submit: async () => {}, cancel: () => {},
    answerDecision: () => {}, stop: async () => {},
  }
  const io: TerminalIo = {
    write: text => { output.push(text) }, error: () => {}, read: async () => undefined,
    onInterrupt: () => {}, close: () => {},
  }
  return { controller, io, output }
}

describe('machine-readable mode', () => {
  it('prints one stable JSON result and returns success', async () => {
    const { controller, output } = fixture()
    const io: TerminalIo = {
      write: text => { output.push(text) }, error: () => {}, read: async () => undefined, onInterrupt: () => {}, close: () => {},
    }
    await expect(runMachineMode(controller, io, { output: 'json', prompt: 'hello' })).resolves.toBe(0)
    expect(JSON.parse(output.join(''))).toMatchObject({ ok: true, sessionId: 'session-1', result: 'answer:hello' })
  })

  it('uses exit code 2 when a machine prompt is missing', async () => {
    const { controller, output } = fixture()
    const io: TerminalIo = {
      write: text => { output.push(text) }, error: () => {}, read: async () => undefined, onInterrupt: () => {}, close: () => {},
    }
    await expect(runMachineMode(controller, io, { output: 'jsonl' })).resolves.toBe(2)
    expect(JSON.parse(output.join(''))).toMatchObject({ type: 'result', ok: false })
  })

  it('fails instead of reporting success when the agent produces no final response', async () => {
    const { controller, io, output } = idleFixture()
    await expect(runMachineMode(controller, io, { output: 'json', prompt: 'hello' })).resolves.toBe(1)
    expect(JSON.parse(output.join(''))).toMatchObject({
      ok: false,
      error: 'Agent completed without an assistant response.',
    })
  })
})
