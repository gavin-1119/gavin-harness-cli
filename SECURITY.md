# Security policy

Report vulnerabilities through a private GitHub security advisory for this repository. Do not open a public issue containing
credentials, private prompts, session logs, checkpoint contents, or local filesystem details.

## Trust boundaries

Gavin Harness is an agent runtime and can execute tools in the current workspace. The DeepSeek Harness approval provider remains
the source of approval requests. Project permission rules can automatically answer those requests, but they cannot intercept a tool
that the underlying runtime does not submit for approval. Use a least-permissive Harness preset and review the effective policy with
`/policy list`.

## Credentials

- Never put API keys directly in slash-command arguments, recipes, `config.json`, or `mcp.json`.
- `/credentials set <ref> <source-env>` reads the value from an environment variable and never prints it.
- HTTP MCP headers store only `Header=ENV_NAME`; the value is resolved from the process environment at runtime.
- Commit `.env.example`, not `.env`. Keep provider and MCP credentials outside the repository.

## Checkpoints

Workspace checkpoints are stored under the active DSH home, outside the project. By default they exclude `.env`, private-key
formats, package registry credential files, dependency directories, coverage, and common build output. This is defense in depth,
not a secret scanner: add project-specific generated or sensitive paths to `.gitignore`, inspect workspaces before sharing a DSH
profile, and do not assume an arbitrary secret filename will be excluded.

## Validation commands and recipes

Project configuration and recipes are executable project policy. Validation commands run through the system shell; recipe prompts
are sent to the selected model. Review `.gavin-harness/` changes with the same care as CI scripts before running an untrusted
repository.

## Supported versions

Security fixes target the latest released version. The current DeepSeek Harness dependency is a release candidate, so pin the
documented compatible range and review dependency updates before merging them.
