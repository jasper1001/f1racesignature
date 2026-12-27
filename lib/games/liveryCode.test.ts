import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_DESIGN, PRESETS } from './livery.ts'
import { decodeDesign, encodeDesign, liveryPath, liveryShareText } from './liveryCode.ts'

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
  assert.doesNotMatch(liveryShareText({ ...DEFAULT_DESIGN, name: '' }, 'u'), /#16/)
})
