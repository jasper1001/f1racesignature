import { getConstructorStandings, getDriverStandings, getSchedule } from '@/lib/f1api'
import { getAllRaces } from '@/lib/serverData'
import { circuitFacts, circuitTz } from '@/lib/circuitFacts'
import { CALENDAR_NOTES, PRESEASON_TESTING } from '@/lib/calendars'
import { getArticle } from '@/lib/articles'
import { isSeasonComplete, nextSeason } from '@/lib/season'
import { SEASON } from '@/lib/site'
import { NextRaceHero } from './NextRaceHero'
import { SeasonProgress } from './SeasonProgress'
import { SeasonCompleteHero } from './SeasonCompleteHero'
import { NextSeasonStrip } from './NextSeasonStrip'

// Jolpica/Ergast circuitId → our internal circuit id, for linking the "create a
// poster" CTA to a matching historic drive in the Studio.
const CIRCUIT_MAP: Record<string, string> = {
  monaco: 'monaco', monza: 'monza', spa: 'spa', silverstone: 'silverstone',
  bahrain: 'bahrain', yas_marina: 'abu_dhabi', suzuka: 'suzuka',
  interlagos: 'interlagos', hungaroring: 'hungaroring', miami: 'miami',
  marina_bay: 'marina_bay',
}

const HOUR = 3_600_000
const RACE_BUFFER = 4 * HOUR // treat a race as "current" until ~4h after start

/** Off-season: champion hero + completed progress strip + next season's calendar. */
async function OffSeasonHub({ schedule }: { schedule: Awaited<ReturnType<typeof getSchedule>> }) {
  const upcomingSeason = nextSeason(SEASON)
  const [{ standings }, constructors, nextRaces] = await Promise.all([
    getDriverStandings(),
    getConstructorStandings(),
    getSchedule(upcomingSeason),
  ])
  const reviewSlug = `f1-${SEASON}-season-review`
  const next = nextRaces.length > 0
    ? { season: upcomingSeason, races: nextRaces, testing: PRESEASON_TESTING[upcomingSeason] }
    : null

  return (
    <>
      <SeasonCompleteHero
        season={SEASON}
        rounds={schedule.length}
        standings={standings}
        constructorChampion={constructors[0] ?? null}
        next={next}
        reviewHref={getArticle(reviewSlug) ? `/blog/${reviewSlug}` : undefined}
      />
      <SeasonProgress races={schedule} />
      {next && <NextSeasonStrip season={next.season} races={next.races} notes={CALENDAR_NOTES[next.season]} />}
    </>
  )
}

/** The race hub: the NEXT RACE hero card + the season progress strip (or, between seasons, the off-season hub). */
export async function RaceHub() {
  const schedule = await getSchedule()
  if (schedule.length === 0) return null

  const now = Date.now()
  if (isSeasonComplete(schedule, now)) return <OffSeasonHub schedule={schedule} />
  const withTs = schedule.map((r) => ({
    race: r,
    ts: new Date(`${r.date}T${r.time ?? '14:00:00Z'}`).getTime(),
  }))

  // Next race = earliest whose race hasn't finished; else the final round.
  const next = withTs.filter(({ ts }) => ts + RACE_BUFFER >= now).sort((a, b) => a.ts - b.ts)[0]
    ?? withTs[withTs.length - 1]
  const race = next.race

  // Optional Studio poster CTA when we have a historic drive at this circuit.
  const internalId = CIRCUIT_MAP[race.Circuit.circuitId]
  const historic = internalId ? getAllRaces().find((r) => r.circuit === internalId) : undefined
  const posterHref = historic ? `/studio?driver=${historic.driverId}&race=${historic.id}` : undefined
  const posterLabel = historic ? `Create a ${race.Circuit.Location.locality} poster` : undefined

  return (
    <>
      <NextRaceHero
        race={race}
        round={Number(race.round)}
        totalRounds={schedule.length}
        facts={circuitFacts(race.Circuit.circuitId)}
        trackTz={circuitTz(race.Circuit.circuitId)}
        posterHref={posterHref}
        posterLabel={posterLabel}
      />
      <SeasonProgress races={schedule} />
    </>
  )
}
