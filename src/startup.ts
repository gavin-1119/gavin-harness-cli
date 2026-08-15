/** Command-line provider for the interactive terminal surface. */
import { Command } from 'commander'
import type { Context } from '@deepseek-ai/cordis'
import { parseCmdline } from '@deepseek-ai/dsh-cmdline'

export const name = 'tui-startup'
export const inject = ['cmdlineArgs']
export const TUI_STARTUP_SERVICE = 'tuiStartup'

export interface TuiStartupValues {
  resume?: string
  prompt?: string
  output?: 'json' | 'jsonl'
}

/** Pure parser used by tests and by the Cordis command provider. */
export function parseTuiStartup(args: readonly string[]): TuiStartupValues {
  let resume: string | undefined
  let output: TuiStartupValues['output']
  const prompt: string[] = []
  for (let index = 0; index < args.length; index += 1) {
    const value = args[index] as string
    if (value === '--resume') {
      resume = args[index + 1]
      index += 1
      if (resume === undefined || resume.trim() === '') throw new Error('a non-empty session id is required after --resume')
      continue
    }
    if (value === '--json' || value === '--jsonl') {
      const selected = value.slice(2) as 'json' | 'jsonl'
      if (output !== undefined && output !== selected) throw new Error('--json and --jsonl cannot be used together')
      output = selected
      continue
    }
    prompt.push(value)
  }
  const joined = prompt.join(' ').trim()
  return {
    ...(resume === undefined ? {} : { resume }),
    ...(joined === '' ? {} : { prompt: joined }),
    ...(output === undefined ? {} : { output }),
  }
}

function tuiCommand(): Command {
  return new Command()
    .name('gavin-harness')
    .description('Start an interactive Gavin Harness terminal session.')
    .helpOption('-h, --help', 'show this help')
    .option('--resume <session>', 'resume a persisted session')
    .option('--json', 'run one prompt and print one JSON result')
    .option('--jsonl', 'run one prompt and stream JSON Lines events')
    .argument('[prompt...]', 'optional first prompt')
    .addHelpText('after', `
Examples:
  gavin-harness
  gavin-harness "inspect this repository"
  gavin-harness --resume session-123
  gavin-harness --json "summarize this repository"
`)
}

export function apply(ctx: Context): void {
  const program = tuiCommand()
  program.action(() => {
    try {
      const options = program.opts<{ resume?: string; json?: boolean; jsonl?: boolean }>()
      ctx.provide(TUI_STARTUP_SERVICE, parseTuiStartup([
        ...(options.resume === undefined
          ? []
          : ['--resume', options.resume]),
        ...(options.json === true ? ['--json'] : []),
        ...(options.jsonl === true ? ['--jsonl'] : []),
        ...program.args,
      ]))
    } catch (error) {
      program.error(`error: ${error instanceof Error ? error.message : String(error)}`)
    }
  })
  parseCmdline(ctx, program)
}
