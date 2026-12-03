import type { Context } from '@deepseek-ai/cordis'

/**
 * Cordis plugin name. Keep it stable after the first public release.
 *
 * This bundle is composition-only: the row in `cordis.patch.yml` that carries
 * the real capability is the `@deepseek-ai/dsh-mcp-client` entry that mounts
 * Pen's MCP server. This module exists so the bundle has an attributable,
 * loadable entry of its own — the plugin manager attributes the bundle through
 * it, and disabling the bundle disables both rows together.
 */
export const name = 'skillre-pen-mcp'

/**
 * No business behavior of its own.
 *
 * The MCP server row is declared in the bundle patch, not mounted from here:
 * a `mount()` call would put the connection below this plugin's fiber, but the
 * patch already owns the row's lifecycle and its configuration stays visible
 * and editable in the composed profile. Mounting a second instance here would
 * reserve the `pen` server name twice and fail the load.
 */
export function apply(_ctx: Context): void {}
