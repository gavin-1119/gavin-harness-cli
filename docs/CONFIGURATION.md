# Project configuration

Run `/init` in a workspace to create `.gavin-harness/config.json`. The schema is versioned and unknown or invalid values fall back
to safe defaults. `/init` detects common validation scripts and never overwrites an existing file.

```json
{
  "version": 1,
  "checkpoints": {
    "enabled": true,
    "maxEntries": 30
  },
  "repoMap": {
    "autoInject": true,
    "maxChars": 6000
  },
  "validation": {
    "afterTurn": true,
    "autoRepair": true,
    "checks": [
      {
        "name": "typecheck",
        "command": "pnpm typecheck",
        "timeoutMs": 120000
      },
      {
        "name": "test",
        "command": "pnpm test",
        "timeoutMs": 300000
      }
    ]
  }
}
```

## Fields

| Field | Default | Meaning |
|---|---:|---|
| `version` | `1` | Configuration schema version. |
| `checkpoints.enabled` | `true` | Create the automatic first-tool checkpoint. Manual checkpoints remain available. |
| `checkpoints.maxEntries` | `30` | Retained entries, from 1 to 200, per workspace. |
| `repoMap.autoInject` | `false` | Attach a bounded repository map to the first prompt in a session. `/init` enables it. |
| `repoMap.maxChars` | `6000` | Map character budget, from 1,000 to 30,000. |
| `validation.afterTurn` | `false` | Run validation after a normal successful agent turn. `/init` enables it when checks are detected. |
| `validation.autoRepair` | `false` | Give the Agent one repair turn after a failed after-turn check, then re-run checks. |
| `validation.checks` | `[]` | Named shell commands. When empty, common project checks are detected. |

Check names must match `[a-z][a-z0-9_-]{0,31}`. Timeouts must be 1,000–900,000 ms. Commands run with the project as their working
directory and `GAVIN_HARNESS_VALIDATION=1` in the environment.

## Auto-detection

When no checks are configured, the runner looks for `lint`, `typecheck`, and `test` package scripts and chooses pnpm, Yarn, Bun, or
npm from lockfiles. It otherwise detects `cargo test`, `go test ./...`, or `python -m pytest` from common manifests.

Project configuration is trusted executable policy because validation commands use the system shell. Review it before running an
untrusted repository. A complete example is in `examples/config.json`.
