/**
 * Live F1 data from the Jolpica API (the maintained successor to Ergast).
 * All data returned here is REAL, sourced from official F1 timing — nothing
 * is hardcoded. Responses are revalidated hourly via Next.js fetch caching.
 *
 * A request that still fails after its retries THROWS (UpstreamDataError) rather
 * than returning empty data: the build fails instead of shipping blank sections,
 * and an hourly re-render keeps the last good page. An empty list from a
 * successful response (e.g. no standings before the season) is real and passes.
 *
 * Docs: https://github.com/jolpica/jolpica-f1
 */

import { SEASON } from '@/lib/site'
import { STATIC_CALENDARS } from '@/lib/calendars'
import pastSeasonsSnapshot from '@/lib/pastSeasons.json'
import { collectPages } from '@/lib/paginate'
import { fetchJsonOrThrow, UpstreamDataError } from '@/lib/retryFetch'
import { createThrottle } from '@/lib/throttle'
import { isSeasonComplete, nextSeason } from '@/lib/season'

const BASE = 'https://api.jolpi.ca/ergast/f1'
const REVALIDATE = 3600 // 1 hour

// Jolpica's edge rejects Node's default "node" User-Agent with a 403 on some
// endpoints (constructor standings, results pages), so send a generic one.
const USER_AGENT = 'Mozilla/5.0 (compatible; f1-data-client/1.0)'

// Jolpica allows bursts of ~4 requests/second; pace this process to match.
const throttle = createThrottle({ maxConcurrent: 4, minSpacingMs: 250 })

// Finished seasons never change, so cache them for a week instead of an hour —
// the /results archive alone is ~65 requests, and it shouldn't refetch hourly.
const PAST_SEASON_REVALIDATE = 7 * 24 * 3600

// Every Jolpica response is wrapped in an MRData envelope; anything else is an error page.
const hasEnvelope = (data: unknown) => typeof data === 'object' && data !== null && 'MRData' in data

async function getJson<T>(path: string): Promise<T> {
  const year = path.match(/^(\d{4})\//)?.[1]
  const revalidate = year && Number(year) < Number(SEASON) ? PAST_SEASON_REVALIDATE : REVALIDATE
  return fetchJsonOrThrow<T>(
    (url) => throttle(() => fetch(url, { headers: { 'User-Agent': USER_AGENT }, next: { revalidate } })),
    `${BASE}/${path}`,
    hasEnvelope,
  )
}

// ── Types ──────────────────────────────────────────────────────────────────

export interface ApiDriver {
  driverId: string
  permanentNumber?: string
  code?: string
  givenName: string
  familyName: string
  nationality: string
}

export interface ApiConstructor {
  constructorId: string
  name: string
  nationality: string
}

export interface DriverStanding {
  position: string
  points: string
  wins: string
  Driver: ApiDriver
  Constructors: ApiConstructor[]
}

export interface ConstructorStanding {
  position: string
  points: string
  wins: string
  Constructor: ApiConstructor
}

export interface RaceResult {
  position: string
  positionText?: string
  points: string
  Driver: ApiDriver
  Constructor: ApiConstructor
  grid: string
  status: string
  Time?: { time: string }
}

export interface SessionTime {
  date: string
  time?: string
}

export interface Race {
  round: string
  raceName: string
  date: string
  time?: string
  Circuit: {
    circuitId: string
    circuitName: string
    Location: { locality: string; country: string }
  }
  Results?: RaceResult[]
  // Session times (present in schedule endpoint)
  FirstPractice?: SessionTime
  SecondPractice?: SessionTime
  ThirdPractice?: SessionTime
  SprintQualifying?: SessionTime
  Sprint?: SessionTime
  Qualifying?: SessionTime
}

// ── Fetchers ─────────────────────────────────────────────────────────────────

export async function getSeason(): Promise<string> {
  return SEASON
}

export async function getDriverStandings(): Promise<{ round: string; standings: DriverStanding[] }> {
  const data = await getJson<{
    MRData: { StandingsTable: { StandingsLists: { round: string; DriverStandings: DriverStanding[] }[] } }
  }>(`${SEASON}/driverStandings.json`)
  const list = data?.MRData?.StandingsTable?.StandingsLists?.[0]
  return { round: list?.round ?? '0', standings: list?.DriverStandings ?? [] }
}

export async function getConstructorStandings(): Promise<ConstructorStanding[]> {
  const data = await getJson<{
    MRData: { StandingsTable: { StandingsLists: { ConstructorStandings: ConstructorStanding[] }[] } }
  }>(`${SEASON}/constructorStandings.json`)
  return data?.MRData?.StandingsTable?.StandingsLists?.[0]?.ConstructorStandings ?? []
}

/**
 * A season's race calendar. Falls back to the hand-maintained calendar in
 * lib/calendars when the API hasn't published that year yet (dates only, no
 * session times) — the live data takes over automatically once it appears.
 */
export async function getSchedule(year: string = SEASON): Promise<Race[]> {
  const data = await getJson<{ MRData: { RaceTable: { Races: Race[] } } }>(`${year}.json`)
  const races = data?.MRData?.RaceTable?.Races ?? []
  return races.length > 0 ? races : (STATIC_CALENDARS[year] ?? [])
}

export interface DisplaySchedule {
  season: string
  races: Race[]
  /** True when the current season is over and this is the next one's calendar. */
  isNext: boolean
  /** True when no session times are published yet (every time shows as TBC). */
  timesTbc: boolean
}

/**
 * The calendar the schedule pages should show: the current season's, or — once
 * its final round has finished — the next season's, if that calendar is known.
 */
export async function getDisplaySchedule(now: number = Date.now()): Promise<DisplaySchedule> {
  const current = await getSchedule()
  let season = SEASON
  let races = current
  let isNext = false
  if (isSeasonComplete(current, now)) {
    const upcoming = await getSchedule(nextSeason(SEASON))
    if (upcoming.length > 0) {
      season = nextSeason(SEASON)
      races = upcoming
      isNext = true
    }
  }
  return { season, races, isNext, timesTbc: races.length > 0 && races.every((r) => !r.time) }
}

export interface RacePodium {
  round: string
  raceName: string
  date: string
  circuitName: string
  country: string
  podium: RaceResult[] // finishers P1–P3, ordered by position
}

// Per-race podiums for a whole season. The Jolpica API caps `limit` at 100, so
// rather than paginate the full results we hit the compact position endpoints
// (/results/1, /2, /3) — each returns one row per race — and merge them by round.
export async function getSeasonPodiums(year: string): Promise<RacePodium[]> {
  const pages = await Promise.all(
    [1, 2, 3].map((p) =>
      getJson<{ MRData: { RaceTable: { Races: Race[] } } }>(`${year}/results/${p}.json`),
    ),
  )

  const byRound = new Map<string, RacePodium>()
  for (const page of pages) {
    for (const r of page?.MRData?.RaceTable?.Races ?? []) {
      let entry = byRound.get(r.round)
      if (!entry) {
        entry = {
          round: r.round,
          raceName: r.raceName,
          date: r.date,
          circuitName: r.Circuit.circuitName,
          country: r.Circuit.Location.country,
          podium: [],
        }
        byRound.set(r.round, entry)
      }
      if (r.Results?.[0]) entry.podium.push(r.Results[0])
    }
  }

  return [...byRound.values()]
    .map((e) => ({ ...e, podium: e.podium.sort((a, b) => Number(a.position) - Number(b.position)) }))
    .sort((a, b) => Number(b.round) - Number(a.round)) // most recent first
}

// ── Pole positions (qualifying P1) per round ────────────────────────────────

export interface RacePole {
  round: string
  raceName: string
  date: string
  driver: ApiDriver
  constructorId: string
}

// One row per completed qualifying session — the compact /qualifying/1 endpoint
// returns only the P1 driver of each round (same trick as getSeasonPodiums).
export async function getSeasonPoles(year: string): Promise<RacePole[]> {
  type QualiRace = Race & { QualifyingResults?: { Driver: ApiDriver; Constructor: ApiConstructor }[] }
  const data = await getJson<{ MRData: { RaceTable: { Races: QualiRace[] } } }>(
    `${year}/qualifying/1.json?limit=100`,
  )
  const out: RacePole[] = []
  for (const r of data?.MRData?.RaceTable?.Races ?? []) {
    const p1 = r.QualifyingResults?.[0]
    if (p1) {
      out.push({
        round: r.round,
        raceName: r.raceName,
        date: r.date,
        driver: p1.Driver,
        constructorId: p1.Constructor.constructorId,
      })
    }
  }
  return out.sort((a, b) => Number(a.round) - Number(b.round))
}

// ── Current grid (for pick lists) ────────────────────────────────────────────

export interface GridDriver {
  driverId: string
  name: string
  code?: string
  constructorId: string
  teamName: string
}

// The season's drivers with their current team, ordered by championship position
// (standings carry the constructor). Falls back to the plain driver list for the
// pre-season window when no standings exist yet.
export async function getGridDrivers(): Promise<GridDriver[]> {
  const { standings } = await getDriverStandings()
  if (standings.length > 0) {
    return standings.map((s) => {
      const team = s.Constructors[s.Constructors.length - 1]
      return {
        driverId: s.Driver.driverId,
        name: `${s.Driver.givenName} ${s.Driver.familyName}`,
        code: s.Driver.code,
        constructorId: team?.constructorId ?? '',
        teamName: team?.name ?? '',
      }
    })
  }
  const data = await getJson<{ MRData: { DriverTable: { Drivers: ApiDriver[] } } }>(
    `${SEASON}/drivers.json?limit=100`,
  )
  return (data?.MRData?.DriverTable?.Drivers ?? []).map((d) => ({
    driverId: d.driverId,
    name: `${d.givenName} ${d.familyName}`,
    code: d.code,
    constructorId: '',
    teamName: '',
  }))
}

// ── Past-season final standings (completed years) ──────────────────────────────

export interface PastSeason {
  year: string
  drivers: DriverStanding[]
  constructors: ConstructorStanding[]
  podiums: RacePodium[]
}

// Finished seasons, saved once by scripts/snapshot-past-seasons.mjs (each checked
// complete). Reading them from the repo keeps ~65 Jolpica calls out of every
// build; Vercel's build machines were rate-limited on them and the /results
// archive shipped with blank seasons. Seasons not in the snapshot are fetched.
const PAST_SEASONS = pastSeasonsSnapshot as unknown as Record<string, PastSeason>

export async function getPastSeason(year: string): Promise<PastSeason> {
  const saved = PAST_SEASONS[year]
  if (saved) return saved
  const [driverData, constructorData, podiums] = await Promise.all([
    getJson<{ MRData: { StandingsTable: { StandingsLists: { DriverStandings: DriverStanding[] }[] } } }>(
      `${year}/driverStandings.json`,
    ),
    getJson<{ MRData: { StandingsTable: { StandingsLists: { ConstructorStandings: ConstructorStanding[] }[] } } }>(
      `${year}/constructorStandings.json`,
    ),
    getSeasonPodiums(year),
  ])
  return {
    year,
    drivers: driverData?.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings ?? [],
    constructors: constructorData?.MRData?.StandingsTable?.StandingsLists?.[0]?.ConstructorStandings ?? [],
    podiums,
  }
}

export async function getLastRaceResults(): Promise<Race | null> {
  const data = await getJson<{ MRData: { RaceTable: { Races: Race[] } } }>(
    `${SEASON}/last/results.json`,
  )
  return data?.MRData?.RaceTable?.Races?.[0] ?? null
}

// ── Per-driver, per-race points breakdown ─────────────────────────────────────

export interface DriverRaceEntry {
  round: string
  raceName: string
  country: string
  position: string // finishing position ("18") or classification code ("R", "D")
  status: string // "Finished", "+1 Lap", "Accident", "Engine", …
  points: number // total points from this round (race + sprint)
  racePoints: number
  sprintPoints: number
  hasSprint: boolean
  dnf: boolean // did not finish / not classified
}

// A driver is "DNF" when the API classifies them with a non-numeric positionText
// ("R" retired, "D" disqualified, "E" excluded, "W" withdrawn, "F" failed to qualify).
function isDnf(positionText: string | undefined, status: string): boolean {
  if (positionText && /^\d+$/.test(positionText)) return false
  if (status === 'Finished' || /^\+\d+ Lap/.test(status)) return false
  return true
}

// Fetch every result row for a season, one page at a time (Jolpica caps limit at
// 100 and rate-limits bursts). Throws when any page couldn't be fetched, so a
// partial season is never presented as the whole thing.
async function fetchAllResultRaces(
  endpoint: 'results' | 'sprint',
  year: string,
): Promise<Race[]> {
  type ApiPage = { MRData: { total: string; RaceTable: { Races: Race[] } } }
  const { items, complete } = await collectPages(async (offset) => {
    const page = await getJson<ApiPage>(`${year}/${endpoint}.json?limit=100&offset=${offset}`)
    return page ? { total: Number(page.MRData.total) || 0, items: page.MRData.RaceTable.Races ?? [] } : null
  }, 100)
  if (!complete) throw new UpstreamDataError(`Incomplete ${year} ${endpoint} results from Jolpica`)
  return items
}

// Build a map of driverId → their round-by-round scoring for the season. Includes
// rounds where the driver retired (DNF) or scored zero, and folds in sprint points
// so the per-round totals reconcile with the championship standings.
export async function getSeasonDriverBreakdowns(
  year: string,
): Promise<Record<string, DriverRaceEntry[]>> {
  const [raceRaces, sprintRaces] = await Promise.all([
    fetchAllResultRaces('results', year),
    fetchAllResultRaces('sprint', year),
  ])

  const byDriver = new Map<string, Map<string, DriverRaceEntry>>()

  const ensure = (driverId: string, race: Race): DriverRaceEntry => {
    let rounds = byDriver.get(driverId)
    if (!rounds) {
      rounds = new Map()
      byDriver.set(driverId, rounds)
    }
    let entry = rounds.get(race.round)
    if (!entry) {
      entry = {
        round: race.round,
        raceName: race.raceName,
        country: race.Circuit.Location.country,
        position: '',
        status: '',
        points: 0,
        racePoints: 0,
        sprintPoints: 0,
        hasSprint: false,
        dnf: false,
      }
      rounds.set(race.round, entry)
    }
    return entry
  }

  for (const race of raceRaces) {
    for (const res of race.Results ?? []) {
      const entry = ensure(res.Driver.driverId, race)
      entry.position = res.positionText ?? res.position
      entry.status = res.status
      entry.racePoints = Number(res.points) || 0
      entry.points += entry.racePoints
      entry.dnf = isDnf(res.positionText, res.status)
    }
  }

  for (const race of sprintRaces) {
    for (const res of (race as Race & { SprintResults?: RaceResult[] }).SprintResults ?? []) {
      const entry = ensure(res.Driver.driverId, race)
      entry.sprintPoints = Number(res.points) || 0
      entry.points += entry.sprintPoints
      entry.hasSprint = true
    }
  }

  const out: Record<string, DriverRaceEntry[]> = {}
  for (const [driverId, rounds] of byDriver) {
    out[driverId] = [...rounds.values()].sort((a, b) => Number(a.round) - Number(b.round))
  }
  return out
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const TEAM_COLORS: Record<string, string> = {
  red_bull: '#1e41ff',
  ferrari: '#dc0000',
  mercedes: '#00d2be',
  mclaren: '#ff8000',
  aston_martin: '#229971',
  alpine: '#0093cc',
  williams: '#005aff',
  rb: '#6692ff',
  sauber: '#52e252',
  haas: '#b6babd',
  audi: '#bb0a30',
  cadillac: '#d4a017',
}

export function teamColor(constructorId: string): string {
  return TEAM_COLORS[constructorId] ?? '#d4a017'
}

export function formatRaceDate(date: string): string {
  try {
    return new Date(date + 'T00:00:00Z').toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    })
  } catch {
    return date
  }
}

export function isPast(date: string): boolean {
  return new Date(date + 'T23:59:59Z').getTime() < Date.now()
}
