import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { RecipeRegistry, renderRecipePrompt } from '../src/recipes.js'

describe('recipe registry', () => {
  it('loads YAML recipes with project overrides and renders variables', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'gavin-recipe-work-'))
    const dshHome = await mkdtemp(join(tmpdir(), 'gavin-recipe-home-'))
    const packageRoot = await mkdtemp(join(tmpdir(), 'gavin-recipe-package-'))
    await mkdir(join(packageRoot, 'recipes'), { recursive: true })
    await mkdir(join(cwd, '.gavin-harness', 'recipes'), { recursive: true })
    const base = `version: 1
id: review
name: Built-in review
steps:
  - prompt: Review {{cwd}} for {{input}}.
`
    const project = `version: 1
id: review
name: Project review
description: Local override
steps:
  - name: inspect
    prompt: Inspect {{input}} in {{cwd}}.
    validate: [test]
`
    await writeFile(join(packageRoot, 'recipes', 'review.yaml'), base)
    await writeFile(join(cwd, '.gavin-harness', 'recipes', 'review.yaml'), project)
    const recipes = await new RecipeRegistry(cwd, dshHome, packageRoot).list()
    expect(recipes).toHaveLength(1)
    expect(recipes[0]?.name).toBe('Project review')
    expect(renderRecipePrompt(recipes[0]!.steps[0]!, cwd, 'security')).toContain(`security in ${cwd}`)
  })
})
