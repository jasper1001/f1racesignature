import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seasonForDate, isSeasonComplete, nextSeason, raceStartMs, weekendLabel } from './season.ts'
import type { Race } from './f1api.ts'

const race = (date: string, time?: string): Race => ({
  round: '1',
  raceName: 'Test Grand Prix',
  date,
  time,
  Circuit: { circuitId: 'x', circuitName: 'X', Location: { locality: 'X', country: 'X' } },
})

test('seasonForDate keeps the finished season through January and February', () => {
  assert.equal(seasonForDate(new Date('2026-12-29T12:00:00Z')), '2026')
  assert.equal(seasonForDate(new Date('2027-01-01T00:00:00Z')), '2026')
  assert.equal(seasonForDate(new Date('2027-02-28T23:59:00Z')), '2026')
  assert.equal(seasonForDate(new Date('2027-03-01T00:00:00Z')), '2027')
  assert.equal(seasonForDate(new Date('2027-07-10T00:00:00Z')), '2027')
})

test('isSeasonComplete is false for an empty schedule', () => {
  assert.equal(isSeasonComplete([], Date.now()), false)
})

test('isSeasonComplete waits 4 hours after the final race start', () => {
  const races = [race('2026-11-29', '16:00:00Z'), race('2026-12-06', '13:00:00Z')]
  const start = Date.parse('2026-12-06T13:00:00Z')
  assert.equal(isSeasonComplete(races, start + 3 * 3_600_000), false)
  assert.equal(isSeasonComplete(races, start + 5 * 3_600_000), true)
})

test('raceStartMs assumes 14:00 UTC when the race time is not published', () => {
  assert.equal(raceStartMs(race('2027-03-14')), Date.parse('2027-03-14T14:00:00Z'))
  assert.equal(raceStartMs(race('2026-12-06', '13:00:00Z')), Date.parse('2026-12-06T13:00:00Z'))
})

test('nextSeason increments the year', () => {
  assert.equal(nextSeason('2026'), '2027')
})

test('weekendLabel spans first practice to race day', () => {
  const r = (fp1: string, date: string): Race => ({ ...race(date), FirstPractice: { date: fp1 } })
  assert.equal(weekendLabel(r('2027-03-12', '2027-03-14')), '12–14 Mar')
  assert.equal(weekendLabel(r('2027-04-30', '2027-05-02')), '30 Apr – 2 May')
  assert.equal(weekendLabel(race('2027-03-14')), '14 Mar')
})
