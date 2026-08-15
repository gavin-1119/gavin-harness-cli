# Changelog

All notable changes to this project are documented here.

## 0.3.0 — 2026-08-15

- Rebrand the terminal as Gavin Code with a compact Chinese-first black and fluorescent-green interface.
- Add an original pixel robot and a two-column welcome panel with version, greeting, and release notes.
- Refresh the isolated runtime profile when same-version compiled bundle files change or new modules are added.
- Document secure DeepSeek API setup for zsh, Bash, and PowerShell, including model selection and troubleshooting.
- Add external Shadow Git checkpoints, automatic first-tool snapshots, checkpoint listing, and safety-first restore.
- Add a bounded, query-aware repository map with symbol extraction for common languages.
- Add versioned project configuration and non-destructive `/init` scaffolding.
- Add detected or configured validation checks, optional after-turn verification, and one repair/recheck loop.
- Add layered project/global `allow`, `ask`, and `deny` approval rules.
- Add managed MCP add, update, remove, preflight test, and live reload for stdio and Streamable HTTP servers.
- Add JSON and JSONL automation modes with documented output and exit-code contracts.
- Add built-in, global, and project YAML recipes with validation gates.
- Export the reusable framework modules as typed package subpaths.
- Add GitHub Actions CI for Linux, macOS, and Windows, Dependabot, issue templates, examples, and public-release documentation.

## 0.2.0 — 2026-08-14

- Warn at startup when the selected official DeepSeek model has no configured credential.
- Add `/doctor` for model, credential, and MCP readiness with exact recovery steps.
- Add read-only `/mcp` status for the active profile and loaded MCP client states.
- Preserve the reviewed upstream documentation snapshot under `docs/upstream`.
- Add a five-project open-source comparison and prioritized product roadmap.

## 0.1.0 — 2026-08-14

- Create the independent Gavin Harness package, executable, and isolated profile.
- Centralize product identity and theme tokens for a replaceable terminal UI.
- Replace the upstream whale identity with a provisional `◈` brand mark.

Earlier implementation history is available in the
[upstream repository](https://github.com/Richard-Yang0130/deepseek-harness-cli/commits/main) and the preserved
[upstream changelog](docs/upstream/CHANGELOG.md).
