import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DRIVERS } from './predictDriverData.ts'
import { DRIVERS as DRIVER_POOL } from './guessDriverData.ts'
import { HL_DRIVERS } from './higherLowerData.ts'

// The three career-stat games must never disagree about the same driver.
const key = (name: string) =>
  name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^alex /, 'alexander ')

const predict = new Map(DRIVERS.map((d) => [key(d.name), d]))
const guess = new Map(DRIVER_POOL.map((d) => [key(d.name), d]))
const hl = new Map(HL_DRIVERS.map((d) => [key(d.name), d]))

test('career stats: Higher or Lower agrees with Guess the Driver', () => {
  const bad: string[] = []
  for (const [k, h] of hl) {
    const g = guess.get(k)
    if (!g) continue
    for (const f of ['wins', 'championships', 'podiums'] as const) {
      if (h[f] !== g.clues[f]) bad.push(`${h.name} ${f}: higher-lower ${h[f]} vs guess ${g.clues[f]}`)
    }
  }
  assert.deepEqual(bad, [])
})

test('career stats: Predict the Driver agrees with Higher or Lower and Guess the Driver', () => {
  const bad: string[] = []
  for (const [k, p] of predict) {
    const h = hl.get(k)
    const g = guess.get(k)
    if (h) for (const f of ['wins', 'championships', 'poles'] as const) if (p[f] !== h[f]) bad.push(`${p.name} ${f}: predict ${p[f]} vs higher-lower ${h[f]}`)
    if (g) {
      for (const f of ['wins', 'championships'] as const) if (p[f] !== g.clues[f]) bad.push(`${p.name} ${f}: predict ${p[f]} vs guess ${g.clues[f]}`)
      if (p.debutYear !== g.clues.debutYear) bad.push(`${p.name} debutYear: predict ${p.debutYear} vs guess ${g.clues.debutYear}`)
    }
  }
  assert.deepEqual(bad, [])
})
