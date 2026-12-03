import type { Metadata } from 'next'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { ShopHero } from '@/components/shop/ShopHero'
import { AffiliateLink } from '@/components/affiliate/AffiliateLink'
import { ProductImage } from '@/components/affiliate/ProductImage'
import { AFFILIATE_DISCLOSURE, TEAM_META, shopHero, shopSections } from '@/lib/affiliateProducts'
import { SITE_URL } from '@/lib/site'

const title = 'The Paddock Shop — F1 Team Gear (Paid Links)'
const description = 'Hand-picked F1 team caps, kit and model cars on Amazon. Contains paid affiliate links.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/shop' },
  // A page-level openGraph replaces the root one, so the image must be re-declared
  // or bio-link previews lose their picture.
  openGraph: {
    title,
    description,
    url: '/shop',
    type: 'website',
    images: [{ url: `${SITE_URL}/opengraph-image`, width: 1200, height: 630 }],
  },
}

export default function ShopPage() {
  const hero = shopHero()
  const sections = shopSections()

  return (
    <>
      <Header />
      <main className="pt-14 min-h-screen" style={{ background: '#030303' }}>
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <header className="mb-8 max-w-2xl">
            <h1 className="mb-3 text-4xl text-white md:text-5xl font-display">The Paddock Shop</h1>
            <p className="text-white/90">
              Hand-picked F1 team gear and model cars that go with the drivers and teams on this site.
            </p>
            <p className="mt-3 text-sm font-semibold text-[#d4a017]">{AFFILIATE_DISCLOSURE}</p>
            <p className="mt-3 text-sm leading-relaxed text-white/80">
              We pick every item by hand from Amazon listings for the teams and drivers we cover. We
              don&apos;t show prices because Amazon sets and changes them — tap through to see the
              current price, sizes and delivery options.
            </p>
          </header>

          <ShopHero products={hero} />

          <nav aria-label="Shop sections" className="mt-10 flex flex-wrap gap-2">
            {sections.map((s) => (
              <a
                key={s.slug}
                href={`#${s.slug}`}
                className="rounded-full border border-white/15 px-3.5 py-1.5 text-sm text-white hover:border-[#d4a017]"
              >
                {s.category} ({s.products.length})
              </a>
            ))}
          </nav>

          {sections.map((s) => (
            <section key={s.slug} id={s.slug} className="mt-10 scroll-mt-20">
              <h2 className="mb-4 text-2xl text-white font-display">{s.category}</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {s.products.map((p) => (
                  <article key={p.id} id={p.id} className="scroll-mt-20">
                    <AffiliateLink
                      product={p}
                      placement="shop_grid"
                      className="group flex h-full flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0d0d0d] transition-colors hover:border-[#d4a017]"
                    >
                      <ProductImage product={p} className="aspect-square w-full" />
                      <span className="flex flex-1 flex-col p-3">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-white/80">
                          {p.team ? TEAM_META[p.team].label : 'F1'} · {p.type}
                        </span>
                        <span className="mt-1 flex-1 text-sm leading-snug text-white">{p.desc}</span>
                        <span className="mt-2 text-xs font-semibold text-[#d4a017] group-hover:underline">
                          {p.cta} →
                        </span>
                      </span>
                    </AffiliateLink>
                  </article>
                ))}
              </div>
            </section>
          ))}

          <p className="mt-12 max-w-2xl border-t border-white/10 pt-6 text-xs leading-relaxed text-white/80">
            Products are sold and shipped by Amazon or by third-party sellers on Amazon. Prices, sizes
            and the countries they deliver to are set there, not by us. F1RaceSignature is an
            independent fan site and is not affiliated with or endorsed by Formula 1, the FIA, any
            team, or Amazon.
          </p>
        </div>
      </main>
      <Footer />
    </>
  )
}
