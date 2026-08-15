# Checkpoints and restore

Gavin Harness keeps source snapshots in an external bare Git object database. It does not require the workspace itself to be a Git
repository and does not create commits or branches in the user's repository. The shadow store disables `core.autocrlf` so restore
does not silently rewrite captured line endings on Windows.

## Commands

```text
/checkpoint before-refactor
/checkpoints
/restore <full-or-unique-prefix-id>
```

The first tool call in each Agent turn creates an automatic checkpoint when `checkpoints.enabled` is true. `/restore` always creates
a new safety checkpoint before changing files and then opens a fresh session so the model cannot continue from stale file context.

## Storage

The store lives below:

```text
$DSH_HOME/profiles/gavin-harness/checkpoints/<workspace-hash>/
├── objects.git/
└── index.json
```

If `DSH_HOME` is unset, the normal `~/.dsh` location is used. The index retains the configured number of entries; old refs are
removed when the limit is exceeded.

## Exclusions

The Shadow Git store excludes `.git`, dependency and virtual-environment directories, common build/coverage output, `.env` variants
except `.env.example`, private key formats, `.npmrc`, and `.pypirc`.

Exclusion is not secret detection and checkpoints are not full backups. A sensitive file with an unusual name can still be captured.
Keep sensitive paths ignored, do not share profile storage, and use dedicated secret management.

## Restore semantics

Restore makes the included workspace tree match the selected checkpoint. Files excluded from checkpoints are left outside this
recovery contract. Use the safety checkpoint id printed by `/restore` if the restore target was wrong.
