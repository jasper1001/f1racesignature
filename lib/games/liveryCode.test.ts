import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_DESIGN, PRESETS } from './livery.ts'
import { decodeDesign, encodeDesign, liveryLabel, liveryPath, liveryShareText } from './liveryCode.ts'

const DEFAULT_CODE = '1-d11e2ad11e2a161616d11e2a161616e8c64affffff-00-16-YOU'

test('encodeDesign: default design has the documented code', () => {
  assert.equal(encodeDesign(DEFAULT_DESIGN), DEFAULT_CODE)
})

test('decodeDesign(encodeDesign(x)) round-trips the default and every preset', () => {
  for (const d of [DEFAULT_DESIGN, ...PRESETS.map((p) => p.design)]) {
    assert.deepEqual(decodeDesign(encodeDesign(d)), d)
  }
})

test('round-trips a name with a space and empty number/name', () => {
  const a = { ...DEFAULT_DESIGN, name: 'MAX V', number: '' }
  const b = { ...DEFAULT_DESIGN, name: '', number: '7' }
  assert.deepEqual(decodeDesign(encodeDesign(a)), a)
  assert.deepEqual(decodeDesign(encodeDesign(b)), b)
})

test('decodeDesign accepts upper-case hex and returns lower-case #rrggbb', () => {
  const code = encodeDesign(DEFAULT_DESIGN).replace('d11e2a', 'D11E2A')
  assert.equal(decodeDesign(code)?.colors.body, '#d11e2a')
})

test('decodeDesign rejects malformed codes', () => {
  const ok = encodeDesign(DEFAULT_DESIGN)
  const bad = [
    '',
    '2' + ok.slice(1),
    ok.slice(0, 20),
    ok + '-x',
    ok.replace('-00-', '-30-'),
    ok.replace('-00-', '-0a-'),
    ok.replace('-16-', '-123-'),
    ok.replace('-YOU', '-TOOLONGNAME'),
    ok.replace('-YOU', '-<b>'),
    ok.replace('d11e2a', 'zz1e2a'),
  ]
  for (const code of bad) assert.equal(decodeDesign(code), null, code)
})

test('liveryPath and liveryShareText carry the design link', () => {
  assert.equal(liveryPath(DEFAULT_DESIGN), `/games/livery-designer/d/${DEFAULT_CODE}`)
  assert.match(liveryShareText(DEFAULT_DESIGN, 'https://x.test/d/abc'), /https:\/\/x\.test\/d\/abc$/)
  assert.match(liveryShareText(DEFAULT_DESIGN, 'u'), /"YOU" #16/)
  assert.match(liveryShareText({ ...DEFAULT_DESIGN, name: '' }, 'u'), /car — #16 in/)
})

test('presets: the original 8 in order, then the rest of the 2026 grid (14 total)', async () => {
  const { TEAM_META } = await import('../affiliateProducts.ts')
  assert.equal(PRESETS.length, 14)
  assert.deepEqual(PRESETS.slice(0, 8).map((p) => p.id), ['scarlet', 'papaya', 'silver', 'midnight', 'brg', 'carbon', 'inferno', 'stripes'])
  assert.equal(new Set(PRESETS.map((p) => p.id)).size, 14)
  assert.equal(new Set(PRESETS.map((p) => p.label)).size, 14)
  const teamWords = Object.values(TEAM_META).flatMap((t) => t.label.toLowerCase().split(' ')).filter((w) => w.length > 3 && w !== 'racing') // 'Racing Green' is a generic colour
  for (const p of PRESETS) {
    assert.deepEqual(decodeDesign(encodeDesign(p.design)), p.design, p.id)
    for (const w of teamWords) assert.ok(!p.label.toLowerCase().includes(w), `${p.label} contains team word ${w}`)
    assert.ok(p.design.name.length <= 3, p.id)
  }
})

test('encodeDesign: a legacy 3-digit number is cut to 2 so the link still opens', () => {
  const code = encodeDesign({ ...DEFAULT_DESIGN, number: '123' })
  assert.equal(decodeDesign(code)?.number, '12')
})

test('livery data modules are not client-only (the /d/[code] server route decodes with them)', async () => {
  const { readFileSync } = await import('node:fs')
  for (const f of ['livery.ts', 'liveryCode.ts']) {
    const src = readFileSync(new URL(`./${f}`, import.meta.url), 'utf8')
    assert.doesNotMatch(src, /^\s*['"]use client['"]/, f)
  }
})

test('liveryLabel: name and number, either alone, or nothing — never a stray "#"', () => {
  assert.equal(liveryLabel({ ...DEFAULT_DESIGN, name: 'YOU', number: '16' }), '"YOU" #16')
  assert.equal(liveryLabel({ ...DEFAULT_DESIGN, name: 'YOU', number: '' }), '"YOU"')
  assert.equal(liveryLabel({ ...DEFAULT_DESIGN, name: '', number: '7' }), '#7')
  assert.equal(liveryLabel({ ...DEFAULT_DESIGN, name: '', number: '' }), '')
})

test('liveryShareText: a name without a number has no trailing "#"', () => {
  const text = liveryShareText({ ...DEFAULT_DESIGN, number: '' }, 'https://x.test/d/1')
  assert.doesNotMatch(text, /#/)
  assert.match(text, /"YOU"/)
})
