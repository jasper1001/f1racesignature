import { test } from 'node:test'
import assert from 'node:assert/strict'
import { STATIC_CALENDARS, CALENDAR_NOTES } from './index.ts'
import { circuitTz, countryCode } from '../circuitFacts.ts'

const cal = STATIC_CALENDARS['2027']

test('2027 calendar has 24 rounds in date order', () => {
  assert.equal(cal.length, 24)
  cal.forEach((r, i) => assert.equal(r.round, String(i + 1)))
  for (let i = 1; i < cal.length; i++) assert.ok(cal[i].date > cal[i - 1].date, `${cal[i].raceName} after ${cal[i - 1].raceName}`)
})

test('2027 opens in Bahrain on 14 March and ends in Abu Dhabi on 12 December', () => {
  assert.equal(cal[0].Circuit.circuitId, 'bahrain')
  assert.equal(cal[0].date, '2027-03-14')
  assert.equal(cal[0].FirstPractice?.date, '2027-03-12')
  assert.equal(cal[23].Circuit.circuitId, 'yas_marina')
  assert.equal(cal[23].date, '2027-12-12')
})

test('2027 has exactly the 10 announced Sprint weekends', () => {
  const sprints = cal.filter((r) => r.Sprint).map((r) => r.Circuit.circuitId)
  assert.deepEqual(sprints, [
    'bahrain', 'albert_park', 'suzuka', 'villeneuve', 'monaco',
    'silverstone', 'monza', 'interlagos', 'losail', 'yas_marina',
  ])
  for (const r of cal.filter((x) => x.Sprint)) {
    assert.ok(r.FirstPractice!.date < r.Sprint!.date && r.Sprint!.date < r.date, `${r.raceName} sprint mid-weekend`)
  }
})

test('Las Vegas races on the Saturday that ends its 18-20 November weekend', () => {
  const vegas = cal.find((r) => r.Circuit.circuitId === 'vegas')!
  assert.equal(vegas.FirstPractice?.date, '2027-11-18')
  assert.equal(vegas.date, '2027-11-20')
})

test('static calendar publishes no session times', () => {
  for (const r of cal) {
    assert.equal(r.time, undefined)
    for (const s of [r.FirstPractice, r.Sprint]) if (s) assert.equal(s.time, undefined)
  }
})

test('every 2027 circuit has a timezone and a flag', () => {
  for (const r of cal) {
    assert.ok(circuitTz(r.Circuit.circuitId), `tz for ${r.Circuit.circuitId}`)
    assert.ok(countryCode(r.Circuit.Location.country), `flag for ${r.Circuit.Location.country}`)
  }
})

test('2027 notes flag the Türkiye homologation caveat', () => {
  assert.ok(CALENDAR_NOTES['2027'].some((n) => /Türkiye/.test(n) && /homologation/i.test(n)))
})
