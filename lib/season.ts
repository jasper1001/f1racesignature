// Season-phase helpers. Pure (no fetches, no server APIs) so they can be used
// from site.ts, server components and tests alike.

import type { Race } from './f1api.ts'

const HOUR = 3_600_000
/** A race counts as finished this long after its scheduled start. */
export const RACE_FINISH_BUFFER = 4 * HOUR

/**
 * The championship season to show on a given date: the calendar year, except in
 * January and February, when the previous season (just finished, standings final)
 * is still the one worth showing. The new season takes over on 1 March, ahead of
 * the opener, so its schedule and countdown are front and centre for race one.
 */
export function seasonForDate(d: Date): string {
  const year = d.getUTCFullYear()
  return String(d.getUTCMonth() < 2 ? year - 1 : year)
}

/** The season after `season` ("2026" → "2027"). */
export function nextSeason(season: string): string {
  return String(Number(season) + 1)
}

/** Race start in ms. Unpublished race times are assumed to be 14:00 UTC. */
export function raceStartMs(race: Race): number {
  return new Date(`${race.date}T${race.time ?? '14:00:00Z'}`).getTime()
}

/** True once the final round of the schedule has finished. */
export function isSeasonComplete(races: Race[], now: number): boolean {
  if (races.length === 0) return false
  const last = Math.max(...races.map(raceStartMs))
  return now > last + RACE_FINISH_BUFFER
}
