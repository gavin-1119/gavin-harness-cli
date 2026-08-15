/** Interactive terminal driver over the same core Agent composition as Web. */
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { basename, extname, isAbsolute, resolve as resolvePath } from 'node:path'
import { createInterface } from 'node:readline/promises'
import type { Context } from '@deepseek-ai/cordis'
import { installModelSelection, type Agent, type AgentHandle, type ModelSelectionRef } from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-agent-default-model'
import type { ImageAttachmentRef, ImageMediaType } from '@deepseek-ai/dsh-attachment'
import type { CommandDescriptor, CommandResult } from '@deepseek-ai/dsh-commands'
import type PluginInventoryGateway from '@deepseek-ai/dsh-host-plugin-inventory'
import { JobId, type JobSnapshot } from '@deepseek-ai/dsh-jobs'
import { createUserMessage, type ContentBlock } from '@deepseek-ai/dsh-llm'
import { scopeOf } from '@deepseek-ai/dsh-scope'
import { SessionId, type SessionEvent } from '@deepseek-ai/dsh-session'
import type {} from '@deepseek-ai/dsh-session-persistence'
import type {} from '@deepseek-ai/dsh-session-title'
import { isUserInvocable } from '@deepseek-ai/dsh-skill'
import type {} from '@deepseek-ai/dsh-settings'
import type {} from '@deepseek-ai/dsh-subagent'
import type {} from '@deepseek-ai/dsh-workspace'
import type { ApprovalOutcome } from '@deepseek-ai/dsh-user-approval'
import { UserQuestionError, type AskUserQuestionRequest } from '@deepseek-ai/dsh-user-questions'
import type {} from '@deepseek-ai/cordis-plugin-loader'
import type {} from '@deepseek-ai/dsh-cmdline'
import { PRODUCT_NAME } from './brand.js'
import { CheckpointManager, formatCheckpointList } from './checkpoints.js'
import { TuiController, type TuiDecisionHandlers, type TuiServices } from './controller.js'
import type { LocalCommandDefinition, TranscriptNode } from './controller-types.js'
import { runInkMode } from './ink-mode.js'
import { runLineMode, type TerminalIo } from './line-mode.js'
import { runMachineMode } from './machine-mode.js'
import {
  formatManagedMcp, McpManager, parseHeaderEnv, type LoaderLike, type ManagedMcpServer,
} from './mcp-manager.js'
import { exportSessionArchive } from './export-session.js'
import { formatPermissionPolicy, PermissionPolicyStore, type PolicyAction } from './permission-policy.js'
import { initializeProject } from './project-init.js'
import { loadProjectConfig, projectConfigPath, updateProjectConfig, type HarnessProjectConfig } from './project-config.js'
import { buildRepoMap } from './repo-map.js'
import { formatRecipe, formatRecipeList, RecipeRegistry, renderRecipePrompt } from './recipes.js'
import type { TuiStartupValues } from './startup.js'
import { presentSessionEvent, type ToolCallPresentation } from './event-presenter.js'
import { answerQuestions, parseTerminalInput, renderSessionEvent } from './terminal-ui.js'
import { formatValidationResults, runValidation } from './validation.js'
import {
  credentialsOperation, doctorOperation, messageFeedbackOperation, modelReadinessNotice,
  modelsOperation, sessionSearchOperation, settingsOperation,
  type CredentialsLike, type MessageFeedbackLike, type PluginInventoryLike, type SettingsLike,
} from './operations.js'

export const name = 'tui-runner'
export const inject = [
  'agentDefaultModel',
  'agents',
  'attachments',
  'agentPresets',
  'credentials',
  'jobs',
  'llm',
  'messageFeedback',
  'permissionPresets',
  'pluginInventory',
  'sessions',
  'sessionPersistence',
  'sessionQuery',
  'sessionProjections',
  'sessionTitle',
  'settings',
  'subagents',
  'userQuestions',
  'workspaceRegistry',
]

export const TERMINAL_COMMANDS = [
  { name: 'attach', description: 'Attach an image to the next prompt', source: 'terminal', hint: '<path>' },
  { name: 'checkpoint', description: 'Create a safe workspace checkpoint', source: 'terminal', hint: '[label]' },
  { name: 'checkpoints', description: 'List workspace checkpoints', source: 'terminal' },
  { name: 'config', description: 'Show the effective project configuration', source: 'terminal' },
  { name: 'credentials', description: 'Inspect or update credential references', source: 'terminal', hint: '<status|set|unset> …' },
  { name: 'doctor', description: 'Check model, credential, and MCP readiness', source: 'terminal' },
  { name: 'exit', description: 'Quit the terminal session', source: 'terminal' },
  { name: 'export', description: 'Export this session and descendants as ZIP', source: 'terminal', hint: '[path]' },
  { name: 'help', description: 'Show terminal commands', source: 'terminal' },
  { name: 'init', description: 'Create project configuration, policy, and recipe examples', source: 'terminal' },
  { name: 'job-kill', description: 'Stop a background job', source: 'terminal', hint: '<job-id>' },
  { name: 'job-read', description: 'Read background job output', source: 'terminal', hint: '<job-id>' },
  { name: 'jobs', description: 'List background jobs', source: 'terminal' },
  { name: 'map', description: 'Build or configure the repository map', source: 'terminal', hint: '[query|inject on|off]' },
  { name: 'mcp', description: 'List, add, remove, test, or reload MCP clients', source: 'terminal', hint: '[list|add|remove|test|reload] …' },
  { name: 'model', description: 'Show or switch this session model', source: 'terminal', hint: '[provider model]' },
  { name: 'models', description: 'List active model providers and models', source: 'terminal' },
  { name: 'message-feedback', description: 'List or change assistant-message feedback', source: 'terminal', hint: '[list|put|delete] …' },
  { name: 'new', description: 'Start a new persisted session', source: 'terminal' },
  { name: 'plugins', description: 'List loaded Harness plugins', source: 'terminal' },
  { name: 'policy', description: 'Inspect or edit granular approval rules', source: 'terminal', hint: '[default|add|remove] …' },
  { name: 'preset', description: 'Start a new session with an agent preset', source: 'terminal', hint: '<preset-id>' },
  { name: 'presets', description: 'List available agent presets', source: 'terminal' },
  { name: 'rename', description: 'Rename the active session', source: 'terminal', hint: '<title>' },
  { name: 'recipe', description: 'Show or run a reusable recipe', source: 'terminal', hint: '<id> [input]' },
  { name: 'recipes', description: 'List reusable recipes', source: 'terminal' },
  { name: 'restore', description: 'Restore a workspace checkpoint into a new session', source: 'terminal', hint: '<checkpoint-id>' },
  { name: 'resume', description: 'Resume a persisted session', source: 'terminal', hint: '<session-id>' },
  { name: 'sessions', description: 'List or full-text search persisted sessions', source: 'terminal', hint: '[query]' },
  { name: 'settings', description: 'Inspect or edit redacted Harness settings', source: 'terminal', hint: '[show|set|unset] …' },
  { name: 'skills', description: 'List user-invocable skills', source: 'terminal' },
  { name: 'subagents', description: 'List subagent providers', source: 'terminal' },
  { name: 'stats', description: 'Show whole-session usage and timing statistics', source: 'terminal' },
  { name: 'trajectory', description: 'Show the durable session event trajectory', source: 'terminal' },
  { name: 'validate', description: 'Run configured or detected validation checks', source: 'terminal', hint: '[check …]' },
  { name: 'workspace', description: 'Start a session in another workspace', source: 'terminal', hint: '<path>' },
] as const satisfies readonly LocalCommandDefinition[]

type TerminalCommandName = (typeof TERMINAL_COMMANDS)[number]['name']

const HELP = [
  'Terminal commands:',
  '  /new                 start a new persisted session',
  '  /sessions            list persisted sessions',
  '  /resume <id>          resume a persisted session',
  '  /rename <title>       rename the active session',
  '  /model [provider id]  show or switch the model for this session',
  '  /models               list model providers and advertised models',
  '  /credentials …        inspect, set, or unset a credential reference',
  '  /doctor               check model, credential, and MCP readiness',
  '  /init                 create .gavin-harness project configuration',
  '  /config               show effective project configuration',
  '  /checkpoint [label]   create a shadow-Git workspace snapshot',
  '  /checkpoints          list restorable snapshots',
  '  /restore <id>         restore files and continue in a fresh session',
  '  /map [query]          show a symbol-oriented repository map',
  '  /map inject on|off    control first-prompt map injection',
  '  /validate [checks]    run lint, typecheck, test, or configured checks',
  '  /policy …             inspect or edit granular approval rules',
  '  /recipes              list reusable YAML recipes',
  '  /recipe <id> [input]  run a recipe',
  '  /presets              list available agent presets',
  '  /preset <id>          start a new session with a preset',
  '  /workspace <path>     start a session in another workspace',
  '  /attach <image>       attach an image to the next prompt',
  '  /jobs                 list background jobs',
  '  /mcp …                list, add, remove, test, or reload MCP clients',
  '  /job-read <id>        read background job output',
  '  /job-kill <id>        stop a background job',
  '  /skills               list user-invocable skills',
  '  /subagents            list subagent providers',
  '  /stats                show session usage and timing statistics',
  '  /trajectory           show durable session event types',
  '  /settings …           show or mutate settings through the settings service',
  '  /message-feedback …  list or change feedback for assistant messages',
  '  /plugins              list loaded plugins',
  '  /export [path]        export the session tree and images as ZIP',
  '  /exit                 quit',
  'Harness commands and user-invocable skills are discovered dynamically with /.',
  'Ctrl-C cancels a running turn; press it while idle to quit.',
].join('\n')

function processIo(): TerminalIo {
  let readline: ReturnType<typeof createInterface> | undefined
  const terminal = (): ReturnType<typeof createInterface> => {
    readline ??= createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdout.isTTY })
    return readline
  }
  return {
    write: text => void process.stdout.write(text),
    error: text => void process.stderr.write(text),
    read: async (prompt) => {
      try {
        return await terminal().question(prompt)
      } catch {
        return undefined
      }
    },
    onInterrupt: listener => void terminal().on('SIGINT', listener),
    close: () => { readline?.close() },
  }
}

export const internals: {
  createIo(): TerminalIo
  isInteractive(): boolean
  runInk(controller: TuiController, startup: TuiStartupValues): Promise<void>
} = {
  createIo: processIo,
  isInteractive: () => process.stdin.isTTY && process.stdout.isTTY,
  runInk: runInkMode,
}

export function restoredModelSelection(
  session: Pick<Agent['session'], 'requestHeader'>,
  fallback: NonNullable<ModelSelectionRef['current']>,
): NonNullable<ModelSelectionRef['current']> {
  const logged = session.requestHeader()?.config
  return logged === undefined ? fallback : {
    provider: logged.provider,
    model: logged.model,
    ...(logged.reasoningEffort === undefined ? {} : { reasoningEffort: logged.reasoningEffort }),
  }
}

function modelSetup(ctx: Context): { ref: ModelSelectionRef; setup(agentCtx: Context): void } {
  let agent: Agent | undefined
  let picked: ModelSelectionRef['current']
  const ref: ModelSelectionRef = {
    get current() {
      if (picked !== undefined) return picked
      const fallback = ctx.agentDefaultModel.currentSelection()
      return agent === undefined ? fallback : restoredModelSelection(agent.session, fallback)
    },
    set current(next) { picked = next },
    assembled: undefined,
  }
  return {
    ref,
    setup: (agentCtx) => {
      if (agentCtx.agent === undefined) throw new Error('tui-runner: agent setup has no scoped agent')
      agent = agentCtx.agent
      installModelSelection(agentCtx, ref)
    },
  }
}

function line(io: TerminalIo, text = ''): void {
  io.write(text + '\n')
}

function commandArguments(input: string): string[] {
  const values: string[] = []
  let current = ''
  let quote: '"' | "'" | undefined
  let escaping = false
  const push = (): void => {
    if (current !== '') values.push(current)
    current = ''
  }
  for (const character of input) {
    if (escaping) {
      current += character
      escaping = false
      continue
    }
    if (character === '\\' && quote !== "'") {
      escaping = true
      continue
    }
    if (quote !== undefined) {
      if (character === quote) quote = undefined
      else current += character
      continue
    }
    if (character === '"' || character === "'") {
      quote = character
      continue
    }
    if (/\s/.test(character)) push()
    else current += character
  }
  if (escaping) current += '\\'
  if (quote !== undefined) throw new Error('Unterminated quoted argument.')
  push()
  return values
}

interface AgentPresetsLike {
  readonly defaultId: string
  list(): Promise<readonly { readonly id: string; readonly trust: string; readonly broken?: string }[]>
  resolve(id?: string): Promise<{ readonly id: string }>
  mount(agentCtx: Context, id?: string): Promise<{ readonly id: string }>
  read(id: string): Promise<string>
  copy(from: string, id: string, name?: string): Promise<void>
  remove(id: string): Promise<void>
}

interface SessionProjectionsLike {
  snapshot(session: Agent['session']): { readonly values: Record<string, unknown> }
}

interface PermissionPresetsLike {
  current(events: readonly SessionEvent[]): string
}

interface ToolRuntimeLike {
  get(name: string, scope: unknown): {
    presentCall?(args: unknown): {
      readonly card: string
      readonly title?: string
      readonly kind?: string
      readonly rawInput?: unknown
      readonly locations?: readonly { readonly path: string }[]
    } | undefined
  } | undefined
}

class HarnessTerminalServices implements TuiServices {
  private handle: AgentHandle | undefined
  private streaming = false
  private selection: ModelSelectionRef | undefined
  private skillCommands: readonly LocalCommandDefinition[] = []
  private hooksInstalled = false
  private readonly eventListeners = new Set<(event: SessionEvent) => void>()
  private decisions: TuiDecisionHandlers | undefined
  private pendingImages: ImageAttachmentRef[] = []
  private presetId: string | undefined
  private projectConfig: HarnessProjectConfig | undefined
  private checkpoints: CheckpointManager | undefined
  private activeCheckpointId: string | undefined
  private checkpointWarning: string | undefined
  private permissionPolicy: PermissionPolicyStore | undefined
  private recipes: RecipeRegistry | undefined
  private mcp: McpManager | undefined
  private repoMapInjected = false

  constructor(
    private readonly ctx: Context,
    private readonly io: TerminalIo,
    private readonly lineOutput: boolean,
    private readonly machineMode = false,
  ) {}

  private get agent(): Agent {
    if (this.handle === undefined) throw new Error('terminal session is not open')
    return this.handle.agent
  }

  async start(resume?: string): Promise<void> {
    await this.ctx.get('loader')?.await()
    this.mcp = new McpManager(this.ctx.get('loader') as unknown as LoaderLike)
    this.installRuntimeHooks()
    await this.open(resume)
    if (this.lineOutput) line(this.io, `${PRODUCT_NAME} terminal. Type /help for commands.`)
  }

  async startupNotice(): Promise<string | undefined> {
    return await modelReadinessNotice(
      this.ctx.get('credentials') as CredentialsLike,
      this.selection?.current ?? {},
    )
  }

  listCommands(): readonly CommandDescriptor[] {
    if (this.handle === undefined) return []
    const runtime = this.agent.ctx.get('commands') ?? this.ctx.get('commands')
    return runtime?.list(this.agent) ?? []
  }

  listSkills(): readonly LocalCommandDefinition[] {
    return this.skillCommands
  }

  listTerminalCommands(): readonly LocalCommandDefinition[] {
    return TERMINAL_COMMANDS
  }

  events(): readonly SessionEvent[] {
    return this.handle === undefined ? [] : this.agent.session.events
  }

  subscribeEvents(listener: (event: SessionEvent) => void): () => void {
    this.eventListeners.add(listener)
    return () => { this.eventListeners.delete(listener) }
  }

  subscribeCatalog(listener: () => void): () => void {
    const dispose = this.ctx.on('commands/change', listener)
    return () => { dispose() }
  }

  connectDecisions(handlers: TuiDecisionHandlers): () => void {
    if (!this.lineOutput && !this.machineMode) this.decisions = handlers
    return () => { this.decisions = undefined }
  }

  presentEvent(nodes: readonly TranscriptNode[], event: SessionEvent): readonly TranscriptNode[] {
    return presentSessionEvent(nodes, event, (name, argumentsJson) => this.presentToolCall(name, argumentsJson))
  }

  details(): {
    cwd: string
    sessionId?: string
    provider?: string
    model?: string
    permission: string
  } {
    const selected = this.selection?.current
    const permissionPresets = this.ctx.get('permissionPresets') as PermissionPresetsLike
    return {
      cwd: this.handle?.agent.session.header.cwd ?? process.cwd(),
      ...(this.handle === undefined ? {} : { sessionId: this.agent.id }),
      ...(selected === undefined ? {} : { provider: selected.provider, model: selected.model }),
      permission: this.handle === undefined ? 'loading' : permissionPresets.current(this.agent.session.events),
    }
  }

  async executeCommand(command: string, signal: AbortSignal): Promise<CommandResult | undefined> {
    const runtime = this.agent.ctx.get('commands') ?? this.ctx.get('commands')
    if (runtime === undefined) return undefined
    const execution = await runtime.execute(this.agent, command, signal)
    await this.ctx.sessions.flush(this.agent.session)
    return execution?.result
  }

  async executeTerminalCommand(line: string): Promise<string | undefined> {
    const invocation = /^\/([^\s]+)(?:\s+([\s\S]*))?$/.exec(line)
    const command = TERMINAL_COMMANDS.find(candidate => candidate.name === invocation?.[1])
    if (command === undefined) return undefined
    const args = invocation?.[2]?.trim() ?? ''
    const parsed = parseTerminalInput(line)
    const name: TerminalCommandName = command.name
    switch (name) {
      case 'attach': return await this.attachImage(args)
      case 'checkpoint': return this.checkpointCommand(args)
      case 'checkpoints': return formatCheckpointList(this.checkpoints?.list() ?? [])
      case 'config': return `${projectConfigPath(this.agent.session.header.cwd ?? process.cwd())}\n${JSON.stringify(await loadProjectConfig(this.agent.session.header.cwd ?? process.cwd()), null, 2)}`
      case 'credentials': return await credentialsOperation(this.ctx.get('credentials') as CredentialsLike, args)
      case 'doctor': return await doctorOperation(
        this.ctx.get('credentials') as CredentialsLike,
        this.selection?.current ?? {},
        this.ctx.get('pluginInventory') as PluginInventoryLike | undefined,
      )
      case 'exit': return undefined
      case 'export': return `Exported ${await exportSessionArchive(this.ctx, this.agent, args)}`
      case 'help': return HELP
      case 'init': return await this.initCommand()
      case 'job-kill': {
        if (args === '') return 'Usage: /job-kill <job-id>'
        return `Job ${args}: ${this.ctx.jobs.kill(JobId(args), this.agent, 'stopped from gavin-harness')}`
      }
      case 'job-read': {
        if (args === '') return 'Usage: /job-read <job-id>'
        const result = this.ctx.jobs.read(JobId(args), this.agent)
        return `${result.text}\n${this.formatJob(result.snapshot)}`.trim()
      }
      case 'jobs': return this.jobsText()
      case 'map': return await this.mapCommand(args)
      case 'mcp': return await this.mcpCommand(args)
      case 'model': {
        if (parsed.kind !== 'model') throw new Error('invalid /model invocation')
        return await this.modelCommand(parsed.provider, parsed.model)
      }
      case 'models': return await modelsOperation(this.ctx.llm)
      case 'message-feedback': return await messageFeedbackOperation(
        this.ctx.get('messageFeedback') as MessageFeedbackLike,
        this.agent.id,
        args,
        this.agent.session.events.flatMap(event => event.type === 'assistant/message' ? [String(event.data.message.id)] : []),
      )
      case 'new': {
        await this.open(undefined, this.agent.session.header.cwd ?? process.cwd())
        return undefined
      }
      case 'plugins': {
        const inventory = this.ctx.get('pluginInventory') as PluginInventoryGateway | undefined
        return inventory === undefined ? 'Plugin inventory is not mounted.' : JSON.stringify(inventory.list(), null, 2)
      }
      case 'policy': return await this.policyCommand(args)
      case 'preset': {
        if (args === '') return 'Usage: /preset <preset-id>'
        await this.open(undefined, this.agent.session.header.cwd ?? process.cwd(), args)
        return `Agent preset: ${this.presetId}`
      }
      case 'presets': return await this.presetsCommand(args)
      case 'rename': {
        if (parsed.kind !== 'rename' || parsed.title === '') return 'Usage: /rename <title>'
        const renamed = this.ctx.sessionTitle.rename(this.agent.session, parsed.title)
        await this.ctx.sessions.flush(this.agent.session)
        return `Session title: ${renamed.title}`
      }
      case 'recipe': return await this.recipeCommand(args)
      case 'recipes': return formatRecipeList(await this.recipeRegistry().list())
      case 'restore': return await this.restoreCommand(args)
      case 'resume': {
        if (parsed.kind !== 'resume' || parsed.sessionId === '') return 'Usage: /resume <session-id>'
        await this.open(parsed.sessionId)
        return undefined
      }
      case 'sessions': return args === '' ? await this.sessionsText() : await sessionSearchOperation(this.ctx.sessionQuery, args)
      case 'settings': return await settingsOperation(this.ctx.settings as unknown as SettingsLike, args)
      case 'skills': return this.skillCommands.length === 0
        ? 'No user-invocable skills.'
        : this.skillCommands.map(skill => `/${skill.name}  ${skill.description}`).join('\n')
      case 'subagents': {
        const providers = this.ctx.subagents.list()
        const children = await this.ctx.subagents.listChildren(this.agent.id)
        const providerText = providers.length === 0 ? 'Providers: none' : `Providers: ${providers.join(', ')}`
        const childText = children.length === 0
          ? 'Children: none'
          : ['Children:', ...children.map((child) => child.kind === 'diagnostic'
            ? `- ${child.id}  diagnostic/${child.reason}`
            : `- ${child.label ?? child.id}  ${child.mode}/${child.activity}  ${child.id}`)].join('\n')
        return `${providerText}\n${childText}`
      }
      case 'stats': {
        const projections = this.ctx.get('sessionProjections') as SessionProjectionsLike
        const stats = projections.snapshot(this.agent.session).values.sessionStats
        return stats === undefined ? 'Session statistics are not mounted.' : JSON.stringify(stats, null, 2)
      }
      case 'trajectory': return this.agent.session.events.map(event => `${event.seq}\t${event.type}`).join('\n') || 'No session events.'
      case 'validate': return formatValidationResults(await runValidation(
        this.agent.session.header.cwd ?? process.cwd(),
        (await loadProjectConfig(this.agent.session.header.cwd ?? process.cwd())).validation.checks,
        commandArguments(args),
      ))
      case 'workspace': {
        if (parsed.kind !== 'workspace' || parsed.path === '') return 'Usage: /workspace <path>'
        const workspace = await this.ctx.workspaceRegistry.create(parsed.path)
        await this.open(undefined, workspace.path)
        await workspace.attachSession(this.agent.id)
        return `Workspace: ${workspace.path}`
      }
      default: {
        const exhaustive: never = name
        return exhaustive
      }
    }
  }

  async prompt(text: string): Promise<void | string> {
    if (text === '') return
    const cwd = this.agent.session.header.cwd ?? process.cwd()
    this.projectConfig = await loadProjectConfig(cwd)
    this.activeCheckpointId = undefined
    this.checkpointWarning = undefined
    let submitted = text
    if (this.projectConfig.repoMap.autoInject && !this.repoMapInjected) {
      const map = await buildRepoMap(cwd, text, { maxChars: this.projectConfig.repoMap.maxChars })
      submitted = `<repository_map>\n${map}\n</repository_map>\n\n${text}`
      this.repoMapInjected = true
    }
    const content: ContentBlock[] = [
      ...this.pendingImages.map(attachment => ({ type: 'image' as const, attachment })),
      { type: 'text', text: submitted },
    ]
    this.agent.followup(createUserMessage({
      content,
      source: { kind: 'user' },
    }))
    this.pendingImages = []
    await this.agent.whenIdle()
    await this.ctx.sessions.flush(this.agent.session)
    return await this.afterTurnValidation()
  }

  private async afterTurnValidation(): Promise<string | undefined> {
    const notices: string[] = []
    if (this.checkpointWarning !== undefined) notices.push(this.checkpointWarning)
    const checkpointId = this.activeCheckpointId
    if (checkpointId === undefined || this.checkpoints === undefined || this.projectConfig === undefined) {
      return notices.length === 0 ? undefined : notices.join('\n')
    }
    let changed = false
    try {
      changed = this.checkpoints.hasChanges(checkpointId)
    } catch (error: unknown) {
      notices.push(`Checkpoint comparison failed: ${error instanceof Error ? error.message : String(error)}`)
    }
    if (!changed) return notices.length === 0 ? undefined : notices.join('\n')
    notices.push(`Checkpoint: ${checkpointId}`)
    if (!this.projectConfig.validation.afterTurn) return notices.join('\n')
    const cwd = this.agent.session.header.cwd ?? process.cwd()
    let results = await runValidation(cwd, this.projectConfig.validation.checks)
    if (results.some(result => !result.ok) && this.projectConfig.validation.autoRepair) {
      const failure = formatValidationResults(results)
      this.agent.followup(createUserMessage({
        content: [{
          type: 'text',
          text: `Automated validation failed after your edits. Fix the failures and rerun the relevant checks.\n\n${failure}`,
        }],
        source: { kind: 'user' },
      }))
      await this.agent.whenIdle()
      await this.ctx.sessions.flush(this.agent.session)
      results = await runValidation(cwd, this.projectConfig.validation.checks)
      notices.push('Validation after one automatic repair attempt:', formatValidationResults(results))
    } else {
      notices.push('Automated validation:', formatValidationResults(results))
    }
    return notices.join('\n')
  }

  steer(text: string): void {
    if (text === '') return
    const content: ContentBlock[] = [
      ...this.pendingImages.map(attachment => ({ type: 'image' as const, attachment })),
      { type: 'text', text },
    ]
    this.agent.steer(createUserMessage({
      content,
      source: { kind: 'user' },
    }))
    this.pendingImages = []
  }

  cancel(): void {
    if (this.handle?.agent.status === 'running') {
      this.handle.agent.cancel({ kind: 'user' })
      if (this.lineOutput) line(this.io, '\nTurn cancelled.')
    }
  }

  async flush(): Promise<void> {
    if (this.handle !== undefined) await this.ctx.sessions.flush(this.agent.session)
  }

  async dispose(): Promise<void> {
    await this.handle?.dispose()
    this.handle = undefined
  }

  private installRuntimeHooks(): void {
    if (this.hooksInstalled) return
    this.hooksInstalled = true
    this.ctx.on('session/event', (session, event) => {
      if (session.id !== this.handle?.agent.id) return
      if (event.type === 'tool/call' && this.activeCheckpointId === undefined && this.projectConfig?.checkpoints.enabled === true) {
        try {
          const checkpoint = this.checkpoints?.create(
            `Before turn ${event.data.turn} tool ${event.data.name}`,
            String(this.agent.id),
          )
          this.activeCheckpointId = checkpoint?.id
        } catch (error: unknown) {
          this.checkpointWarning = `Automatic checkpoint failed: ${error instanceof Error ? error.message : String(error)}`
        }
      }
      if (this.lineOutput) this.render(event)
      for (const listener of this.eventListeners) listener(event)
    })
    this.ctx.on('approval/request', async (request, next): Promise<ApprovalOutcome> => {
      if (request.agent !== this.handle?.agent) return next()
      const policy = await this.permissionPolicy?.decide(request.toolName, request.reason ?? '')
      if (policy?.action === 'allow') return 'allowed-once'
      if (policy?.action === 'deny') return 'rejected'
      if (this.decisions !== undefined) {
        return await this.decisions.approval({
          toolName: request.toolName,
          ...(request.reason === undefined ? {} : { reason: request.reason }),
        })
      }
      if (this.machineMode) return 'rejected'
      const reason = request.reason === undefined ? '' : `\n${request.reason}`
      const answer = await this.io.read(`\nAllow ${request.toolName}?${reason}\n[y/N] `)
      return answer?.trim().toLowerCase() === 'y' ? 'allowed-once' : 'rejected'
    })
    const disposeQuestions = this.ctx.userQuestions.registerProvider({
      ask: async (request: AskUserQuestionRequest) => {
        if (request.agent !== this.handle?.agent) {
          throw new UserQuestionError('terminal can answer only its active session', 'SESSION_NOT_ACTIVE')
        }
        if (this.machineMode) {
          throw new UserQuestionError(
            'machine mode cannot answer interactive user questions',
            'MACHINE_MODE_INTERACTION_UNAVAILABLE',
          )
        }
        if (this.decisions !== undefined) return await this.decisions.questions(request.questions)
        return answerQuestions(request.questions, prompt => this.io.read(`\n${prompt}`))
      },
    })
    this.ctx.effect(() => disposeQuestions, 'tui: user-questions provider')
  }

  private async open(resume?: string, cwd = process.cwd(), requestedPreset?: string): Promise<void> {
    const model = modelSetup(this.ctx)
    const presets = this.ctx.get('agentPresets') as AgentPresetsLike
    const resumeMeta = resume === undefined
      ? undefined
      : (await this.ctx.sessionPersistence.inspect(SessionId(resume))).meta as { agentPreset?: string }
    const resolvedPreset = await presets.resolve(requestedPreset ?? resumeMeta?.agentPreset)
    const setup = async (agentCtx: Context): Promise<void> => {
      model.setup(agentCtx)
      await presets.mount(agentCtx, resolvedPreset.id)
    }
    const nextHandle = resume === undefined
      ? await this.ctx.agents.create({
        sessionId: SessionId(`session-${randomUUID()}`),
        meta: { cwd, agentPreset: resolvedPreset.id },
        agentOptions: this.ctx.agentDefaultModel.currentSelection(),
        setup,
      })
      : await this.ctx.agents.resume({
        resumeSessionId: SessionId(resume),
        agentOptions: this.ctx.agentDefaultModel.currentSelection(),
        setup,
      })
    await nextHandle.agent.whenIdle()
    await this.handle?.dispose()
    this.handle = nextHandle
    this.selection = model.ref
    this.presetId = resolvedPreset.id
    this.pendingImages = []
    const activeCwd = this.agent.session.header.cwd ?? cwd
    this.projectConfig = await loadProjectConfig(activeCwd)
    this.checkpoints = new CheckpointManager(activeCwd, this.projectConfig.checkpoints.maxEntries)
    this.permissionPolicy = new PermissionPolicyStore(activeCwd)
    this.recipes = new RecipeRegistry(activeCwd)
    this.activeCheckpointId = undefined
    this.checkpointWarning = undefined
    this.repoMapInjected = false
    await this.refreshSkills()
    if (resume !== undefined) {
      if (this.lineOutput) {
        line(this.io, `Resumed ${this.agent.id}`)
        for (const event of this.agent.session.events) this.render(event, true)
      }
    } else if (this.lineOutput) {
      line(this.io, `Session ${this.agent.id}`)
    }
  }

  private async refreshSkills(): Promise<void> {
    const registry = this.agent.ctx.get('skills') ?? this.ctx.get('skills')
    if (registry === undefined) {
      this.skillCommands = []
      return
    }
    const skills = await registry.list({
      cwd: this.agent.session.header.cwd ?? process.cwd(),
      scope: scopeOf(this.agent.ctx),
    })
    this.skillCommands = skills.filter(isUserInvocable).map(skill => ({
      name: skill.name,
      description: skill.description,
      source: 'skill',
    }))
  }

  private presentToolCall(name: string, argumentsJson: string): ToolCallPresentation | undefined {
    try {
      const runtime = this.agent.ctx.get('tools') as ToolRuntimeLike | undefined
      const view = runtime?.get(name, scopeOf(this.agent.ctx))?.presentCall?.(JSON.parse(argumentsJson))
      if (view === undefined) return undefined
      const locations = view.locations?.map(location => location.path) ?? []
      const mutatesFiles = view.card === 'diff' || (view.card === 'generic' && view.kind === 'edit')
      const detail = view.rawInput === undefined
        ? undefined
        : typeof view.rawInput === 'string' ? view.rawInput : JSON.stringify(view.rawInput)
      return {
        ...(view.title === undefined ? {} : { title: view.title }),
        ...(detail === undefined ? {} : { detail }),
        ...(mutatesFiles && locations.length > 0 ? { producedPaths: locations } : {}),
      }
    } catch {
      return undefined
    }
  }

  private render(event: SessionEvent, replay = false): void {
    const rendered = renderSessionEvent(event, { replay })
    if (rendered === undefined) {
      if (!replay && event.type === 'turn/end' && this.streaming) {
        line(this.io)
        this.streaming = false
      }
      return
    }
    if (rendered.channel === 'stream') {
      if (!this.streaming) {
        this.io.write('assistant> ')
        this.streaming = true
      }
      this.io.write(rendered.text)
      return
    }
    if (this.streaming) line(this.io)
    this.streaming = false
    line(this.io, rendered.text)
  }

  private async sessionsText(): Promise<string> {
    const sessions = await this.ctx.sessionQuery.listSessions()
    if (sessions.length === 0) return 'No sessions.'
    const titles = await this.ctx.sessionQuery.readTitleSnapshots(sessions.map(session => session.header.id))
    const titleById = new Map(titles.flatMap((result) => {
      if (result.status !== 'fulfilled' || result.value.title === undefined) return []
      return [[String(result.sessionId), result.value.title.title] as const]
    }))
    return sessions.map(({ header }) => {
      const active = header.id === this.agent.id ? '*' : ' '
      const title = titleById.get(String(header.id))
      return `${active} ${header.id}  ${new Date(header.createdAt).toLocaleString()}${title === undefined ? '' : `  ${title}`}  ${header.cwd ?? ''}`.trimEnd()
    }).join('\n')
  }

  private checkpointCommand(label: string): string {
    if (this.checkpoints === undefined) return 'Checkpoint manager is not ready.'
    const checkpoint = this.checkpoints.create(
      label === '' ? 'Manual checkpoint' : label,
      String(this.agent.id),
    )
    return `Checkpoint ${checkpoint.id}\n  ${checkpoint.reason}`
  }

  private async initCommand(): Promise<string> {
    const cwd = this.agent.session.header.cwd ?? process.cwd()
    const result = await initializeProject(cwd)
    this.projectConfig = await loadProjectConfig(cwd)
    this.checkpoints = new CheckpointManager(cwd, this.projectConfig.checkpoints.maxEntries)
    this.permissionPolicy = new PermissionPolicyStore(cwd)
    this.recipes = new RecipeRegistry(cwd)
    return [
      'Gavin Harness project initialized.',
      ...result.created.map(path => `  created: ${path}`),
      ...result.existing.map(path => `  kept existing: ${path}`),
    ].join('\n')
  }

  private async mapCommand(args: string): Promise<string> {
    const cwd = this.agent.session.header.cwd ?? process.cwd()
    const inject = /^inject\s+(on|off)$/.exec(args)
    if (inject !== null) {
      const autoInject = inject[1] === 'on'
      this.projectConfig = await updateProjectConfig(cwd, current => ({
        ...current,
        repoMap: { ...current.repoMap, autoInject },
      }))
      this.repoMapInjected = false
      return `Repository map injection: ${autoInject ? 'on' : 'off'}\n${projectConfigPath(cwd)}`
    }
    const config = await loadProjectConfig(cwd)
    return await buildRepoMap(cwd, args, { maxChars: config.repoMap.maxChars })
  }

  private async mcpCommand(args: string): Promise<string> {
    if (this.mcp === undefined) return 'MCP manager is not ready.'
    const values = commandArguments(args)
    const action = values[0] ?? 'list'
    if (action === 'list' || action === 'status') {
      const configured = formatManagedMcp(await this.mcp.list(), this.mcp.patchPath, this.mcp.storePath)
      const inventory = this.ctx.get('pluginInventory') as PluginInventoryLike | undefined
      const loaded = inventory?.list().entries.filter(entry => entry.moduleName.includes('dsh-mcp-client')) ?? []
      return `${configured}\nLoaded clients:\n${loaded.length === 0
        ? '  (none)'
        : loaded.map(entry => `  ${String(entry.entryId)}  ${entry.enabled ? 'enabled' : 'disabled'}  ${entry.fiberPhase ?? 'inactive'}`).join('\n')}`
    }
    if (action === 'reload') return await this.mcp.reload()
    if (action === 'remove') {
      const serverName = values[1]
      if (serverName === undefined) return 'Usage: /mcp remove <name>'
      return await this.mcp.remove(serverName) ? `Removed MCP server ${serverName}.` : `Unknown managed MCP server: ${serverName}`
    }
    if (action === 'test') {
      const serverName = values[1]
      if (serverName === undefined) return 'Usage: /mcp test <name>'
      return await this.mcp.test(serverName)
    }
    if (action === 'add') {
      const serverName = values[1]
      const transport = values[2]
      if (serverName === undefined || transport === undefined) {
        return 'Usage: /mcp add <name> stdio <command> [args …] | /mcp add <name> http <url> [Header=ENV …]'
      }
      let server: ManagedMcpServer
      if (transport === 'stdio') {
        const executable = values[3]
        if (executable === undefined) return 'Usage: /mcp add <name> stdio <command> [args …]'
        server = { name: serverName, transport: 'stdio', command: executable, args: values.slice(4) }
      } else if (transport === 'http' || transport === 'streamable-http') {
        const url = values[3]
        if (url === undefined) return 'Usage: /mcp add <name> http <url> [Header=ENV …]'
        server = { name: serverName, transport: 'streamable-http', url, headers: parseHeaderEnv(values.slice(4)) }
      } else {
        return `Unsupported MCP transport: ${transport}`
      }
      try {
        const result = await this.mcp.add(server)
        return `${result === 'added' ? 'Added' : 'Updated'} MCP server ${serverName} and reloaded managed clients.`
      } catch (error: unknown) {
        const saved = (await this.mcp.list()).some(candidate => candidate.name === serverName)
        if (!saved) throw error
        return `Saved MCP server ${serverName}, but live reload failed: ${error instanceof Error ? error.message : String(error)}\nRestart gavin-harness after checking the MCP runtime package.`
      }
    }
    return 'Usage: /mcp [list | add <name> <stdio|http> … | remove <name> | test <name> | reload]'
  }

  private async policyCommand(args: string): Promise<string> {
    if (this.permissionPolicy === undefined) return 'Permission policy store is not ready.'
    const values = commandArguments(args)
    if (values.length === 0 || values[0] === 'list') {
      return formatPermissionPolicy(
        await this.permissionPolicy.effective(),
        this.permissionPolicy.projectPath,
        this.permissionPolicy.globalPath,
      )
    }
    if (values[0] === 'default') {
      const action = values[1] as PolicyAction | undefined
      if (action === undefined || !['allow', 'ask', 'deny'].includes(action)) return 'Usage: /policy default <allow|ask|deny>'
      await this.permissionPolicy.setDefault(action)
      return `Project permission default: ${action}`
    }
    if (values[0] === 'add') {
      const action = values[1] as PolicyAction | undefined
      const tool = values[2]
      if (action === undefined || !['allow', 'ask', 'deny'].includes(action) || tool === undefined) {
        return 'Usage: /policy add <allow|ask|deny> <tool-glob> [reason-glob]'
      }
      const rule = await this.permissionPolicy.add(action, tool, values[3])
      return `Added ${rule.id}: ${rule.action} tool=${rule.tool}${rule.reason === undefined ? '' : ` reason=${rule.reason}`}`
    }
    if (values[0] === 'remove') {
      const id = values[1]
      if (id === undefined) return 'Usage: /policy remove <rule-id>'
      return await this.permissionPolicy.remove(id) ? `Removed permission rule ${id}.` : `Unknown project rule: ${id}`
    }
    if (values[0] === 'reload') return formatPermissionPolicy(
      await this.permissionPolicy.effective(),
      this.permissionPolicy.projectPath,
      this.permissionPolicy.globalPath,
    )
    return 'Usage: /policy [list | default <action> | add <action> <tool-glob> [reason-glob] | remove <id> | reload]'
  }

  private recipeRegistry(): RecipeRegistry {
    if (this.recipes === undefined) throw new Error('Recipe registry is not ready.')
    return this.recipes
  }

  private async recipeCommand(args: string): Promise<string> {
    const values = commandArguments(args)
    if (values.length === 0) return 'Usage: /recipe [show] <id> [input]'
    const show = values[0] === 'show'
    const id = show ? values[1] : values[0]
    if (id === undefined) return 'Usage: /recipe show <id>'
    const recipe = await this.recipeRegistry().get(id)
    if (recipe === undefined) return `Unknown recipe: ${id}`
    if (show) return formatRecipe(recipe)
    const input = values.slice(1).join(' ')
    const cwd = this.agent.session.header.cwd ?? process.cwd()
    const config = await loadProjectConfig(cwd)
    const report: string[] = [`Recipe ${recipe.id}: ${recipe.name}`]
    for (const [index, step] of recipe.steps.entries()) {
      report.push(`Step ${index + 1}/${recipe.steps.length}: ${step.name}`)
      const notice = await this.prompt(renderRecipePrompt(step, cwd, input))
      if (notice !== undefined) report.push(notice)
      if (step.validate.length === 0) continue
      const requestedChecks = step.validate.includes('all') ? [] : step.validate
      let results = await runValidation(cwd, config.validation.checks, requestedChecks)
      if (results.some(result => !result.ok)) {
        const failure = formatValidationResults(results)
        const repair = await this.prompt(`Recipe step ${step.name} failed validation. Fix these failures:\n\n${failure}`)
        if (repair !== undefined) report.push(repair)
        results = await runValidation(cwd, config.validation.checks, requestedChecks)
      }
      report.push(formatValidationResults(results))
      if (recipe.stopOnValidationFailure && results.some(result => !result.ok)) {
        report.push(`Recipe stopped after ${step.name}.`)
        break
      }
    }
    return report.join('\n\n')
  }

  private async restoreCommand(id: string): Promise<string> {
    if (id === '') return 'Usage: /restore <checkpoint-id>'
    if (this.checkpoints === undefined) return 'Checkpoint manager is not ready.'
    const cwd = this.agent.session.header.cwd ?? process.cwd()
    const result = this.checkpoints.restore(id, String(this.agent.id))
    await this.open(undefined, cwd)
    return [
      `Restored checkpoint ${result.restored.id}.`,
      `Safety checkpoint: ${result.safetyCheckpoint.id}`,
      'A fresh session was started so the model does not continue with stale file context.',
    ].join('\n')
  }

  private async presetsText(): Promise<string> {
    const presets = this.ctx.get('agentPresets') as AgentPresetsLike
    const rows = await presets.list()
    return rows.length === 0 ? 'No agent presets.' : rows.map(preset => {
      const active = preset.id === this.presetId ? '*' : ' '
      const state = preset.broken === undefined ? preset.trust : `broken: ${preset.broken}`
      return `${active} ${preset.id}  ${state}`
    }).join('\n')
  }

  private async presetsCommand(args: string): Promise<string> {
    const presets = this.ctx.get('agentPresets') as AgentPresetsLike
    if (args === '' || args === 'list') return await this.presetsText()
    const read = /^read\s+(\S+)$/.exec(args)
    if (read !== null) return await presets.read(read[1] as string)
    const copy = /^copy\s+(\S+)\s+(\S+)(?:\s+([\s\S]+))?$/.exec(args)
    if (copy !== null) {
      await presets.copy(copy[1] as string, copy[2] as string, copy[3])
      return `Copied preset ${copy[1]} to ${copy[2]}.`
    }
    const remove = /^remove\s+(\S+)$/.exec(args)
    if (remove !== null) {
      await presets.remove(remove[1] as string)
      return `Removed preset ${remove[1]}.`
    }
    return 'Usage: /presets [list | read <id> | copy <from> <id> [name] | remove <id>]'
  }

  private async modelCommand(provider?: string, model?: string): Promise<string> {
    if (provider === undefined && model === undefined) {
      const selected = this.selection?.current
      return selected === undefined ? 'No model selected.' : `${selected.provider} ${selected.model}`
    }
    if (provider === undefined || model === undefined) return 'Usage: /model <provider> <model>'
    await this.ctx.llm.resolveModelInfo(provider, model)
    if (this.selection !== undefined) this.selection.current = { provider, model }
    return `Model: ${provider} ${model}`
  }

  private jobsText(): string {
    const jobs = this.ctx.jobs.list(this.agent)
    return jobs.length === 0 ? 'No background jobs.' : jobs.map(job => this.formatJob(job)).join('\n')
  }

  private formatJob(job: JobSnapshot): string {
    return `${job.id}  ${job.status}  ${job.label}${job.detail === undefined ? '' : `  ${job.detail}`}`
  }

  private async attachImage(path: string): Promise<string> {
    if (path === '') return 'Usage: /attach <image-path>'
    const mediaTypes: Readonly<Record<string, ImageMediaType>> = {
      '.gif': 'image/gif',
      '.jpeg': 'image/jpeg',
      '.jpg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
    }
    const mediaType = mediaTypes[extname(path).toLowerCase()]
    if (mediaType === undefined) return 'Supported image types: png, jpg, jpeg, webp, gif.'
    const sourcePath = isAbsolute(path) ? path : resolvePath(this.agent.session.header.cwd ?? process.cwd(), path)
    const attachment = await this.ctx.attachments.saveImage({
      data: await readFile(sourcePath),
      mediaType,
      name: basename(sourcePath),
    })
    this.pendingImages.push(attachment)
    return `Attached ${basename(sourcePath)} to the next prompt.`
  }
}

export function apply(ctx: Context, config: TuiStartupValues): void {
  const exit = ctx.get('appExit')
  if (exit === undefined) throw new Error('tui-runner: the launcher must provide ctx.appExit')
  const io = internals.createIo()
  const machine = config.output !== undefined
  const interactive = !machine && internals.isInteractive()
  const controller = new TuiController(new HarnessTerminalServices(ctx, io, !interactive && !machine, machine))
  const running: Promise<void | number> = machine
    ? runMachineMode(controller, io, config)
    : interactive ? internals.runInk(controller, config) : runLineMode(controller, io, config)
  void running.then(
    (code) => { io.close(); exit(typeof code === 'number' ? code : 0) },
    (error: unknown) => {
      io.error(`dsh tui: ${error instanceof Error ? error.message : String(error)}\n`)
      io.close()
      exit(1)
    },
  )
}
