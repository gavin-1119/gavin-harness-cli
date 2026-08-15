# MCP management

Gavin Harness manages one `@deepseek-ai/dsh-mcp-client` Loader entry per server while preserving manually authored profile patch
content.

## Stdio server

```text
/mcp add filesystem stdio npx -y @modelcontextprotocol/server-filesystem .
/mcp test filesystem
/mcp list
```

The command and arguments are stored in the managed sidecar. `/mcp test` verifies that the executable can be found and reports
whether the Loader entry exists; it does not launch a full protocol handshake.

## Streamable HTTP server

Export secrets before starting Gavin Harness:

```bash
export MCP_TOKEN="secret"
```

Then map each header name to an environment-variable name:

```text
/mcp add internal http https://example.com/mcp Authorization=MCP_TOKEN X-Team=TEAM_ID
/mcp test internal
```

The sidecar stores `Authorization: MCP_TOKEN`, never the value of `MCP_TOKEN`. The generated patch resolves `process.env.MCP_TOKEN`
when the profile loads. Environment names must match `[A-Za-z_][A-Za-z0-9_]*`.

## Storage and manual patches

Managed definitions are stored at:

```text
$DSH_HOME/profiles/gavin-harness/mcp.json
```

Only text between `BEGIN GAVIN_HARNESS_MANAGED_MCP` and `END GAVIN_HARNESS_MANAGED_MCP` is replaced in
`cordis.patch.yml`. Other manual patch entries are preserved. Use `/mcp` to print both actual paths.

## Update, reload, and remove

Adding an existing name updates it. `/mcp reload` creates or updates all managed Loader entries without restarting when the runtime
supports it. `/mcp remove <name>` unloads that entry and removes it from the sidecar and patch.

A successful reload proves that the client plugin loaded; it does not guarantee remote health or discovered tools. Make a small tool
call for end-to-end verification. Server names must be 1–32 letters, numbers, underscores, or hyphens, and discovered tools are named
`mcp__<serverName>__<tool>` by the upstream client.
