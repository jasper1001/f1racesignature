import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  HISTORY_LIMIT,
  canRedo,
  canUndo,
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
} from './liveryHistory.ts'

test('push, undo and redo move through the states', () => {
  let h = createHistory('a')
  h = pushHistory(h, 'b')
  h = pushHistory(h, 'c')
  h = undoHistory(h)
  assert.equal(h.present, 'b')
  h = undoHistory(h)
  assert.equal(h.present, 'a')
  h = redoHistory(h)
  assert.equal(h.present, 'b')
  assert.ok(canUndo(h) && canRedo(h))
})

test('undo at the start and redo at the end are no-ops', () => {
  const h = createHistory('a')
  assert.equal(undoHistory(h).present, 'a')
  assert.equal(redoHistory(pushHistory(h, 'b')).present, 'b')
  assert.ok(!canUndo(h) && !canRedo(h))
})

test(`past never grows beyond ${HISTORY_LIMIT}`, () => {
  let h = createHistory(0)
  for (let i = 1; i <= 60; i++) h = pushHistory(h, i)
  assert.equal(h.past.length, HISTORY_LIMIT)
  assert.equal(h.past[0], 10)
})

test('same key within the merge window is one step, outside it two', () => {
  let h = pushHistory(createHistory('a'), 'b', { key: 'color:body', at: 0 })
  h = pushHistory(h, 'c', { key: 'color:body', at: 300 })
  assert.deepEqual(h.past, ['a'])
  assert.equal(h.present, 'c')

  let g = pushHistory(createHistory('a'), 'b', { key: 'color:body', at: 0 })
  g = pushHistory(g, 'c', { key: 'color:body', at: 500 })
  assert.deepEqual(g.past, ['a', 'b'])
})

test('different keys at the same time are two steps', () => {
  let h = pushHistory(createHistory('a'), 'b', { key: 'color:body', at: 0 })
  h = pushHistory(h, 'c', { key: 'color:nose', at: 0 })
  assert.deepEqual(h.past, ['a', 'b'])
})

test('a push after undo clears the redo stack', () => {
  let h = pushHistory(pushHistory(createHistory('a'), 'b'), 'c')
  h = undoHistory(h)
  h = pushHistory(h, 'x')
  assert.deepEqual(h.future, [])
  assert.ok(!canRedo(h))
})

test('pushing the current state changes nothing', () => {
  const h = pushHistory(createHistory('a'), 'b')
  assert.equal(pushHistory(h, h.present), h)
})
