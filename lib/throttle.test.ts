import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createThrottle } from './throttle.ts'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

test('throttle never runs more than maxConcurrent tasks at once', async () => {
  const run = createThrottle({ maxConcurrent: 2, minSpacingMs: 0 })
  let active = 0
  let peak = 0
  await Promise.all(Array.from({ length: 6 }, () => run(async () => {
    active++; peak = Math.max(peak, active)
    await sleep(20)
    active--
  })))
  assert.equal(peak, 2)
})

test('throttle spaces task starts by at least minSpacingMs', async () => {
  const run = createThrottle({ maxConcurrent: 10, minSpacingMs: 40 })
  const starts: number[] = []
  await Promise.all(Array.from({ length: 3 }, () => run(async () => { starts.push(Date.now()) })))
  for (let i = 1; i < starts.length; i++) assert.ok(starts[i] - starts[i - 1] >= 35, `gap ${starts[i] - starts[i - 1]}`)
})

test('throttle passes results and errors through', async () => {
  const run = createThrottle({ maxConcurrent: 1, minSpacingMs: 0 })
  assert.equal(await run(async () => 42), 42)
  await assert.rejects(run(async () => { throw new Error('boom') }), /boom/)
  assert.equal(await run(async () => 'still works'), 'still works')
})
