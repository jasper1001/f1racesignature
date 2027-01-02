// Snapshot finished F1 seasons from Jolpica into lib/pastSeasons.json.
//
// Finished seasons never change, yet the /results archive used to fetch ~65 of
// them from Jolpica on every build. Vercel's build machines hit Jolpica's rate
// limit and the archive shipped with blank seasons. The site now reads these
// seasons from the committed snapshot and only calls Jolpica for the live one.
//
// Usage: node scripts/snapshot-past-seasons.mjs [fromYear] [toYear]
//   defaults: 2013 .. last calendar year. Years already in the file are skipped
//   (add --force to refetch them); it saves after every season, so a rate-limited
//   run can simply be started again later.
// Run it once a season has finished (its final race is over), then commit the JSON.
// The script refuses to write a season it can't verify as complete.

import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const BASE = 'https://api.jolpi.ca/ergast/f1'
// Jolpica 403s Node's default User-Agent; send a generic one (no owner info).
const USER_AGENT = 'Mozilla/5.0 (compatible; f1-data-client/1.0)'
const OUT = fileURLToPath(new URL('../lib/pastSeasons.json', import.meta.url))

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function getJson(path) {
  for (let attempt = 0; attempt < 6; attempt++) {
    if (attempt > 0) await sleep(2000 * attempt)
    try {
      const res = await fetch(`${BASE}/${path}`, { headers: { 'User-Agent': USER_AGENT } })
      if (res.ok) {
        const data = await res.json()
        if (data?.MRData) {
          await sleep(300) // stay under Jolpica's ~4 requests/second burst limit
          return data
        }
      } else if (res.status === 429) {
        console.warn(`  429 rate-limited on ${path} (attempt ${attempt + 1})`)
      } else if (res.status < 500) {
        throw new Error(`HTTP ${res.status} for ${path}`)
      }
    } catch (err) {
      if (String(err.message).startsWith('HTTP ')) throw err
    }
  }
  throw new Error(`Jolpica request failed after retries: ${path}`)
}

// Same shape and ordering as getPastSeason() / getSeasonPodiums() in lib/f1api.ts.
async function snapshotSeason(year) {
  const schedule = await getJson(`${year}.json?limit=100`)
  const raceCount = schedule.MRData.RaceTable.Races.length
  const drivers = (await getJson(`${year}/driverStandings.json`)).MRData.StandingsTable.StandingsLists[0]?.DriverStandings ?? []
  const constructors = (await getJson(`${year}/constructorStandings.json`)).MRData.StandingsTable.StandingsLists[0]?.ConstructorStandings ?? []

  const byRound = new Map()
  for (const p of [1, 2, 3]) {
    const page = await getJson(`${year}/results/${p}.json?limit=100`)
    for (const r of page.MRData.RaceTable.Races) {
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
  const podiums = [...byRound.values()]
    .map((e) => ({ ...e, podium: e.podium.sort((a, b) => Number(a.position) - Number(b.position)) }))
    .sort((a, b) => Number(b.round) - Number(a.round))

  // Completeness: every round of the season has a full podium, and both tables exist.
  const problems = []
  if (raceCount === 0) problems.push('no races in schedule')
  if (drivers.length < 10) problems.push(`only ${drivers.length} driver standings`)
  if (constructors.length < 5) problems.push(`only ${constructors.length} constructor standings`)
  if (podiums.length !== raceCount) problems.push(`${podiums.length}/${raceCount} rounds have results`)
  const short = podiums.filter((p) => p.podium.length !== 3).map((p) => p.round)
  if (short.length) problems.push(`rounds without 3 podium finishers: ${short.join(', ')}`)
  if (problems.length) throw new Error(`${year} incomplete: ${problems.join('; ')}`)

  return { year: String(year), drivers, constructors, podiums }
}

const lastYear = new Date().getUTCFullYear() - 1
const args = process.argv.slice(2)
const force = args.includes('--force')
const [fromArg, toArg] = args.filter((a) => a !== '--force')
const from = Number(fromArg ?? 2013)
const to = Number(toArg ?? lastYear)

const out = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {}
const save = () => {
  const sorted = Object.fromEntries(Object.keys(out).sort().map((k) => [k, out[k]]))
  writeFileSync(OUT, JSON.stringify(sorted) + '\n')
}
for (let y = from; y <= to; y++) {
  if (out[String(y)] && !force) {
    console.log(`${y}: already in snapshot, skipped`)
    continue
  }
  const season = await snapshotSeason(y)
  out[String(y)] = season
  save()
  console.log(`${y}: ${season.podiums.length} rounds, ${season.drivers.length} drivers, ${season.constructors.length} teams`)
}
console.log(`lib/pastSeasons.json holds ${Object.keys(out).length} seasons`)
