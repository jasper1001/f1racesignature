import { test } from 'node:test'
import assert from 'node:assert/strict'
import { collectPages } from './paginate.ts'

const pages: Record<number, number[]> = { 0: [1, 2], 2: [3, 4], 4: [5] }

test('collectPages fetches every page in order', async () => {
  const seen: number[] = []
  const items = await collectPages(async (offset) => {
    seen.push(offset)
    return { total: 5, items: pages[offset] }
  }, 2, { retries: 0, delayMs: 0 })
  assert.deepEqual(items, { items: [1, 2, 3, 4, 5], complete: true })
  assert.deepEqual(seen, [0, 2, 4])
})

test('collectPages retries a page that fails once', async () => {
  let failed = false
  const items = await collectPages(async (offset) => {
    if (offset === 2 && !failed) { failed = true; return null }
    return { total: 5, items: pages[offset] }
  }, 2, { retries: 2, delayMs: 0 })
  assert.deepEqual(items, { items: [1, 2, 3, 4, 5], complete: true })
})

test('collectPages stops at a page that keeps failing and keeps the earlier items', async () => {
  const items = await collectPages(async (offset) => {
    if (offset === 2) return null
    return { total: 5, items: pages[offset] }
  }, 2, { retries: 1, delayMs: 0 })
  assert.deepEqual(items, { items: [1, 2], complete: false })
})

test('collectPages returns nothing when the first page fails', async () => {
  const items = await collectPages(async () => null, 2, { retries: 1, delayMs: 0 })
  assert.deepEqual(items, { items: [], complete: false })
})
