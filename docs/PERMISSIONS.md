# Granular permission policy

Gavin Harness layers deterministic `allow`, `ask`, and `deny` rules over DeepSeek Harness approval requests.

## Files and precedence

- Global: `$DSH_HOME/profiles/gavin-harness/permissions.json`
- Project: `<workspace>/.gavin-harness/permissions.json`

Global rules are loaded first, project rules are appended, and the last matching rule wins. The project default wins when a project
file exists; otherwise the global default is used. Missing files default to `ask`.

```json
{
  "version": 1,
  "default": "ask",
  "rules": [
    {
      "id": "deny-destructive",
      "tool": "*",
      "reason": "*destructive*",
      "action": "deny"
    },
    {
      "id": "ask-shell",
      "tool": "*bash*",
      "action": "ask"
    }
  ]
}
```

`tool` and optional `reason` use case-insensitive `*` and `?` globs. Rules match the tool name and reason text supplied by the
approval event, not raw tool arguments.

## Commands

```text
/policy list
/policy default ask
/policy add deny "*delete*" "*outside workspace*"
/policy add allow "mcp__trusted_*"
/policy remove <rule-id>
/policy reload
```

Shell-style quotes are accepted by the terminal argument parser. Command edits write the project policy atomically.

## Important boundary

This policy engine does not replace the Harness sandbox or approval provider. It can answer only approval requests that the selected
preset emits. A tool already permitted without approval will not pass through these rules. First select a least-permissive Harness
permission preset, then use project policy to automate safe decisions.

Do not assume a reason glob can inspect a command path or argument unless Harness included it in the reason text.
