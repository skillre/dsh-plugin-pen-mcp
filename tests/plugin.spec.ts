import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import * as plugin from '../src/index.js'

const root = new URL('..', import.meta.url).pathname
const read = (path: string) => readFileSync(join(root, path), 'utf8')
const manifest = JSON.parse(read('package.json')) as {
  name: string
  version: string
  engines: { dsh: string }
  files: string[]
  exports: Record<string, unknown>
  dsh: { bundle: { patch: string } }
  private?: boolean
  publishConfig?: { access?: string }
}
const patch = read('cordis.patch.yml')

describe('@skillre/dsh-plugin-pen-mcp entry', () => {
  it('exports the minimal Cordis function-plugin contract', () => {
    expect(plugin.name).toBe('skillre-pen-mcp')
    expect(plugin.apply).toBeTypeOf('function')
    expect('default' in plugin).toBe(false)
  })

  it('mounts nothing of its own, because the patch owns the MCP server row', () => {
    // A second mount would reserve the `pen` server name twice and fail the load.
    // The assertion is that apply stays inert; it takes no Config and returns nothing.
    expect(plugin.apply.length).toBe(1)
    expect(plugin.apply({} as never)).toBeUndefined()
  })
})

describe('bundle patch', () => {
  it('inserts the catalog row id that carries this package', () => {
    expect(patch).toMatch(/^\s+- id: skillre-pen-mcp$/m)
    expect(patch).toMatch(/^\s+name: '@skillre\/dsh-plugin-pen-mcp'$/m)
  })

  it('declares the MCP server row against the official bridge', () => {
    expect(patch).toMatch(/^\s+- id: skillre-pen-mcp-server$/m)
    expect(patch).toMatch(/^\s+name: '@deepseek-ai\/dsh-mcp-client'$/m)
  })

  it('uses a server name the tool namespace depends on', () => {
    // Tool names are `mcp__<serverName>__<tool>`; renaming this breaks session history.
    expect(patch).toMatch(/^\s+serverName: pen$/m)
    expect(patch).toMatch(/^\s+transport: stdio$/m)
  })

  it('points at the server binary Pen ships for macOS on Apple silicon', () => {
    const command = patch.match(/^\s+command:\s*(.+)$/m)?.[1]?.trim()
    expect(command).toBe(
      '/Applications/Pen.app/Contents/Resources/app.asar.unpacked/out/mcp-server-darwin-arm64',
    )
    // A template placeholder would expand to an empty string at load time.
    expect(command).not.toContain('${')
    // The server selects its transport mode from this argument.
    expect(patch).toMatch(/^\s+- --app$/m)
    expect(patch).toMatch(/^\s+- desktop$/m)
  })

  it('never aborts the harness when Pen is closed', () => {
    expect(patch).toMatch(/^\s+failOnStartupError: false$/m)
  })

  it('declares no protected management row', () => {
    // A protected row makes the bundle unremovable and costs it the Versions section.
    for (const row of [
      '@deepseek-ai/dsh-plugin-manager',
      '@deepseek-ai/cordis-plugin-loader',
      '@deepseek-ai/dsh-api-gateway',
      '@deepseek-ai/dsh-host-webserver',
    ]) {
      expect(patch).not.toContain(row)
    }
  })
})

describe('publication contract', () => {
  it('is publishable and updatable in place', () => {
    expect(manifest.private).toBeUndefined()
    expect(manifest.publishConfig?.access).toBe('public')
    expect(manifest.version).toMatch(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/)
  })

  it('ships every artifact the manager reads before activating', () => {
    for (const entry of ['lib/', 'cordis.patch.yml', 'locale/*.json', 'icon.svg']) {
      expect(manifest.files).toContain(entry)
    }
    for (const entry of [
      'docs/DETAIL.md',
      'docs/DETAIL.zh.md',
      'docs/preview.svg',
      'docs/preview.zh.svg',
    ]) {
      expect(manifest.files).toContain(entry)
      expect(read(entry).length).toBeGreaterThan(0)
    }
  })

  it('exposes the locale dictionary through the ESM resolver', () => {
    // Without this export DSH silently swallows ERR_PACKAGE_PATH_NOT_EXPORTED
    // and the card degrades to the bare package name.
    expect(manifest.exports['./locale/*.json']).toBe('./locale/*.json')
  })

  it('declares the bundle patch', () => {
    expect(manifest.dsh.bundle.patch).toBe('./cordis.patch.yml')
  })

  it('keeps the card subtitle to one line inside the 120-character budget', () => {
    for (const lang of ['en', 'zh']) {
      const locale = JSON.parse(read(`locale/${lang}.json`)) as {
        meta: { title: string; description: string; detail: string }
      }
      expect(locale.meta.title.length).toBeGreaterThan(0)
      expect(locale.meta.description.length).toBeLessThanOrEqual(120)
      expect(locale.meta.description).not.toContain('\n')
      expect(locale.meta.detail).toBe(lang === 'en' ? 'docs/DETAIL.md' : 'docs/DETAIL.zh.md')
    }
  })
})

describe('detail documents', () => {
  it('is exactly one image line with meaningful alternative text', () => {
    for (const doc of ['docs/DETAIL.md', 'docs/DETAIL.zh.md']) {
      const lines = read(doc).trim().split('\n')
      expect(lines).toHaveLength(1)
      expect(lines[0]).toMatch(/^!\[.+\]\(preview\.svg\)$/)
    }
  })

  it('ships a text-free 640x300 preview the detail pages reference', () => {
    for (const svg of ['docs/preview.svg', 'docs/preview.zh.svg']) {
      const text = read(svg)
      expect(text).toContain('width="640" height="300" viewBox="0 0 640 300"')
      // The Host rejects `text` and `foreignObject`; keep the artwork shapes-only.
      expect(text).not.toMatch(/<text|<foreignObject|<script|<style/)
    }
  })
})

describe('compatibility evidence', () => {
  const evidence = JSON.parse(read('compatibility.json')) as {
    package: string
    verified: Array<{ dsh: string; verifiedAt: string; result: string; checks: string[] }>
  }

  it('names this package', () => {
    expect(evidence.package).toBe(manifest.name)
  })

  it('carries a passed record for a real mount test', () => {
    expect(evidence.verified.length).toBeGreaterThan(0)
    const newest = evidence.verified[0]!
    expect(newest.result).toBe('passed')
    expect(newest.dsh).toMatch(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/)
    expect(newest.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(newest.checks).toContain('dump-config')
    expect(newest.checks).toContain('bounded-startup')
    // The MCP bundle's whole capability is tool registration; without this
    // check a broken patch would still record "passed".
    expect(newest.checks).toContain('tool-registration')
  })

  it('records a DSH line the declared engine range actually accepts', () => {
    const [major, minor] = manifest.engines.dsh.match(/>=(\d+)\.(\d+)/)!.slice(1).map(Number)
    const recorded = evidence.verified[0]!.dsh
    expect(Number(recorded.split('.')[0])).toBe(major)
    expect(Number(recorded.split('.')[1])).toBe(minor)
  })

  it('ships the evidence file in the published package', () => {
    expect(manifest.files).toContain('compatibility.json')
  })
})
