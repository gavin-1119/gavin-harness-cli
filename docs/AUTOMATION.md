# JSON and JSONL automation

Machine mode lets CI, shell scripts, editors, and future UIs invoke the same controller without parsing terminal decoration.

## One result

```bash
gavin-harness --json "summarize the validation failures"
```

Example shape:

```json
{
  "ok": true,
  "sessionId": "session-id",
  "cwd": "/workspace",
  "provider": "deepseek",
  "model": "deepseek-chat",
  "result": "Summary text",
  "deliverables": [],
  "notice": "optional startup notice"
}
```

On failure, `ok` is false and `error` contains a display-safe message. A turn that finishes without a final assistant response is a
failure rather than an empty success. Optional fields are omitted when unavailable.

## Event stream

```bash
gavin-harness --jsonl "implement the requested change"
```

Every stdout line is a complete JSON object. Event types are:

- `phase` — controller phase change and optional session id.
- `transcript` — a new or changed transcript node.
- `result` — exactly one final result object.

Consumers should ignore unknown event fields and wait for `type: "result"` instead of treating the last transcript node as final.

## Exit codes

| Code | Meaning |
|---:|---|
| `0` | Agent turn completed without a controller error. |
| `1` | Model, tool, profile, or runtime failure. |
| `2` | Machine mode was invoked without a prompt or with invalid automation arguments. |

`--json` and `--jsonl` are mutually exclusive and both require a prompt. `--resume <session-id>` may be combined with either.
Credential and model configuration are identical to interactive mode.

Machine mode never waits for terminal input. An approval whose effective `/policy` action is `ask` is rejected; an explicit
`allow` rule can approve trusted requests. Interactive user-question tools fail with a clear unavailable-interaction error. Configure
the project policy deliberately for CI instead of relying on prompts that no human can answer.

Treat the schema as an integration contract: avoid scraping stderr, Ink output, or human-readable slash-command results.
