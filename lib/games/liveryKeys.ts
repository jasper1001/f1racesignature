// Keyboard shortcuts must not steal Ctrl+Z from a text field the user is typing
// in. Inputs that take no typing (colour pickers, checkboxes, sliders...) are
// not typing targets, so Ctrl+Z right after picking a colour undoes it.
const NON_TEXT_INPUTS = new Set(['color', 'checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'file', 'image'])

export function isTypingTarget(el: { tagName?: string; isContentEditable?: boolean; type?: string } | null): boolean {
  if (!el) return false
  if (el.isContentEditable) return true
  if (el.tagName === 'INPUT') return !NON_TEXT_INPUTS.has((el.type ?? '').toLowerCase())
  return el.tagName === 'TEXTAREA' || el.tagName === 'SELECT'
}
