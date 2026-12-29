'use client'

import { useEffect, useState } from 'react'

const pad = (n: number) => String(n).padStart(2, '0')

function Box({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.02] py-3 px-1">
      <span className="text-white text-2xl sm:text-3xl font-mono font-bold tabular-nums leading-none">{value}</span>
      <span className="text-white/50 text-[9px] font-mono uppercase tracking-widest mt-2">{label}</span>
    </div>
  )
}

/** Live countdown to a timestamp (ms). Renders dashes until mounted to avoid hydration drift. */
export function OpenerCountdown({ target }: { target: number }) {
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const total = now === null ? 0 : Math.max(0, Math.floor((target - now) / 1000))
  const show = (v: string) => (now === null ? '—' : v)

  return (
    <div className="grid grid-cols-4 gap-2.5">
      <Box value={show(String(Math.floor(total / 86400)))} label="Days" />
      <Box value={show(pad(Math.floor((total % 86400) / 3600)))} label="Hours" />
      <Box value={show(pad(Math.floor((total % 3600) / 60)))} label="Mins" />
      <Box value={show(pad(total % 60))} label="Secs" />
    </div>
  )
}
