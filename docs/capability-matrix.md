# Capability mapping

The terminal, JSON automation surface, and future UIs share the same services. Presentation changes; domain operations do not.

| Capability | Entry | Runtime or module | Effect |
|---|---|---|---|
| Prompt and cancel | composer, Ctrl+C | `Agent.followup`, `Agent.cancel` | execute |
| Dynamic commands | `/` menu | `CommandRuntime` | execute |
| Models and credentials | `/models`, `/model`, `/credentials`, `/doctor` | `LlmRuntime`, `CredentialProvider` | read/write |
| Sessions | `/new`, `/sessions`, `/resume`, `/rename` | `AgentFactory`, `SessionQueryEngine`, `SessionTitleService` | read/write |
| Checkpoint and restore | `/checkpoint`, `/checkpoints`, `/restore` | `CheckpointManager` | write |
| Repository context | `/map`, automatic first-prompt injection | `buildRepoMap` | read |
| Verification | `/validate`, after-turn policy, recipes | validation runner | execute |
| Harness approval | `/permission`, decision panel | `PermissionPresetService`, approval events | write |
| Granular policy | `/policy` | `PermissionPolicyStore` | write |
| Skills and subagents | `/skills`, `/subagents` | scoped registries | read/execute |
| MCP | `/mcp add/remove/test/reload` | Loader and managed profile patch | read/write |
| Recipes | `/recipes`, `/recipe` | `RecipeRegistry`, `Agent.followup` | execute |
| Machine mode | `--json`, `--jsonl` | controller snapshot adapter | execute |
| Attachments and export | `/attach`, `/export` | `AttachmentStore`, session query | read/write |
| Jobs | `/jobs`, `/job-read`, `/job-kill` | `JobsService` | read/write |
| Settings and plugins | `/settings`, `/plugins` | `SettingsProvider`, plugin inventory | read/write |
| Feedback | `/feedback`, `/message-feedback` | command runtime, `MessageFeedbackService` | read/write |

The executable source of truth is `src/capability-matrix.ts`. Tests require every row to name an entry, service, effect, and
verification id.
