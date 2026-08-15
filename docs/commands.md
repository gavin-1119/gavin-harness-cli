# Command reference

Type `/` to open the live searchable menu. It merges Harness commands, terminal commands, and user-invocable skills. Harness and
plugin commands take precedence so a local alias cannot shadow a runtime command.

## Project safety and context

- `/init` — create `.gavin-harness/config.json`, `permissions.json`, and `recipes/review.yaml`; existing files are preserved.
- `/config` — print the effective normalized project configuration and its path.
- `/checkpoint [label]` — save a Shadow Git snapshot outside the workspace.
- `/checkpoints` — list restorable checkpoints, newest first.
- `/restore <checkpoint-id>` — create a safety snapshot, restore the selected files, and start a fresh session.
- `/map [query]` — show a bounded repository file/symbol map, optionally ranked for a query.
- `/map inject on|off` — enable or disable repository-map injection into the first prompt of each session.
- `/validate [check ...]` — run all configured/detected checks, or only named checks such as `lint typecheck test`.
- `/policy [list]` — show merged global and project approval policy.
- `/policy default <allow|ask|deny>` — change the project default for approval requests.
- `/policy add <allow|ask|deny> <tool-glob> [reason-glob]` — append a project rule.
- `/policy remove <rule-id>` — remove a project rule.
- `/policy reload` — reread and print effective policy.

Rules are evaluated in file order and the last matching rule wins. They only answer approval requests emitted by Harness; see
[PERMISSIONS.md](PERMISSIONS.md).

## Recipes

- `/recipes` — list built-in, profile, and project recipes after precedence is applied.
- `/recipe show <id>` — show the selected recipe, its source, steps, and validation gates.
- `/recipe <id> [input]` — execute each prompt step and its validation gates in order.

Project recipes override profile recipes, which override built-ins when they share an id. See [RECIPES.md](RECIPES.md).

## MCP servers

- `/mcp` or `/mcp list` — show the managed store, generated patch, configured servers, and loaded clients.
- `/mcp add <name> stdio <command> [args ...]` — add or update a stdio MCP server and reload it.
- `/mcp add <name> http <url> [Header=ENV ...]` — add or update a Streamable HTTP server.
- `/mcp test <name>` — preflight the executable or URL/header environment and report runtime load state.
- `/mcp reload` — create or update all managed clients in the live Loader.
- `/mcp remove <name>` — unload and remove a managed client.

Server names must match `[A-Za-z0-9_-]{1,32}`. HTTP header values are resolved from environment variables and are never written to
`mcp.json` or the profile patch. The preflight command does not make a protocol request; a loaded client is not proof that its remote
server is healthy. See [MCP.md](MCP.md).

## Sessions and workspace

- `/new` — flush the active session and start a persisted session in the same workspace.
- `/sessions` — list live and persisted sessions with durable titles, newest first.
- `/sessions <query>` — full-text search message events with a literal-scan fallback.
- `/resume <session-id>` — resume a session and replay its visible history.
- `/rename <title>` — assign a durable title to the active session.
- `/workspace <path>` — start and attach a session in another existing directory.
- `/trajectory` — list durable event sequence numbers and event types.
- `/stats` — show turns, steps, model/tool time, TTFT, and decode statistics.
- `/export [path]` — write a ZIP containing the session tree and referenced images.

## Models, credentials, and presets

- `/models` — list active providers and advertised model catalogs.
- `/model` — show the current provider and model.
- `/model <provider> <model>` — validate exact model metadata and switch this session.
- `/credentials status <ref>` — show configured, source, and writable facts without the value.
- `/credentials set <ref> <source-env>` — store the non-empty value read from an environment variable.
- `/credentials unset <ref>` — remove a writable credential value.
- `/doctor` — check selected model metadata, its known credential reference, and MCP client state.
- `/presets` or `/presets list` — list system and user agent presets.
- `/presets read <id>` — print a preset composition.
- `/presets copy <from> <id> [name]` — copy a preset to the user-authorable root.
- `/presets remove <id>` — remove a user preset; system presets are protected.
- `/preset <id>` — start a new session mounted on that preset.

## Interaction and execution

Plain text submitted during a running turn steers the active agent at its next step boundary. Slash commands become available when
the turn is idle. Ctrl+C cancels the active turn.

- `/attach <path>` — stage a PNG, JPEG, WebP, or GIF for the next prompt.
- `/skills` — list user-invocable skills; discovered skill commands also appear in `/`.
- `/subagents` — list subagent providers and durable child sessions.
- `/jobs` — list background jobs.
- `/job-read <id>` — read background job output.
- `/job-kill <id>` — stop a background job.
- `/message-feedback list` — list message feedback for the active session.
- `/message-feedback put <message-id> <positive|negative> [note]` — write feedback using compare-and-set.
- `/message-feedback delete <message-id>` — remove feedback using compare-and-delete.
- `/plugins` — show Loader entry id, module, enabled state, and fiber phase.
- `/settings` — show registered setting namespaces with secrets redacted.
- `/settings show <namespace>` — inspect one namespace.
- `/settings set <namespace> <dot.path> <json>` — set one value using revision-checked mutation.
- `/settings unset <namespace> <dot.path>` — remove one user-layer override.
- `/help` — show the compact built-in reference.
- `/exit` — flush and exit.

Commands such as `/permission`, `/plan`, `/goal`, `/feedback`, `/compact`, and workflow commands come from the active Harness
registry. Their availability depends on the selected preset and installed plugins.

## Process options

```text
gavin-harness [--resume <session>] [--json|--jsonl] [prompt...]
gavin-harness doctor
```

Interactive mode accepts an optional initial prompt. JSON and JSONL modes require a prompt and are documented in
[AUTOMATION.md](AUTOMATION.md).
