# Gavin Code

A focused, customizable terminal coding agent built on the official
[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) runtime.
It combines an Ink terminal UI with sessions, tools, approvals, skills, subagents,
MCP servers, safe workspace checkpoints, repository maps, validation loops,
machine-readable output, and reusable YAML recipes.

> Independent community project. It is not an official DeepSeek release.

![Gavin Code terminal interface](docs/assets/terminal.png)

[中文说明](README.zh.md) · [API setup](docs/API_SETUP.md) · [Command reference](docs/commands.md) ·
[Architecture](docs/ARCHITECTURE.md) · [Security](SECURITY.md) ·
[UI customization](UI_DESIGN.md)

## Highlights

- Interactive terminal UI with searchable slash-command menu.
- DeepSeek Harness sessions, models, credentials, tools, skills, jobs, approvals, and subagents.
- Shadow-Git checkpoints outside the project, with safety snapshots before restore.
- Symbol-oriented repository maps with a bounded context budget.
- Detected or project-defined lint, typecheck, and test commands, with optional repair loops.
- Project and global `allow` / `ask` / `deny` approval policies.
- Managed stdio and Streamable HTTP MCP servers without storing header secrets.
- JSON and JSONL modes with stable result objects and exit codes.
- Built-in and project-level YAML recipes.
- Centralized branding and theme tokens for building a completely different UI.

## Requirements

- Node.js `>=22.13.0`
- Git
- pnpm for source development
- `@deepseek-ai/dsh >=0.1.0-rc.6 <0.2.0`
- A model credential, such as `DEEPSEEK_API_KEY`

## Install

From a cloned repository:

```bash
npm install --global @deepseek-ai/dsh@0.1.0-rc.6
corepack enable
pnpm install --frozen-lockfile
pnpm verify
npm install --global .
gavin-harness doctor
gavin-harness
```

After this package is published, users can instead run:

```bash
npm install --global gavin-harness-cli
gavin-harness
```

Install the current GitHub version directly with:

```bash
npm install --global github:gavin-1119/gavin-harness-cli
```

The first launch creates an isolated `gavin-harness` DSH profile. It does not
modify the default profile used by `dsh web`.

## Connect the DeepSeek API

Do not paste an API key into a prompt or slash command. On macOS/zsh, read it without displaying it or saving it in shell history,
then launch Gavin Code from the same shell:

```zsh
read -s "SOURCE_DEEPSEEK_KEY?DeepSeek API Key: "
export SOURCE_DEEPSEEK_KEY
echo
gavin-harness
```

Inside the terminal:

```text
/credentials set DEEPSEEK_API_KEY SOURCE_DEEPSEEK_KEY
/models
/model deepseek-official deepseek-chat
/doctor
```

Use the exact identifiers shown by `/models` if they differ. After `/doctor` passes, submit a normal prompt to verify a real remote
request. The credential value is never printed by `/doctor` or `/credentials status`.

See [the complete API setup guide](docs/API_SETUP.md) for Bash, PowerShell, cleanup, verification, and troubleshooting.

## Start a project

Run Gavin Code in the repository you want to work on, then initialize its
project configuration:

```text
/init
/config
/policy list
/recipes
```

`/init` creates `.gavin-harness/config.json`, `permissions.json`, and a starter
recipe without overwriting existing files. Commit these files if the same policy
and workflows should be shared by the team.

## Automation

```bash
gavin-harness --json "summarize this repository"
gavin-harness --jsonl "run the release-readiness recipe"
```

`--json` writes one result object. `--jsonl` streams phase and transcript events,
then a final `result` event. Exit code `0` means success, `1` means an agent/runtime
failure, and `2` means invalid automation input. See
[docs/AUTOMATION.md](docs/AUTOMATION.md).

Machine mode never blocks for terminal input: approval requests left at `ask` are
rejected, while trusted requests can be permitted through explicit project policy.

## Customize or embed the framework

Product identity and theme tokens live in `src/brand.ts`; UI components live in
`src/components`; the Harness bridge stays in `src/controller.ts` and
`src/index.ts`. Core framework modules are exported as package subpaths, including
`gavin-harness-cli/checkpoints`, `mcp-manager`, `permission-policy`, `project-config`,
`recipes`, `repo-map`, and `validation`.

See [UI_DESIGN.md](UI_DESIGN.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
before replacing the terminal interface.

## Project status

Version `0.3.0` is a complete public framework baseline. It has a CI matrix for
Linux, macOS, and Windows, but the DSH runtime itself is still a release candidate.
Pin compatible versions and read [docs/RELEASE.md](docs/RELEASE.md) before publishing.

## Attribution

Derived from [Richard-Yang0130/deepseek-harness-cli](https://github.com/Richard-Yang0130/deepseek-harness-cli)
under the MIT License. The preserved upstream documentation is in
[docs/upstream](docs/upstream/UPSTREAM.md). See [NOTICE.md](NOTICE.md).
