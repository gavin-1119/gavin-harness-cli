# Contributing

## Development setup

Use Node.js `>=22.12.0`, Git, and pnpm `11.19.0` (Corepack is recommended).

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm verify
```

`pnpm verify` runs type checking, Oxlint, the privacy scan, all Vitest suites, and the production TypeScript build. Add focused tests
for behavioral changes and run `pnpm pack` when changing package contents or entry points.

## Architecture rules

- Terminal adapters call public DeepSeek Harness services. Do not write directly to DSH session storage or duplicate its agent logic.
- Keep UI work in `src/components`, reusable domain features in their own modules, and runtime wiring in `src/index.ts`.
- Keep model and MCP secrets out of configuration files, test fixtures, screenshots, and error snapshots.
- Use atomic writes for user configuration and preserve existing manual profile patch content.
- Treat checkpoint restore, policy changes, validation commands, and MCP edits as security-sensitive behavior.
- Update the English and Chinese user documentation when changing a public command or configuration schema.

## Pull requests

Keep changes focused, describe the user-visible behavior and validation performed, and do not commit real home paths, credentials,
session identifiers, or personal terminal screenshots. CI must pass on Linux, macOS, and Windows before release.
