'use client'

import { useState } from 'react'
import type { AffiliateProduct } from '@/lib/affiliateProducts'

/**
 * Amazon product photo, unaltered, contained on white. If Amazon drops the
 * image, falls back to the product's coloured name tile instead of a broken image.
 */
export function ProductImage({
  product,
  className = '',
}: {
  product: AffiliateProduct
  className?: string
}) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <span
        className={`flex items-center justify-center p-2 text-center text-xs font-semibold leading-snug ${className}`}
        style={{ background: product.tile.bg, color: product.tile.fg }}
      >
        {product.tile.name}
      </span>
    )
  }

  return (
    <span className={`flex items-center justify-center bg-white p-2 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- Amazon images can't go through next/image (no self-hosting/caching) */}
      <img
        src={product.img}
        alt={product.desc}
        loading="lazy"
        onError={() => setFailed(true)}
        // Server-rendered images can fail before hydration, when onError isn't attached yet.
        ref={(el) => {
          if (el && el.complete && el.naturalWidth === 0) setFailed(true)
        }}
        className="max-h-full max-w-full object-contain"
      />
    </span>
  )
}
