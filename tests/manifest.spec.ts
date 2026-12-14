/** Packaging pins: manifest declarations the bundle contract relies on. */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { describe, it } from 'node:test'

const readJson = (relative: string): Record<string, unknown> =>
  JSON.parse(readFileSync(new URL(relative, import.meta.url), 'utf8')) as Record<string, unknown>

describe('package manifest', () => {
  const pkg = readJson('../package.json')

  it('declares the host generation it is built against', () => {
    const engines = pkg.engines as { dsh?: unknown } | undefined
    assert.match(String(engines?.dsh ?? ''), /^\^0\.3\.0/)
  })

  it('ships a complete explicit-colour icon', () => {
    const exportsMap = pkg.exports as Record<string, string>
    assert.equal(exportsMap['./icon'], './icon.svg')
    const svg = readFileSync(new URL('../icon.svg', import.meta.url), 'utf8')
    assert.ok(svg.trim().endsWith('</svg>'))
    assert.doesNotMatch(svg, /currentColor/i)
    assert.ok((pkg.files as string[]).includes('icon.svg'))
  })

  it('wires bundle meta and the detail document', () => {
    const locale = readJson('../locale/en.json')
    const meta = locale.meta as { title?: unknown; description?: unknown; detail?: unknown }
    assert.equal(meta.title, 'Deep Plugin Manager')
    assert.equal(meta.detail, 'docs/DETAIL.md')
    assert.ok(existsSync(new URL('../docs/DETAIL.md', import.meta.url)))
    const files = pkg.files as string[]
    assert.ok(files.includes('locale/en.json'))
    assert.ok(files.includes('docs/DETAIL.md'))
    assert.ok(files.includes('LICENSE'))
    assert.ok(existsSync(new URL('../LICENSE', import.meta.url)))
  })
})
