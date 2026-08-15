# Architecture and extension guide

Gavin Harness is a thin product and safety layer over DeepSeek Harness. It does not reimplement the model loop, session storage,
approval transport, skills, jobs, or subagents.

```text
bin/gavin-harness.js
        │
        ▼
src/launcher.ts ── isolated DSH profile and package bootstrap
        │
        ▼
cordis.patch.yml ── plugin composition
        │
        ▼
src/index.ts ── Harness service wiring and slash commands
        │
        ├── src/controller.ts ── UI-neutral snapshots and actions
        │       ├── src/ink-mode.tsx ── interactive Ink renderer
        │       ├── src/line-mode.ts ── basic terminal fallback
        │       └── src/machine-mode.ts ── JSON/JSONL adapter
        │
        ├── checkpoints.ts / repo-map.ts / validation.ts
        ├── permission-policy.ts / mcp-manager.ts / recipes.ts
        └── project-config.ts / project-init.ts
```

## Profile bootstrap

The executable validates Node and DSH compatibility, creates the `gavin-harness` profile if necessary, installs this package and
`@deepseek-ai/dsh-mcp-client`, then delegates execution to DSH. The isolated profile avoids mutating the default web profile.

## UI boundary

`TuiController` exposes serializable snapshots and action methods. React/Ink components render that state but do not call DSH
storage directly. A desktop, web, or native UI should adapt the controller or the exported domain modules instead of parsing terminal
text.

Brand name, mark, text, and color tokens are centralized in `src/brand.ts`. Detailed component entry points are in `UI_DESIGN.md`.

## Reusable package modules

Typed subpath exports are available for:

```text
gavin-harness-cli/checkpoints
gavin-harness-cli/mcp-manager
gavin-harness-cli/permission-policy
gavin-harness-cli/project-config
gavin-harness-cli/recipes
gavin-harness-cli/repo-map
gavin-harness-cli/validation
gavin-harness-cli/startup
gavin-harness-cli/invariant
```

These modules avoid Ink and can support a different interface. They still assume a trusted local Node.js process and filesystem.

## Change guidance

- New presentation: add an adapter over controller snapshots.
- New reusable local capability: add a focused module and export it as a subpath.
- New Harness operation: integrate through a public service in `src/index.ts` and add it to `src/capability-matrix.ts`.
- New user configuration: version and normalize it, write atomically, document trust boundaries, and include tests.
- New destructive behavior: require an explicit recovery path and add security documentation.

The runtime is pinned to a release-candidate DSH range. Re-test controller events, profile composition, and public service contracts
before widening that range.
