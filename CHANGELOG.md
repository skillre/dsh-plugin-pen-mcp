# Changelog

## 0.1.0

### Minor Changes

- Initial release: a composition-only bundle that connects DSH to the MCP server
  bundled inside the Pen desktop app over stdio, exposing the seven
  `mcp__pen__*` tools (get_app_state, execute, get_style, browser, comments,
  save, read_skill) so the agent can read, design and save `.pen` documents in
  the Pen canvas that is already open.
- Two rows: `skillre-pen-mcp` carries the package so the manager can attribute,
  disable and remove the bundle as a unit; `skillre-pen-mcp-server` mounts
  `@deepseek-ai/dsh-mcp-client` with `transport: stdio` against the absolute
  server binary Pen ships for macOS on Apple silicon.
- `failOnStartupError: false` and `startupTimeoutMs: 30000` keep a closed or
  still-booting Pen from aborting the harness start; the client reconnects and
  the tools appear once Pen is running.
- `apply()` stays inert on purpose: mounting the server here would reserve the
  `pen` server name twice and fail the load, because the patch already owns the
  row's lifecycle.
