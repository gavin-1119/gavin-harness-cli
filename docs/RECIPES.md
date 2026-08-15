# YAML recipes

Recipes turn a repeated task into an ordered set of Agent prompts and validation gates. They are intentionally small and readable;
they do not replace DeepSeek Harness Skills or its workflow engine.

## Search order

Recipes are loaded from:

1. Package built-ins in `recipes/`.
2. Profile recipes in `$DSH_HOME/profiles/gavin-harness/recipes/`.
3. Project recipes in `.gavin-harness/recipes/`.

Later locations override earlier recipes with the same `id`. Use `/recipe show <id>` to verify the effective source.

## Schema

```yaml
version: 1
id: focused-fix
name: Focused fix
description: Inspect, implement, and verify one narrow change.
stopOnValidationFailure: true
steps:
  - name: inspect
    prompt: |
      Inspect {{cwd}} for this request: {{input}}
      Explain the relevant implementation before editing.
  - name: implement
    prompt: |
      Implement the request using the existing patterns.
    validate: [typecheck, test]
```

Each file must contain 1–20 steps. `{{cwd}}` expands to the active workspace and `{{input}}` to the text following the recipe id.
Validation names refer to project checks; `all` selects every available check.

## Run and inspect

```text
/recipes
/recipe show focused-fix
/recipe focused-fix fix the empty search result
```

Steps run sequentially. After a failed validation gate, the recipe sends one repair prompt, re-runs the checks, and stops if failures
remain and `stopOnValidationFailure` is true.

Built-ins cover review, implementation, and release readiness. The `examples/recipes/custom.yaml` file is a copyable starting point.
Recipes are executable project instructions sent to the model, so review recipes from untrusted repositories before running them.
