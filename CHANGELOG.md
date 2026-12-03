# Changelog

## 0.1.2

### Minor Changes

- Ship `compatibility.json` recording the verified mount against DSH
  0.2.3-alpha.3 (dump-config, bounded-startup, tool-registration) so the next
  release inherits the evidence instead of rediscovering it.
- Document the actual verification method in the README: install the registry
  tarball into a throwaway `DSH_HOME`, confirm both rows compose, then load the
  patch config through the real `@deepseek-ai/dsh-mcp-client` and count the
  `mcp__pen__*` tools.

## 0.1.1

### Minor Changes

- First published release. Connect DSH to the MCP server bundled inside the Pen
  desktop app over stdio and expose the seven `mcp__pen__*` tools
  (get_app_state, execute, get_style, browser, comments, save, read_skill) so
  the agent can read, design and save `.pen` documents in the Pen canvas that is
  already open.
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

