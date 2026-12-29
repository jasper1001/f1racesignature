import type { Metadata } from 'next'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import {
  getSeason,
  getDriverStandings,
  getConstructorStandings,
  getLastRaceResults,
  getPastSeason,
  getSeasonPodiums,
  getSeasonDriverBreakdowns,
  getSchedule,
  teamColor,
  formatRaceDate,
} from '@/lib/f1api'
import { isSeasonComplete, nextSeason, weekendLabel } from '@/lib/season'
import type { DriverStanding, ConstructorStanding, RacePodium } from '@/lib/f1api'
import { findStudioLapsForWinners } from '@/lib/serverData'
import { DriverStandingsTable } from '@/components/results/DriverStandingsTable'
import { ShareCardButton } from '@/components/ShareCardButton'
import type { PodiumCardSpec, StandingsCardSpec } from '@/lib/resultCards'
import { SITE_URL } from '@/lib/site'

export const revalidate = 3600

type StudioLink = { driverId: string; raceId: string }

export async function generateMetadata(): Promise<Metadata> {
  const [season, { round, standings }, schedule] = await Promise.all([getSeason(), getDriverStandings(), getSchedule()])
  const leader = standings[0]
  const final = isSeasonComplete(schedule, Date.now()) && standings.length > 0
  const roundSuffix = final ? ' — Final' : round && round !== '0' ? ` — After Round ${round}` : ''
  const title = `F1 ${season} Standings & Results${roundSuffix}`
  const description = !leader
    ? `F1 ${season} results, driver and constructor standings, and the full race calendar — real data, updated after every race.`
    : final
      ? `Final ${season} Formula 1 standings: ${leader.Driver.givenName} ${leader.Driver.familyName} is world champion on ${leader.points} points after ${round} rounds. Full driver and constructor standings and every race result — real F1 data.`
      : `Live ${season} Formula 1 standings: ${leader.Driver.givenName} ${leader.Driver.familyName} leads on ${leader.points} points after round ${round}. Full driver and constructor standings, latest results, and the race calendar — real F1 data, updated automatically.`
  return {
    title,
    description,
    keywords: [
      `F1 ${season} standings`, `Formula 1 ${season} results`, `F1 driver standings ${season}`,
      `F1 constructor standings ${season}`, `Formula 1 championship ${season}`, 'F1 race results',
      `F1 points table ${season}`, `Formula 1 season ${season}`, final ? `F1 ${season} champion` : 'F1 live standings',
    ],
    alternates: { canonical: '/results' },
    openGraph: {
      title,
      description,
      url: '/results',
      type: 'website',
      siteName: 'F1RaceSignature',
      locale: 'en_US',
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: `F1 ${season} Season Standings — F1RaceSignature` }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/opengraph-image'],
    },
  }
}

export default async function ResultsPage() {
  const season = await getSeason()
  const pastYears = Array.from({ length: 13 }, (_, i) => String(Number(season) - 1 - i))

  const upcomingSeason = nextSeason(season)
  const [schedule, nextSchedule, driverData, constructors, lastRace, podiums, breakdowns, ...pastSeasons] = await Promise.all([
    getSchedule(),
    getSchedule(upcomingSeason),
    getDriverStandings(),
    getConstructorStandings(),
    getLastRaceResults(),
    getSeasonPodiums(season),
    getSeasonDriverBreakdowns(season),
    ...pastYears.map((y) => getPastSeason(y)),
  ])

  const { round, standings: drivers } = driverData
  const final = isSeasonComplete(schedule, Date.now()) && drivers.length > 0
  const opener = schedule[0]
  // After the last round the calendar card points at next season's schedule.
  const calendarSeason = final && nextSchedule.length > 0 ? upcomingSeason : season
  const calendarOpener = final ? nextSchedule[0] : undefined

  // Match each current-season winner to a curated Studio lap — but only where we
  // actually have real telemetry for that driver + circuit + year.
  const studioLinks = findStudioLapsForWinners(
    podiums
      .filter((p) => p.podium[0])
      .map((p) => ({ round: p.round, familyName: p.podium[0].Driver.familyName, circuitName: p.circuitName })),
    Number(season),
  )

  // Shareable card specs (plain data; rendered to PNG client-side on demand).
  const leader = drivers[0]
  const standingsCard: StandingsCardSpec | null = drivers.length
    ? {
        type: 'standings',
        eyebrow: final ? `Formula 1 ${season} · Final` : round !== '0' ? `Formula 1 ${season} · After Round ${round}` : `Formula 1 ${season}`,
        title: final ? 'Final Driver Standings' : 'Driver Standings',
        sub: leader
          ? final
            ? `${leader.Driver.givenName} ${leader.Driver.familyName} — world champion on ${leader.points} points`
            : `${leader.Driver.givenName} ${leader.Driver.familyName} leads on ${leader.points} points`
          : undefined,
        credit: 'Real F1 data · Jolpica API',
        rows: drivers.slice(0, 10).map((d) => ({
          pos: d.position,
          name: `${d.Driver.givenName} ${d.Driver.familyName}`,
          color: teamColor(d.Constructors[0]?.constructorId ?? ''),
          points: d.points,
        })),
      }
    : null

  const teamLeader = constructors[0]
  const constructorsCard: StandingsCardSpec | null = constructors.length
    ? {
        type: 'standings',
        eyebrow: final ? `Formula 1 ${season} · Final` : round !== '0' ? `Formula 1 ${season} · After Round ${round}` : `Formula 1 ${season}`,
        title: final ? 'Final Constructor Standings' : 'Constructor Standings',
        sub: teamLeader
          ? final
            ? `${teamLeader.Constructor.name} — constructors' champion on ${teamLeader.points} points`
            : `${teamLeader.Constructor.name} leads on ${teamLeader.points} points`
          : undefined,
        credit: 'Real F1 data · Jolpica API',
        rows: constructors.slice(0, 10).map((c) => ({
          pos: c.position,
          name: c.Constructor.name,
          color: teamColor(c.Constructor.constructorId),
          points: c.points,
        })),
      }
    : null

  const lastRaceCard: PodiumCardSpec | null =
    lastRace?.Results && lastRace.Results.length >= 3
      ? {
          type: 'podium',
          eyebrow: `Formula 1 ${season} · Round ${lastRace.round}`,
          title: lastRace.raceName,
          sub: `${lastRace.Circuit.circuitName} · ${formatRaceDate(lastRace.date)}`,
          credit: 'Real F1 data · Jolpica API',
          rows: lastRace.Results.slice(0, 3).map((r) => ({
            name: `${r.Driver.givenName} ${r.Driver.familyName}`,
            team: r.Constructor.name,
            color: teamColor(r.Constructor.constructorId),
            detail: `${r.Time?.time ?? r.status} · +${r.points} pts`,
          })),
        }
      : null

  const standingsJsonLd = drivers.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `F1 ${season} Driver Standings`,
        numberOfItems: drivers.length,
        itemListElement: drivers.slice(0, 20).map((d, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: `${d.Driver.givenName} ${d.Driver.familyName} — ${d.points} pts`,
        })),
      }
    : null

  return (
    <>
      {standingsJsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(standingsJsonLd) }} />
      )}
      <Header />
      <main className="pt-14 min-h-screen">
        {/* Hero */}
        <div className="relative py-16 md:py-20 border-b border-[#0f0f0f] overflow-hidden">
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
              backgroundSize: '60px 60px',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 60% 40% at 50% 50%, rgba(212,160,23,0.05) 0%, transparent 70%)',
            }}
          />
          <div className="relative max-w-4xl mx-auto px-6 text-center">
            <p className="text-[#d4a017] text-xs font-medium uppercase tracking-widest mb-4">
              {final ? 'Final · Real F1 Data' : 'Live · Real F1 Data'}
            </p>
            <h1
              className="text-4xl md:text-6xl text-white mb-4 font-display"
            >
              {season} Season
            </h1>
            <p className="text-white/65 text-base md:text-lg max-w-xl mx-auto">
              {final
                ? `Final driver and constructor standings and every race result — all ${round} rounds complete.`
                : <>Driver and constructor standings, race results, and the full calendar —{round !== '0' ? ` after round ${round}.` : ' updated automatically.'}</>}
            </p>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-16">
          {drivers.length === 0 ? (
            <div className="text-center py-20">
              {opener && Date.now() < new Date(`${opener.date}T00:00:00Z`).getTime() ? (
                <>
                  <p className="text-white text-lg font-display mb-2">The {season} season starts soon</p>
                  <p className="text-white/65 text-sm mb-6">
                    Standings appear here after round 1 — the {opener.raceName}, {weekendLabel(opener)} {season}.
                  </p>
                  <a href="/schedule" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#d4a017] text-black text-sm font-semibold hover:bg-[#e8b84b] transition-colors">
                    See the {season} schedule
                  </a>
                </>
              ) : (
                <p className="text-white/65 text-sm">
                  Live standings are temporarily unavailable. Please check back shortly.
                </p>
              )}
            </div>
          ) : (
            <>
              {/* Champion banner — once the final round has run */}
              {final && leader && (
                <section className="rounded-2xl border border-[#d4a017]/30 bg-gradient-to-br from-[#d4a017]/[0.08] to-transparent p-6 md:p-8">
                  <p className="text-[#d4a017] text-xs font-mono uppercase tracking-widest mb-3">{season} World Champions</p>
                  <div className="grid sm:grid-cols-2 gap-5">
                    <div className="flex items-center gap-4">
                      <span className="w-1.5 h-12 rounded-full" style={{ background: teamColor(leader.Constructors.at(-1)?.constructorId ?? '') }} aria-hidden="true" />
                      <div>
                        <p className="text-white/65 text-xs uppercase tracking-wider mb-1">Drivers</p>
                        <p className="text-white text-2xl md:text-3xl font-display">{leader.Driver.givenName} {leader.Driver.familyName}</p>
                        <p className="text-white/75 text-sm font-mono mt-1">
                          {leader.Constructors.at(-1)?.name} · {leader.points} pts · {leader.wins} wins
                        </p>
                      </div>
                    </div>
                    {teamLeader && (
                      <div className="flex items-center gap-4">
                        <span className="w-1.5 h-12 rounded-full" style={{ background: teamColor(teamLeader.Constructor.constructorId) }} aria-hidden="true" />
                        <div>
                          <p className="text-white/65 text-xs uppercase tracking-wider mb-1">Constructors</p>
                          <p className="text-white text-2xl md:text-3xl font-display">{teamLeader.Constructor.name}</p>
                          <p className="text-white/75 text-sm font-mono mt-1">{teamLeader.points} pts · {teamLeader.wins} wins</p>
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* Latest race podium */}
              {lastRace?.Results && lastRace.Results.length >= 3 && (
                <section>
                  <div className="flex items-start justify-between gap-4">
                    <SectionHeading
                      eyebrow={final ? 'Final Race' : 'Most Recent Race'}
                      title={lastRace.raceName}
                      sub={`${lastRace.Circuit.circuitName} · ${formatRaceDate(lastRace.date)}`}
                    />
                    {lastRaceCard && (
                      <ShareCardButton
                        spec={lastRaceCard}
                        filename={`f1racesignature-${season}-round-${lastRace.round}-podium.png`}
                        shareText={`${lastRace.raceName} podium: ${lastRace.Results.slice(0, 3).map((r, i) => `${i + 1}. ${r.Driver.familyName}`).join('  ')} 🏁 ${SITE_URL}/results`}
                      />
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
                    {lastRace.Results.slice(0, 3).map((r, i) => {
                      const color = teamColor(r.Constructor.constructorId)
                      const medal = ['1st', '2nd', '3rd'][i]
                      return (
                        <div
                          key={r.Driver.driverId}
                          className="rounded-xl p-4 border border-[#1a1a1a] bg-[#0a0a0a]"
                          style={{ borderLeftColor: color, borderLeftWidth: 3 }}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[#d4a017] text-xs font-mono font-semibold">{medal}</span>
                            <span className="text-white/65 text-[10px] font-mono uppercase">
                              {r.Constructor.name}
                            </span>
                          </div>
                          <div className="text-white font-semibold">
                            {r.Driver.givenName} {r.Driver.familyName}
                          </div>
                          <div className="text-white/65 text-xs mt-1 font-mono">
                            {r.Time?.time ?? r.status} · +{r.points} pts
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </section>
              )}

              {/* Driver standings */}
              <section>
                <div className="flex items-start justify-between gap-4">
                  <SectionHeading eyebrow="Championship" title={final ? 'Final Driver Standings' : 'Driver Standings'} />
                  {standingsCard && (
                    <ShareCardButton
                      spec={standingsCard}
                      filename={`f1racesignature-${season}-driver-standings.png`}
                      shareText={
                        leader
                          ? final
                            ? `F1 ${season} final standings: ${leader.Driver.givenName} ${leader.Driver.familyName} is world champion on ${leader.points} pts 🏁 ${SITE_URL}/results`
                            : `F1 ${season} standings after round ${round}: ${leader.Driver.givenName} ${leader.Driver.familyName} leads on ${leader.points} pts 🏁 ${SITE_URL}/results`
                          : `F1 ${season} driver standings 🏁 ${SITE_URL}/results`
                      }
                    />
                  )}
                </div>
                <p className="text-white/65 text-sm mt-1">Tap a driver to see their points from every race.</p>
                <div className="mt-6">
                  <DriverStandingsTable drivers={drivers} breakdowns={breakdowns} />
                </div>
              </section>

              {/* Constructor standings */}
              {constructors.length > 0 && (
                <section>
                  <div className="flex items-start justify-between gap-4">
                    <SectionHeading eyebrow="Championship" title={final ? 'Final Constructor Standings' : 'Constructor Standings'} />
                    {constructorsCard && (
                      <ShareCardButton
                        spec={constructorsCard}
                        filename={`f1racesignature-${season}-constructor-standings.png`}
                        shareText={
                          teamLeader
                            ? final
                              ? `F1 ${season} final constructor standings: ${teamLeader.Constructor.name} are champions on ${teamLeader.points} pts 🏁 ${SITE_URL}/results`
                              : `F1 ${season} constructor standings after round ${round}: ${teamLeader.Constructor.name} leads on ${teamLeader.points} pts 🏁 ${SITE_URL}/results`
                            : `F1 ${season} constructor standings 🏁 ${SITE_URL}/results`
                        }
                      />
                    )}
                  </div>
                  <div className="mt-6">
                    <ConstructorStandingsGrid constructors={constructors} />
                  </div>
                </section>
              )}

              {/* Race results (current season) */}
              {podiums.length > 0 && (
                <section>
                  <SectionHeading
                    eyebrow="Race by Race"
                    title={`${season} Race Results`}
                    sub={final
                      ? `All ${podiums.length} rounds — winner and podium for each.`
                      : `${podiums.length} ${podiums.length === 1 ? 'round' : 'rounds'} completed — winner and podium for each.`}
                  />
                  <div className="mt-6">
                    <RaceResultsList podiums={podiums} studioLinks={studioLinks} />
                  </div>
                </section>
              )}

              {/* Calendar CTA — full schedule lives on its own page */}
              <section>
                <a
                  href="/schedule"
                  className="group block rounded-2xl border border-[#1a1a1a] bg-[#0a0a0a] p-6 md:p-8 hover:border-[#d4a017]/40 transition-colors relative overflow-hidden"
                >
                  <div
                    className="absolute inset-0 opacity-[0.04]"
                    style={{
                      backgroundImage:
                        'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
                      backgroundSize: '40px 40px',
                    }}
                  />
                  <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                    <div>
                      <p className="text-[#d4a017] text-xs font-medium uppercase tracking-widest mb-2">Calendar</p>
                      <h2 className="text-2xl md:text-3xl text-white font-display">
                        {calendarSeason} Race Schedule
                      </h2>
                      <p className="text-white/65 text-sm mt-2 max-w-md">
                        {calendarOpener
                          ? `${nextSchedule.length} rounds, starting with the ${calendarOpener.raceName} on ${weekendLabel(calendarOpener)} ${calendarSeason}. Session times shown in your local timezone as they're confirmed.`
                          : 'Every Grand Prix with Practice, Qualifying, Sprint and Race times — converted to your local timezone, plus a live countdown to the next session.'}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-2 px-5 py-3 bg-white/5 text-white font-medium rounded-xl border border-white/10 group-hover:bg-[#d4a017] group-hover:text-black group-hover:border-[#d4a017] transition-all whitespace-nowrap self-start">
                      View Full Schedule
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M3 7h8M8 4l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </div>
                </a>
              </section>

              {/* Past seasons */}
              {pastSeasons.some((s) => s.drivers.length > 0) && (
                <section>
                  <SectionHeading eyebrow="The Archive" title="Past Seasons" sub="Final standings from previous championships." />
                  <div className="mt-6 space-y-3">
                    {pastSeasons.map((s) =>
                      s.drivers.length === 0 ? null : (
                        <PastSeasonPanel key={s.year} season={s} />
                      ),
                    )}
                  </div>
                </section>
              )}

              <p className="text-center text-white/65 text-xs pt-4">
                Data via the Jolpica F1 API (Ergast successor). Updates hourly.
              </p>
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  )
}

function SectionHeading({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <div>
      <p className="text-[#d4a017] text-xs font-medium uppercase tracking-widest mb-2">{eyebrow}</p>
      <h2 className="text-2xl md:text-3xl text-white font-display">
        {title}
      </h2>
      {sub && <p className="text-white/65 text-sm mt-1">{sub}</p>}
    </div>
  )
}

function ConstructorStandingsGrid({ constructors }: { constructors: ConstructorStanding[] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {constructors.map((c) => {
        const color = teamColor(c.Constructor.constructorId)
        return (
          <div
            key={c.Constructor.constructorId}
            className="flex items-center justify-between rounded-xl border border-[#161616] bg-[#0a0a0a] px-4 py-3"
            style={{ borderLeftColor: color, borderLeftWidth: 3 }}
          >
            <div className="flex items-center gap-3">
              <span className="text-white/65 font-mono text-sm w-5">{c.position}</span>
              <span className="text-white font-medium text-sm">{c.Constructor.name}</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-white/65 text-xs font-mono hidden sm:inline">{c.wins} wins</span>
              <span className="text-white font-mono font-semibold text-sm">{c.points}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function RaceResultsList({
  podiums,
  studioLinks,
}: {
  podiums: RacePodium[]
  studioLinks?: Record<string, StudioLink>
}) {
  const medalColor = ['#d4a017', '#b8b8b8', '#cd7f32'] // gold, silver, bronze
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
      {podiums.map((race) => {
        const studio = studioLinks?.[race.round]
        const year = race.date.slice(0, 4)
        const raceCard: PodiumCardSpec = {
          type: 'podium',
          eyebrow: `Formula 1 ${year} · Round ${race.round}`,
          title: race.raceName,
          sub: `${race.circuitName} · ${formatRaceDate(race.date)}`,
          credit: 'Real F1 data · Jolpica API',
          rows: race.podium.map((r) => ({
            name: `${r.Driver.givenName} ${r.Driver.familyName}`,
            team: r.Constructor.name,
            color: teamColor(r.Constructor.constructorId),
          })),
        }
        return (
          <div key={race.round} className="rounded-xl border border-[#161616] bg-[#0a0a0a] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#141414]">
              <div className="min-w-0">
                <span className="text-white text-sm font-medium">
                  {race.raceName.replace('Grand Prix', 'GP')}
                </span>
                <span className="text-white/65 text-xs ml-2 font-mono">{race.country}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-white/65 text-[10px] font-mono uppercase tracking-wider">
                  Rnd {race.round} · {formatRaceDate(race.date)}
                </span>
                <ShareCardButton
                  compact
                  spec={raceCard}
                  filename={`f1racesignature-${year}-round-${race.round}-podium.png`}
                  shareText={`${year} ${race.raceName} podium: ${race.podium.map((r, i) => `${i + 1}. ${r.Driver.familyName}`).join('  ')} 🏁 ${SITE_URL}/results`}
                />
              </div>
            </div>
            <div className="divide-y divide-[#0d0d0d]">
              {race.podium.map((r, i) => {
                const color = teamColor(r.Constructor.constructorId)
                return (
                  <div key={r.Driver.driverId} className="flex items-center gap-3 px-4 py-2">
                    <span
                      className="text-[11px] font-mono font-semibold w-4 text-center shrink-0"
                      style={{ color: medalColor[i] ?? '#777777' }}
                    >
                      {r.position}
                    </span>
                    <span className="w-1 h-4 rounded-full shrink-0" style={{ backgroundColor: color }} />
                    <span className="text-white text-sm font-medium truncate">
                      {r.Driver.givenName} {r.Driver.familyName}
                    </span>
                    <span className="text-white/65 text-[10px] font-mono ml-auto shrink-0 hidden sm:inline">
                      {r.Constructor.name}
                    </span>
                  </div>
                )
              })}
            </div>
            {studio && (
              <a
                href={`/studio?driver=${studio.driverId}&race=${studio.raceId}`}
                className="group flex items-center justify-center gap-1.5 px-4 py-2.5 border-t border-[#141414] text-[#d4a017] text-[10px] font-mono uppercase tracking-wider hover:bg-[#d4a017]/10 transition-colors"
              >
                View winner&apos;s lap in Studio
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none" className="transition-transform group-hover:translate-x-0.5">
                  <path d="M3 7h8M8 4l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            )}
          </div>
        )
      })}
    </div>
  )
}

function PastSeasonPanel({ season }: { season: { year: string; drivers: DriverStanding[]; constructors: ConstructorStanding[]; podiums: RacePodium[] } }) {
  const champ = season.drivers[0]
  const champColor = teamColor(champ?.Constructors[0]?.constructorId ?? '')
  const teamChamp = season.constructors[0]

  return (
    <details className="group rounded-xl border border-[#161616] bg-[#0a0a0a] overflow-hidden">
      <summary className="flex items-center justify-between gap-4 px-4 py-4 cursor-pointer list-none select-none hover:bg-white/[0.02] transition-colors">
        <div className="flex items-center gap-4 min-w-0">
          <span
            className="text-2xl md:text-3xl text-white shrink-0 font-display"
          >
            {season.year}
          </span>
          {champ && (
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 rounded-full shrink-0" style={{ backgroundColor: champColor }} />
                <span className="text-white text-sm font-medium truncate">
                  {champ.Driver.givenName} {champ.Driver.familyName}
                </span>
                <span className="text-[#d4a017] text-[10px] font-mono uppercase tracking-wider shrink-0">Champion</span>
              </div>
              {teamChamp && (
                <p className="text-white/65 text-xs mt-1 truncate">
                  Constructors: {teamChamp.Constructor.name}
                </p>
              )}
            </div>
          )}
        </div>
        <svg
          width="16" height="16" viewBox="0 0 16 16" fill="none"
          className="text-white/65 shrink-0 transition-transform duration-200 group-open:rotate-180"
          aria-hidden="true"
        >
          <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>

      <div className="px-4 pb-4 pt-1 space-y-5 border-t border-[#141414]">
        <div className="pt-4">
          <p className="text-white/65 text-[11px] font-mono uppercase tracking-wider mb-3">Driver Standings</p>
          <DriverStandingsTable drivers={season.drivers} />
        </div>
        {season.constructors.length > 0 && (
          <div>
            <p className="text-white/65 text-[11px] font-mono uppercase tracking-wider mb-3">Constructor Standings</p>
            <ConstructorStandingsGrid constructors={season.constructors} />
          </div>
        )}
        {season.podiums.length > 0 && (
          <div>
            <p className="text-white/65 text-[11px] font-mono uppercase tracking-wider mb-3">Race Results</p>
            <RaceResultsList podiums={season.podiums} />
          </div>
        )}
      </div>
    </details>
  )
}
