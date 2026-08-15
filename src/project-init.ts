import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { DEFAULT_PROJECT_CONFIG, projectStateDirectory } from './project-config.js'
import { detectValidationChecks } from './validation.js'

export interface InitResult {
  readonly created: readonly string[]
  readonly existing: readonly string[]
}

async function writeNew(path: string, content: string, result: { created: string[]; existing: string[] }): Promise<void> {
  try {
    await writeFile(path, content, { flag: 'wx', mode: 0o600 })
    result.created.push(path)
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') result.existing.push(path)
    else throw error
  }
}

export async function initializeProject(cwd: string): Promise<InitResult> {
  const root = projectStateDirectory(cwd)
  const recipes = join(root, 'recipes')
  await mkdir(recipes, { recursive: true })
  const result = { created: [] as string[], existing: [] as string[] }
  const checks = await detectValidationChecks(cwd)
  const config = {
    ...DEFAULT_PROJECT_CONFIG,
    repoMap: { ...DEFAULT_PROJECT_CONFIG.repoMap, autoInject: true },
    validation: {
      afterTurn: checks.length > 0,
      autoRepair: checks.length > 0,
      checks,
    },
  }
  await writeNew(join(root, 'config.json'), `${JSON.stringify(config, null, 2)}\n`, result)
  await writeNew(join(root, 'permissions.json'), `${JSON.stringify({
    version: 1,
    default: 'ask',
    rules: [
      { id: 'deny-destructive', tool: '*', reason: '*destructive*', action: 'deny' },
      { id: 'ask-shell', tool: '*bash*', action: 'ask' },
    ],
  }, null, 2)}\n`, result)
  const validationNames = checks.map(check => check.name)
  await writeNew(join(recipes, 'review.yaml'), `version: 1
id: review
name: Repository review
description: Inspect the repository, report risks, and verify the current state.
stopOnValidationFailure: true
steps:
  - name: inspect
    prompt: |
      Review this repository in {{cwd}}. Focus on {{input}}.
      Inspect the existing implementation before proposing changes.
  - name: verify
    prompt: |
      Address the actionable issues from the review, then summarize what changed.
    validate: [${validationNames.join(', ')}]
`, result)
  return result
}
