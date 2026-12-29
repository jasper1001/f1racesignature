import Link from 'next/link'
import type { Race } from '@/lib/f1api'
import { weekendLabel } from '@/lib/season'
import { SectionHeader } from '@/components/landing/SectionHeader'
import { FlagIcon } from '@/components/ui/FlagIcon'

const shortName = (r: Race) => r.raceName.replace(/\s*Grand Prix\s*/i, '').trim() || r.raceName

/** The next season's full calendar as a grid of compact round tiles. */
export function NextSeasonStrip({ season, races, notes = [] }: { season: string; races: Race[]; notes?: string[] }) {
  if (races.length === 0) return null
  const sprints = races.filter((r) => r.Sprint).length

  return (
    <section className="py-12 md:py-14 border-t border-[#0f0f0f]">
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeader
          kicker="Next Season"
          title={`The ${season} Calendar`}
          link={{ href: '/schedule', label: 'Full schedule' }}
          className="mb-3"
        />
        <p className="text-white/65 text-sm mb-7">
          {races.length} rounds · {sprints} Sprint weekends · session times are confirmed closer to each race.
        </p>

        <ol className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {races.map((r) => (
            <li key={r.round}>
              <Link
                href="/schedule"
                className="flex flex-col h-full rounded-xl border border-[#1a1a1a] bg-[#0a0a0a] p-3 hover:border-[#2a2a2a] hover:bg-[#0d0d0d] transition-colors"
              >
                <span className="flex items-center justify-between mb-2">
                  <span className="text-white/45 text-[10px] font-mono">R{r.round.padStart(2, '0')}</span>
                  {r.Sprint && (
                    <span className="text-[8px] font-mono uppercase tracking-wider text-[#43b02a]">Sprint</span>
                  )}
                </span>
                <span className="flex items-center gap-2 mb-1 min-w-0">
                  <FlagIcon country={r.Circuit.Location.country} className="h-3.5 w-5 shrink-0" />
                  <span className="text-white text-sm font-medium truncate">{shortName(r)}</span>
                </span>
                <span className="text-white/65 text-xs font-mono">{weekendLabel(r)}</span>
              </Link>
            </li>
          ))}
        </ol>

        {notes.length > 0 && (
          <p className="text-white/55 text-xs mt-4">{notes.join(' ')}</p>
        )}
      </div>
    </section>
  )
}
