# Troubleshooting

## `zsh: command not found: gavin-harness`

The package is not globally installed or the npm global bin directory is not on `PATH`.

```bash
cd gavin-harness-cli
pnpm install --frozen-lockfile
pnpm build
npm install --global .
command -v gavin-harness
gavin-harness doctor
```

Open a new terminal after changing `PATH`.

## `dsh was not found`

```bash
npm install --global @deepseek-ai/dsh@0.1.0-rc.6
dsh --version
```

This framework supports DSH `>=0.1.0-rc.6 <0.2.0`; upgrading blindly to a future incompatible release may break the profile.

## `pnpm not found on PATH`

The official profile manager uses pnpm. Enable Corepack or install pnpm explicitly:

```bash
corepack enable
corepack prepare pnpm@11.19.0 --activate
pnpm --version
```

## Profile setup failed

```bash
gavin-harness doctor
dsh plugin --profile gavin-harness install
```

If a manually edited profile cannot be repaired, move `$DSH_HOME/profiles/gavin-harness` to a backup name and start Gavin Harness
again. Do not delete it until sessions, credentials, recipes, MCP configuration, and checkpoints have been reviewed.

## A model is visible, but prompts fail

A selected model is configuration, not proof of credentials or network access. `gavin-harness doctor` checks the launcher and
profile; `/doctor` inside the terminal checks the selected model's credential reference.

```bash
export SOURCE_DEEPSEEK_KEY="your-api-key"
gavin-harness
```

```text
/credentials set DEEPSEEK_API_KEY SOURCE_DEEPSEEK_KEY
/doctor
```

The first small prompt is still the end-to-end provider test. HTTP errors can also mean an invalid key, expired quota, blocked
network, provider outage, or an incompatible endpoint.

## `/mcp add` saves but live reload fails

Run `/mcp test <name>` and `/plugins`. Verify `@deepseek-ai/dsh-mcp-client@0.1.0-rc.6` is installed in the `gavin-harness`
profile, the stdio executable is on `PATH`, or all required HTTP header environment variables exist. Restart `gavin-harness` after
correcting the dependency or environment.

`/mcp test` is a configuration preflight, not a full MCP handshake. A server can pass preflight and still fail during protocol
initialization.

## Validation cannot find pnpm, npm, Python, Cargo, or Go

Validation commands inherit the environment of `gavin-harness`. Start it from a shell where the relevant runtime is available, or
set an explicit command in `.gavin-harness/config.json`. A configured command replaces auto-detection.

## Restore did not include a sensitive or generated file

That is expected for default exclusions such as `.env`, private keys, `node_modules`, coverage, and build output. Checkpoints are
for source recovery, not full machine backups. Restore excluded files from their own secure source.

## Permission rule did not stop a tool

`/policy` answers Harness approval requests. It cannot intercept a tool that the selected preset already allows without requesting
approval. Choose a stricter `/permission` preset first, then use `/policy` to decide the requests it produces.

## Session search behavior differs across installations

Ranked SQLite full-text search is optional in the official base profile. Gavin Harness falls back to a provider-independent,
case-insensitive literal event scan when ranking is unavailable.

## Terminal is too narrow or rendering is broken

At 72 columns and wider the bordered welcome layout is used; narrower terminals receive a compact header. Try a modern terminal with
UTF-8 and color support, enlarge the window, and unset unusual `NO_COLOR` or `TERM` overrides when appropriate.

## JSON output is not valid

Do not combine interactive piping with machine mode. Use exactly one of `--json` or `--jsonl`, include a prompt, and keep progress
logs on stderr in wrappers. Invalid automation input exits with code `2`; runtime/model failures exit with code `1`.
