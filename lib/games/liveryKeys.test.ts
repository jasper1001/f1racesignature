import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isTypingTarget } from './liveryKeys.ts'

test('isTypingTarget: form fields and editable content are typing targets', () => {
  for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT']) assert.equal(isTypingTarget({ tagName }), true, tagName)
  assert.equal(isTypingTarget({ tagName: 'DIV', isContentEditable: true }), true)
})

test('isTypingTarget: buttons, plain elements and null are not', () => {
  for (const tagName of ['BUTTON', 'DIV', 'CANVAS']) assert.equal(isTypingTarget({ tagName }), false, tagName)
  assert.equal(isTypingTarget(null), false)
})

test('isTypingTarget: a focused colour picker or button-like input is not typing (Ctrl+Z must undo the colour)', () => {
  for (const type of ['color', 'checkbox', 'radio', 'range', 'button']) {
    assert.equal(isTypingTarget({ tagName: 'INPUT', type }), false, type)
  }
  for (const type of ['text', 'search', 'number', '']) {
    assert.equal(isTypingTarget({ tagName: 'INPUT', type }), true, type || 'no type')
  }
})
