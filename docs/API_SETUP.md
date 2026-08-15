# Model API setup

Gavin Code ships the terminal product and Harness integration, but it does not bundle a model account or API quota. The maintained
default path uses the official DeepSeek provider and a `DEEPSEEK_API_KEY` credential.

Never paste an API key into a prompt, slash-command argument, Git-tracked file, screenshot, issue, or chat message. Gavin Code reads
the key from a temporary environment variable and asks the Harness credential service to store it in the isolated
`gavin-harness` profile.

## 1. Install and start the current checkout

From this repository:

```bash
npm install --global @deepseek-ai/dsh@0.1.0-rc.6
corepack enable
pnpm install --frozen-lockfile
npm install --global .
gavin-harness --help
```

If zsh still reports `command not found`, run `rehash`, open a new terminal, and try `gavin-harness --help` again. See
[troubleshooting.md](troubleshooting.md) if the global npm executable directory is not on `PATH`.

## 2. Load the key without shell-history exposure

### macOS or zsh

```zsh
read -s "SOURCE_DEEPSEEK_KEY?DeepSeek API Key: "
export SOURCE_DEEPSEEK_KEY
echo
gavin-harness
```

### Bash

```bash
read -rsp "DeepSeek API Key: " SOURCE_DEEPSEEK_KEY
export SOURCE_DEEPSEEK_KEY
printf '\n'
gavin-harness
```

### PowerShell 7.1+

```powershell
$env:SOURCE_DEEPSEEK_KEY = Read-Host "DeepSeek API Key" -MaskInput
gavin-harness
```

The source variable must exist in the same shell that launches `gavin-harness`. The hidden-input commands above keep the value off
the screen and out of command history.

## 3. Store the credential and select a model

Inside Gavin Code, run:

```text
/credentials set DEEPSEEK_API_KEY SOURCE_DEEPSEEK_KEY
/models
/model deepseek-official deepseek-chat
/doctor
```

Use the exact provider and model identifiers printed by `/models` if they differ. `/doctor` should report that the model metadata and
credential are ready. It reports presence and status only; it never prints the stored key.

The credential service persists the value in the isolated Harness profile. After a successful setup, exit Gavin Code and remove the
temporary source variable:

```zsh
unset SOURCE_DEEPSEEK_KEY
```

In PowerShell:

```powershell
Remove-Item Env:SOURCE_DEEPSEEK_KEY
```

You normally do not need to enter the key again unless the profile is reset, the credential is removed, or the provider key changes.

## 4. Verify a real model call

Submit a normal task after `/doctor` passes:

```text
Summarize this repository and identify its three most important modules.
```

A model response confirms the full path: selected provider, stored credential, network access, API account, and session runtime.
`/doctor` is a readiness check and does not by itself prove that the remote API accepted a request.

## Troubleshooting

| Symptom | What to do |
| --- | --- |
| `gavin-harness: command not found` | Install the current checkout globally, run `rehash`, reopen the terminal, and verify the global npm executable directory is on `PATH`. |
| `/credentials set` says the source variable is missing | Exit, define `SOURCE_DEEPSEEK_KEY` in the same shell, and launch Gavin Code again. |
| `/doctor` reports `DEEPSEEK_API_KEY is missing` | Repeat `/credentials set DEEPSEEK_API_KEY SOURCE_DEEPSEEK_KEY`, then rerun `/doctor`. |
| Provider or model is unknown | Run `/models` and copy the exact identifiers into `/model <provider> <model>`. |
| The first real prompt returns `401` or authentication failure | Check that the key is active, belongs to the intended DeepSeek account, and was not copied with whitespace; rotate it if exposed. |
| The API returns `429` | Check account balance, quota, concurrency, and rate limits, then retry later. |

Other model services are not enabled by changing `DEEPSEEK_API_KEY` alone. An OpenAI-compatible service, OpenRouter, Gemini, or a
self-hosted endpoint needs a compatible Harness model-provider plugin and its provider-specific configuration. Keep those additions
separate from the DeepSeek credential path documented here.

