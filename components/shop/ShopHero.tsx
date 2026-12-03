'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { TEAM_META, type AffiliateProduct } from '@/lib/affiliateProducts'
import { AffiliateLink } from '@/components/affiliate/AffiliateLink'
import { ProductImage } from '@/components/affiliate/ProductImage'

// Shop slider: one big product per slide, native scroll-snap swiping, prev/next
// buttons, 6 s autoplay that holds on hover/focus, a pause button, and no
// autoplay at all under prefers-reduced-motion (WCAG 2.2.2).

const AUTOPLAY_MS = 6000
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function subscribeReducedMotion(cb: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}

export function ShopHero({ products }: { products: AffiliateProduct[] }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => true, // server: assume reduced motion, so nothing autoplays before hydration
  )

  const count = products.length
  const autoplay = count > 1 && !reducedMotion && !paused && !hovered && !focused

  function goTo(i: number) {
    const track = trackRef.current
    if (!track) return
    const next = (i + count) % count
    track.scrollTo({ left: next * track.clientWidth, behavior: reducedMotion ? 'auto' : 'smooth' })
  }

  // `index` is a dependency so any slide change (a swipe, a button) restarts the
  // timer: autoplay never jumps right after the visitor moved the slider.
  useEffect(() => {
    if (!autoplay) return
    const t = window.setInterval(() => {
      const track = trackRef.current
      if (!track) return
      const current = Math.round(track.scrollLeft / track.clientWidth)
      const next = (current + 1) % count
      track.scrollTo({ left: next * track.clientWidth, behavior: 'smooth' })
    }, AUTOPLAY_MS)
    return () => window.clearInterval(t)
  }, [autoplay, count, index])

  if (count === 0) return null

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured products"
      className="relative"
      // Hover-pause only for a real mouse; touch taps fire compat mouse events.
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
      }}
    >
      <div
        ref={trackRef}
        onScroll={(e) => {
          const el = e.currentTarget
          setIndex(Math.round(el.scrollLeft / el.clientWidth))
        }}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {products.map((p, i) => (
          <div
            key={p.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            className="w-full shrink-0 snap-center"
          >
            <AffiliateLink
              product={p}
              placement="shop_hero"
              className="group grid h-full gap-4 rounded-2xl border border-white/10 bg-[#0d0d0d] p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center sm:p-6"
            >
              <ProductImage product={p} className="aspect-square w-full rounded-xl" />
              <span className="flex flex-col">
                <span className="text-xs font-mono uppercase tracking-widest text-white/80">
                  <span
                    className="mr-2 inline-block h-2 w-2 rounded-full align-middle"
                    style={{ backgroundColor: p.accent }}
                    aria-hidden
                  />
                  {p.team ? TEAM_META[p.team].label : 'F1'} · {p.type}
                </span>
                <span className="mt-2 text-2xl leading-tight text-white sm:text-3xl font-display">{p.desc}</span>
                <span className="mt-3 text-sm leading-relaxed text-white/85">{p.heroLine}</span>
                <span className="mt-5 inline-flex self-start rounded-lg bg-[#d4a017] px-5 py-2.5 text-sm font-semibold text-black transition-colors group-hover:bg-[#e8b84b]">
                  {p.cta} →
                </span>
              </span>
            </AffiliateLink>
          </div>
        ))}
      </div>

      {count > 1 && (
        <div className="mt-3 flex items-center justify-center gap-3">
          <button
            type="button"
            aria-label="Previous product"
            onClick={() => goTo(index - 1)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white hover:border-white/50"
          >
            ←
          </button>
          <span className="min-w-14 text-center text-xs font-mono text-white/85" aria-live="polite">
            {index + 1} / {count}
          </span>
          <button
            type="button"
            aria-label="Next product"
            onClick={() => goTo(index + 1)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white hover:border-white/50"
          >
            →
          </button>
          {!reducedMotion && (
            <button
              type="button"
              aria-pressed={paused}
              onClick={() => setPaused((v) => !v)}
              className="ml-2 rounded-full border border-white/20 px-3 py-1.5 text-xs text-white hover:border-white/50"
            >
              {paused ? 'Play' : 'Pause'}
            </button>
          )}
        </div>
      )}
    </section>
  )
}
