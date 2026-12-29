import Link from 'next/link'
import type { ConstructorStanding, DriverStanding, Race } from '@/lib/f1api'
import { teamColor } from '@/lib/f1api'
import { weekendLabel } from '@/lib/season'
import { ArrowRightIcon } from '@/components/ui/ArrowRightIcon'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { OpenerCountdown } from './OpenerCountdown'

interface Props {
  season: string
  rounds: number
  standings: DriverStanding[]
  constructorChampion: ConstructorStanding | null
  next: { season: string; races: Race[]; testing?: string } | null
  reviewHref?: string
}

const raceShortName = (r: Race) => r.raceName.replace(/\s*Grand Prix\s*/i, '').trim() || r.raceName

/**
 * Off-season hero: the new world champion on the left, the countdown to next
 * season's opener (with its first rounds) on the right. Replaces the NEXT RACE
 * card once the final round has finished.
 */
export function SeasonCompleteHero({ season, rounds, standings, constructorChampion, next, reviewHref }: Props) {
  // Standings can be briefly unavailable (API hiccup); the hero still renders —
  // a plain "season complete" headline plus the next-season card.
  const champ = standings[0] as DriverStanding | undefined
  const team = champ?.Constructors[champ.Constructors.length - 1]
  const color = teamColor(team?.constructorId ?? '')
  const margin = champ && standings[1] ? Number(champ.points) - Number(standings[1].points) : null

  const opener = next?.races[0]
  const openerStart = opener
    ? new Date(`${opener.FirstPractice?.date ?? opener.date}T${opener.FirstPractice?.time ?? '00:00:00Z'}`).getTime()
    : null

  return (
    <section className="relative border-b border-[#0f0f0f] overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.04] pointer-events-none"
        style={{ backgroundImage: 'repeating-linear-gradient(115deg, #d4a017 0 1px, transparent 1px 34px)' }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{ background: `radial-gradient(ellipse 70% 60% at 15% 30%, ${color}14 0%, transparent 70%)` }}
      />

      <div className="relative max-w-7xl mx-auto px-6 py-10 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-8 lg:gap-12">
          {/* ── Left: the champion ── */}
          {!champ ? (
            <div>
              <p className="text-[#d4a017] text-[11px] font-mono uppercase tracking-[0.2em] mb-4">Season complete · {rounds} rounds</p>
              <h1 className="text-white font-display leading-[0.95] mb-6" style={{ fontSize: 'clamp(2.5rem, 8vw, 4.5rem)' }}>
                The {season} season is complete<span className="text-[#d4a017]">.</span>
              </h1>
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/results" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#d4a017] text-black text-sm font-semibold hover:bg-[#e8b84b] transition-colors">
                  Final {season} standings
                  <ArrowRightIcon size={14} strokeWidth={1.5} />
                </Link>
                {reviewHref && (
                  <Link href={reviewHref} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/5 text-white text-sm font-medium border border-white/10 hover:bg-white/8 transition-colors">
                    {season} season review
                    <ArrowRightIcon size={14} strokeWidth={1.5} />
                  </Link>
                )}
              </div>
            </div>
          ) : (
          <div>
            <div className="flex items-center justify-between mb-4">
              <p className="text-[#d4a017] text-[11px] font-mono uppercase tracking-[0.2em]">{season} World Champion</p>
              <p className="text-white/50 text-[11px] font-mono uppercase tracking-widest">Season complete · {rounds} rounds</p>
            </div>

            <p className="text-white/80 text-lg font-display mb-1">{champ.Driver.givenName}</p>
            <h1 className="text-white font-display leading-[0.9] mb-4 break-words">
              <span className="uppercase" style={{ fontSize: 'clamp(2.75rem, 12vw, 6rem)' }}>{champ.Driver.familyName}</span>
              <span className="text-[#d4a017]" style={{ fontSize: 'clamp(2rem, 8vw, 3rem)' }}>.</span>
            </h1>

            <p className="flex items-center gap-2.5 text-white/85 text-sm mb-6">
              <span className="w-1 h-5 rounded-full" style={{ background: color }} aria-hidden="true" />
              <span className="font-medium">{team?.name}</span>
              {champ.Driver.permanentNumber && (
                <>
                  <span className="text-white/30">·</span>
                  <span className="font-mono">#{champ.Driver.permanentNumber}</span>
                </>
              )}
            </p>

            <div className="flex flex-wrap gap-2.5 mb-6">
              {[
                { label: 'Points', value: champ.points },
                { label: 'Wins', value: champ.wins },
                ...(margin !== null ? [{ label: 'Margin', value: `+${margin}` }] : []),
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-[#1a1a1a] bg-[#080808] px-4 py-2.5">
                  <p className="text-white/50 text-[9px] font-mono uppercase tracking-widest mb-1">{s.label}</p>
                  <p className="text-white font-mono text-lg leading-none">{s.value}</p>
                </div>
              ))}
            </div>

            {/* Runners-up + constructors' champion */}
            <div className="rounded-xl border border-[#1a1a1a] bg-[#070707] divide-y divide-[#111] mb-7 max-w-md">
              {standings.slice(1, 3).map((s) => (
                <div key={s.Driver.driverId} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="text-white/50 font-mono text-xs w-6">P{s.position}</span>
                  <span className="w-1 h-4 rounded-full" style={{ background: teamColor(s.Constructors.at(-1)?.constructorId ?? '') }} aria-hidden="true" />
                  <span className="flex-1 text-white/85">{s.Driver.givenName} {s.Driver.familyName}</span>
                  <span className="text-white font-mono text-xs">{s.points} pts</span>
                </div>
              ))}
              {constructorChampion && (
                <div className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="text-[#d4a017] font-mono text-[10px] uppercase tracking-wider w-24 shrink-0">Constructors</span>
                  <span className="flex-1 text-white/85">{constructorChampion.Constructor.name}</span>
                  <span className="text-white font-mono text-xs">{constructorChampion.points} pts</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/results"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#d4a017] text-black text-sm font-semibold hover:bg-[#e8b84b] transition-colors"
              >
                Final {season} standings
                <ArrowRightIcon size={14} strokeWidth={1.5} />
              </Link>
              {reviewHref && (
                <Link
                  href={reviewHref}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/5 text-white text-sm font-medium border border-white/10 hover:bg-white/8 transition-colors"
                >
                  {season} season review
                  <ArrowRightIcon size={14} strokeWidth={1.5} />
                </Link>
              )}
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/5 text-white text-sm font-medium border border-white/10 hover:bg-white/8 transition-colors"
              >
                The Paddock Shop
                <ArrowRightIcon size={14} strokeWidth={1.5} />
              </Link>
            </div>
          </div>
          )}

          {/* ── Right: next season ── */}
          {next && opener && openerStart && (
            <div className="rounded-2xl border border-[#1a1a1a] bg-[#070707] overflow-hidden self-start">
              <div className="px-4 sm:px-5 py-4 border-b border-[#141414]">
                <p className="text-[#d4a017] text-[11px] font-mono uppercase tracking-widest mb-1">{next.season} Season</p>
                <p className="text-white text-sm">
                  Opens in <span className="font-semibold">{raceShortName(opener)}</span> · {weekendLabel(opener)} {next.season}
                </p>
              </div>
              <div className="px-4 sm:px-5 py-4 border-b border-[#141414]">
                <OpenerCountdown target={openerStart} />
                {next.testing && (
                  <p className="text-white/60 text-xs font-mono mt-3">Pre-season testing: {next.testing}</p>
                )}
              </div>
              <div className="divide-y divide-[#0e0e0e]">
                {next.races.slice(0, 5).map((r) => (
                  <div key={r.round} className="flex items-center gap-3 px-4 sm:px-5 py-2.5">
                    <span className="text-white/40 text-[10px] font-mono w-6 shrink-0">R{r.round.padStart(2, '0')}</span>
                    <FlagIcon country={r.Circuit.Location.country} className="h-3.5 w-5 shrink-0" />
                    <span className="flex-1 min-w-0 truncate text-xs text-white/85">{raceShortName(r)}</span>
                    {r.Sprint && (
                      <span className="text-[9px] font-mono uppercase tracking-wider text-[#43b02a] border border-[#43b02a]/40 rounded px-1.5 py-0.5">Sprint</span>
                    )}
                    <span className="text-white/75 text-xs font-mono whitespace-nowrap">{weekendLabel(r)}</span>
                  </div>
                ))}
              </div>
              <Link
                href="/schedule"
                className="flex items-center justify-between px-4 sm:px-5 py-3 border-t border-[#141414] bg-[#050505] text-xs text-white/80 hover:text-[#d4a017] transition-colors"
              >
                All {next.races.length} rounds of {next.season}
                <ArrowRightIcon size={12} strokeWidth={1.5} />
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
