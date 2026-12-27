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
