'use client'

import { AFFILIATE_REL, type AffiliateProduct } from '@/lib/affiliateProducts'
import { Analytics } from '@/lib/analytics'

/** The only way an Amazon link is rendered: paid-link rel, new tab, sr-only note, click event. */
export function AffiliateLink({
  product,
  placement,
  className,
  children,
}: {
  product: AffiliateProduct
  placement: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <a
      href={product.href}
      target="_blank"
      rel={AFFILIATE_REL}
      data-track={`affiliate:${product.id}`}
      // `relative` keeps the absolutely positioned sr-only note inside the link.
      // Without it the note is placed against the page, so inside a scrolling
      // panel (Studio sidebar, shop slider) it stretched the page with blank space.
      className={`relative ${className ?? ''}`}
      onClick={() =>
        Analytics.affiliateClick({ product: product.id, placement, team: product.team })
      }
    >
      {children}
      <span className="sr-only"> (paid link, opens in a new tab)</span>
    </a>
  )
}
