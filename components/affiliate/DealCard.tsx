'use client'

import { useSyncExternalStore } from 'react'
import {
  AFFILIATE_DISCLOSURE,
  TEAM_META,
  dealOptions,
  slotProduct,
  type TeamSlug,
} from '@/lib/affiliateProducts'
import { AffiliateLink } from './AffiliateLink'
import { ProductImage } from './ProductImage'

// Inline "Sponsored deal" card. Always part of the page flow — never an overlay
// (Amazon bans Special Links in pop-ups and layer ads).
//
// The server (and hydration) render shows dealOptions[0]. In the browser one
// random rotation is chosen per page load and per seed, kept in a module-level
// Map so every card sharing a seed (e.g. both slots on a game page) agrees and
// never shows the same product twice.

export type DealPlacement =
  | 'driver_page'
  | 'studio_panel'
  | 'game_top'
  | 'game_bottom'
  | 'game_side_left'
  | 'game_side_right'

const offsets = new Map<string, number>()
const noopSubscribe = () => () => {}

function clientOffset(seed: string, count: number): number {
  const key = `${seed}:${count}`
  let v = offsets.get(key)
  if (v === undefined) {
    v = count > 0 ? Math.floor(Math.random() * count) : 0
    offsets.set(key, v)
  }
  return v
}

export function DealCard({
  placement,
  seed,
  driverId,
  team,
  slot = 0,
  layout = 'row',
  tone = 'dark',
}: {
  placement: DealPlacement
  seed: string
  driverId?: string
  team?: TeamSlug | null
  slot?: 0 | 1
  layout?: 'row' | 'stacked'
  tone?: 'light' | 'dark'
}) {
  const options = dealOptions({ driverId, team, seed })
  const offset = useSyncExternalStore(
    noopSubscribe,
    () => clientOffset(seed, options.length),
    () => 0,
  )
  const product = slotProduct(options, offset, slot)
  if (!product) return null

  const teamLabel = product.team ? TEAM_META[product.team].label : 'F1'
  const ink = tone === 'light' ? 'text-[#1a1712]' : 'text-white'
  const stacked = layout === 'stacked'

  return (
    <aside
      aria-label="Sponsored deal"
      data-deal-card
      data-placement={placement}
      className={stacked ? 'w-full' : 'mx-auto w-full max-w-md'}
    >
      <p className={`mb-1.5 text-[10px] font-mono uppercase tracking-widest ${ink}`}>
        Sponsored deal
      </p>
      <AffiliateLink
        product={product}
        placement={placement}
        className={`group flex overflow-hidden rounded-xl border border-[#dcd5c6] bg-[#fbf9f4] shadow-[0_4px_20px_rgba(26,23,18,0.06)] transition-colors hover:border-[#d4a017] ${
          stacked ? 'flex-col' : 'items-center gap-3.5 p-3 pr-4'
        }`}
      >
        <ProductImage
          product={product}
          className={stacked ? 'aspect-square w-full' : 'h-20 w-20 shrink-0 rounded-lg border border-[#ece7db]'}
        />
        <span className={`flex min-w-0 flex-1 flex-col ${stacked ? 'p-3' : ''}`}>
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#1a1712]">
            <span
              className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle"
              style={{ backgroundColor: product.accent }}
              aria-hidden
            />
            {teamLabel} · {product.type}
          </span>
          <span className="mt-1 text-sm leading-snug text-[#1a1712] font-display">{product.desc}</span>
          <span className="mt-1.5 text-xs font-semibold text-[#8a6508] group-hover:underline">
            {product.cta} →
          </span>
        </span>
      </AffiliateLink>
      <p className={`mt-1.5 text-[11px] leading-snug ${ink}`}>{AFFILIATE_DISCLOSURE}</p>
    </aside>
  )
}
