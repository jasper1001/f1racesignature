import Link from 'next/link'

/**
 * A short note above a schedule that isn't the live, fully-timed one: the next
 * season's calendar shown during the off-season, and/or a calendar whose session
 * times haven't been published yet.
 */
export function ScheduleNotice({
  season,
  isNext,
  timesTbc,
  notes = [],
}: {
  season: string
  isNext: boolean
  timesTbc: boolean
  notes?: string[]
}) {
  if (!isNext && !timesTbc && notes.length === 0) return null
  const previous = String(Number(season) - 1)

  return (
    <div className="rounded-xl border border-[#d4a017]/25 bg-[#d4a017]/[0.05] px-4 py-3.5 mb-6 text-sm text-white/85 space-y-1.5">
      {isNext && (
        <p>
          The {previous} season is complete — this is the <span className="text-white font-semibold">{season} calendar</span>.{' '}
          <Link href="/results" className="text-[#d4a017] hover:underline">See the final {previous} standings</Link>.
        </p>
      )}
      {timesTbc && (
        <p>Race weekend dates are confirmed; session times show as TBC until they are published closer to each race.</p>
      )}
      {notes.map((n) => (
        <p key={n} className="text-white/70">{n}</p>
      ))}
    </div>
  )
}
