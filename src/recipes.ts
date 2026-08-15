import { readdir, readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'
import { projectStateDirectory } from './project-config.js'

export interface RecipeStep {
  readonly name: string
  readonly prompt: string
  readonly validate: readonly string[]
}

export interface HarnessRecipe {
  readonly version: 1
  readonly id: string
  readonly name: string
  readonly description: string
  readonly source: string
  readonly stopOnValidationFailure: boolean
  readonly steps: readonly RecipeStep[]
}

function packageRoot(): string {
  return dirname(dirname(fileURLToPath(import.meta.url)))
}

function normalizeRecipe(value: unknown, source: string): HarnessRecipe {
  if (value === null || typeof value !== 'object') throw new Error(`Recipe must be an object: ${source}`)
  const record = value as Record<string, unknown>
  if (record.version !== 1) throw new Error(`Recipe version must be 1: ${source}`)
  if (typeof record.id !== 'string' || !/^[a-z][a-z0-9_-]{0,47}$/.test(record.id)) {
    throw new Error(`Recipe id must match [a-z][a-z0-9_-]{0,47}: ${source}`)
  }
  if (!Array.isArray(record.steps) || record.steps.length === 0 || record.steps.length > 20) {
    throw new Error(`Recipe must contain 1-20 steps: ${source}`)
  }
  const steps = record.steps.map((value, index): RecipeStep => {
    if (value === null || typeof value !== 'object') throw new Error(`Invalid recipe step ${index + 1}: ${source}`)
    const step = value as Record<string, unknown>
    if (typeof step.prompt !== 'string' || step.prompt.trim() === '') {
      throw new Error(`Recipe step ${index + 1} has no prompt: ${source}`)
    }
    const name = typeof step.name === 'string' && step.name.trim() !== '' ? step.name.trim() : `step-${index + 1}`
    const validate = Array.isArray(step.validate)
      ? step.validate.filter((item): item is string => typeof item === 'string' && /^[a-z][a-z0-9_-]{0,31}$/.test(item))
      : []
    return { name, prompt: step.prompt, validate }
  })
  return {
    version: 1,
    id: record.id,
    name: typeof record.name === 'string' && record.name.trim() !== '' ? record.name.trim() : record.id,
    description: typeof record.description === 'string' ? record.description.trim() : '',
    source,
    stopOnValidationFailure: record.stopOnValidationFailure !== false,
    steps,
  }
}

async function recipeFiles(directory: string): Promise<readonly string[]> {
  try {
    return (await readdir(directory, { withFileTypes: true }))
      .filter(entry => entry.isFile() && ['.yaml', '.yml'].includes(extname(entry.name).toLowerCase()))
      .map(entry => join(directory, entry.name))
      .sort()
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
}

async function readRecipe(path: string): Promise<HarnessRecipe> {
  if ((await stat(path)).size > 128 * 1024) throw new Error(`Recipe exceeds 128 KiB: ${path}`)
  const source = await readFile(path, 'utf8')
  try {
    return normalizeRecipe(parse(source, { maxAliasCount: 20, uniqueKeys: true }), path)
  } catch (error: unknown) {
    if (error instanceof Error && error.message.includes(path)) throw error
    throw new Error(`Invalid recipe ${path}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export class RecipeRegistry {
  readonly directories: readonly string[]

  constructor(cwd: string, dshHome = process.env.DSH_HOME ?? join(homedir(), '.dsh'), root = packageRoot()) {
    this.directories = [
      join(root, 'recipes'),
      join(dshHome, 'profiles', 'gavin-harness', 'recipes'),
      join(projectStateDirectory(cwd), 'recipes'),
    ]
  }

  async list(): Promise<readonly HarnessRecipe[]> {
    const recipes = new Map<string, HarnessRecipe>()
    for (const directory of this.directories) {
      for (const path of await recipeFiles(directory)) {
        const recipe = await readRecipe(path)
        recipes.set(recipe.id, recipe)
      }
    }
    return [...recipes.values()].sort((left, right) => left.id.localeCompare(right.id))
  }

  async get(id: string): Promise<HarnessRecipe | undefined> {
    return (await this.list()).find(recipe => recipe.id === id)
  }
}

export function renderRecipePrompt(step: RecipeStep, cwd: string, input: string): string {
  return step.prompt
    .replaceAll('{{cwd}}', cwd)
    .replaceAll('{{input}}', input)
}

export function formatRecipeList(recipes: readonly HarnessRecipe[]): string {
  if (recipes.length === 0) return 'No recipes found.'
  return recipes.map(recipe => `${recipe.id}  ${recipe.name}${recipe.description === '' ? '' : ` — ${recipe.description}`}`).join('\n')
}

export function formatRecipe(recipe: HarnessRecipe): string {
  return [
    `${recipe.id} — ${recipe.name}`,
    recipe.description,
    `source: ${recipe.source}`,
    `stop on validation failure: ${recipe.stopOnValidationFailure}`,
    'steps:',
    ...recipe.steps.map((step, index) => `  ${index + 1}. ${step.name}${step.validate.length === 0 ? '' : `  validate=${step.validate.join(',')}`}`),
  ].filter(Boolean).join('\n')
}
