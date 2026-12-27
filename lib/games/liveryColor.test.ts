import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isLightColor } from './liveryColor.ts'

test('isLightColor: pale colours are light, deep colours are not', () => {
  for (const c of ['#ffffff', '#f4f4f4', '#e8c64a', '#00e701']) assert.equal(isLightColor(c), true, c)
  for (const c of ['#000000', '#161616', '#d11e2a', '#1a3aa8', '#e0115f']) assert.equal(isLightColor(c), false, c)
})

test('isLightColor: accepts upper-case and missing #', () => {
  assert.equal(isLightColor('FFFFFF'), true)
  assert.equal(isLightColor('#D11E2A'), false)
})
