import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// The /results archive reads finished seasons from this snapshot instead of the
// API, so a gap here would ship as a blank season. Regenerate with
// scripts/snapshot-past-seasons.mjs if this fails.
const seasons = JSON.parse(readFileSync(new URL('./pastSeasons.json', import.meta.url), 'utf8')) as Record<
  string,
  { year: string; drivers: unknown[]; constructors: unknown[]; podiums: { round: string; podium: unknown[] }[] }
>

test('the snapshot covers every finished season the archive shows (2013 onwards)', () => {
  const years = Object.keys(seasons).map(Number)
  const last = Math.max(...years)
  for (let y = 2013; y <= last; y++) assert.ok(seasons[String(y)], `missing ${y}`)
})

test('every saved season is complete: standings and a full podium for each round', () => {
  for (const [year, s] of Object.entries(seasons)) {
    assert.equal(s.year, year)
    assert.ok(s.drivers.length >= 10, `${year} driver standings`)
    assert.ok(s.constructors.length >= 5, `${year} constructor standings`)
    assert.ok(s.podiums.length >= 16, `${year} rounds`)
    const rounds = s.podiums.map((p) => Number(p.round))
    assert.equal(new Set(rounds).size, rounds.length, `${year} duplicate rounds`)
    assert.equal(Math.max(...rounds), rounds.length, `${year} missing a round`)
    for (const p of s.podiums) assert.equal(p.podium.length, 3, `${year} round ${p.round} podium`)
  }
})
