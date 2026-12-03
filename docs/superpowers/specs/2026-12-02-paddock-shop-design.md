# The Paddock Shop — Amazon affiliate shop + deal cards

Date: 2026-12-02 · Status: draft, awaiting owner approval

## Intent

Port the CourtCanvas affiliate pattern (one typed product list, deterministic
pickers, a link-in-bio `/shop` page, inline "Sponsored deal" cards) to
F1RaceSignature, **within Amazon Associates' rules**. The shop is mostly opened
on phones from TikTok/Instagram/YouTube bios. Success = more relevant, clearly
disclosed product placements, and zero policy risk to the Associates account.

## Decided by the owner

- **Programme:** Amazon Associates only (tag `anikanik04-20`). Impact rejected
  the site for F1 brands.
- **Products:** keep the 9 existing products with their **existing ids and
  order** (click history continues). New products are appended at the end.
- **Name:** "The Paddock Shop" at `/shop`.
- **Photos:** keep hotlinked `m.media-amazon.com` image URLs, displayed
  unaltered (resize only, proportions kept) on white. Never downloaded or
  self-hosted (Amazon forbids storing its images).
- **Always show a product.** When nothing fits a driver/team, the card falls back
  to a random **featured** product (owner, 2026-12-03: "we should always have
  featured products; for now random items until I provide products for every
  driver"). All 9 current products start as `featured: true`.
- **No floating ad, no Studio pop-up** (CourtCanvas §5 and §6 dropped). Amazon
  Program Policies §(o) ban Special Links / Amazon promotions in "pop-up,
  pop-under windows, transitional page ads, or layer ads". The old
  `FloatingAffiliateAd` was removed in a separate hotfix (2026-12-02).

## Goals

1. `lib/affiliateProducts.ts` as the single source of truth, with pure,
   deterministic pickers and `node:test` unit tests.
2. `/shop` page: hero slider + category sections, disclosure before the first
   link, original intro copy.
3. `DealCard` inline card replacing `InlineAffiliateAd` on game pages, and new
   placements on driver pages and the Studio sidebar.
4. Honest compliance: disclosure next to every unit, privacy section, no pixels.

## Non-goals

- Captions for social posts (CourtCanvas §9) — later, separately.
- Non-Amazon merchants, prices, star ratings, reviews, PA API integration.
- OneLink / regional stores (owner can set OneLink up in Associates Central;
  no code needed).

## Anti-goals (a failure even if it "works")

- Anything that could be read as a pop-up / layer ad containing Amazon links.
- Showing prices, ratings or reviews (only allowed via the PA API).
- Calling anything "official", or pitch lines that aren't on the listing.
- The Ko-fi fundraiser near Amazon content, or any "buy to support us" copy
  (§(g) incentives; §6(d) implying a cause).
- Link shorteners, cloaked links, or auto-redirects to Amazon.
- Hydration mismatches or `Math.random` in render.

## Approaches considered

- **A. Rework the existing affiliate code in place (chosen).** One product
  list, one picker set, one click event. Fixes the live problems (random
  picks, missing disclosure) as part of the move.
- B. New components alongside the old ones: two pickers and split click data;
  the old random picker would survive. Rejected.
- C. Only add `/shop`: leaves the game-page card random and inconsistent.
  Rejected.

## Design

### 1. Data — `lib/affiliateProducts.ts`

Must stay import-free of `@/` aliases so `node --test` can load it directly.

```ts
type TeamSlug = 'red-bull-racing' | 'ferrari' | 'mercedes' | 'mclaren' | 'aston-martin' | … // current grid
type ShopCategory = 'Team Kit' | 'Caps' | 'Apparel' | 'Model Cars & Collectibles' | 'Home & Office'

interface AffiliateProduct {
  id: string            // existing ids kept; also #anchor + analytics id
  href: string          // amazon.com/dp/<ASIN>?tag=anikanik04-20
  img: string           // m.media-amazon.com URL (Amazon) — never self-hosted
  desc: string          // product name, from the listing
  type: string          // Cap, T-Shirt, Model Car, Jacket…
  category: ShopCategory
  driverId?: string     // whose product (matches /drivers/[id])
  team: TeamSlug | null // null = general F1 gear
  featured: boolean     // in the fallback pool when nothing fits the page
  heroLine?: string     // one factual sentence from the listing; puts it in the slider
  merchant: 'Amazon'
  cta: string           // "View on Amazon"
  accent: string        // team colour
  tile: { name: string; bg: string; fg: string } // fallback when the image fails
  enabled: boolean      // pull a product without losing its id (Amazon §6(c))
}
```

Constants:
- `AFFILIATE_DISCLOSURE = 'As an Amazon Associate, F1RaceSignature earns from qualifying purchases.'`
- `AFFILIATE_REL = 'sponsored noopener noreferrer'`
- `TEAM_META` (label + colour) and `teamSlugFromName(displayName)` mapping
  `driver.team` strings ("Red Bull Racing") to slugs.

The 9 existing products have no `desc` or `heroLine` yet. The builder drafts
both from each listing's title/bullets (one plain page read per ASIN, no tag,
so no click is logged); the owner reviews them before ship.

### 2. Pickers (pure, deterministic)

- `matchingProduct(driverId?, team?)`: the driver's own product (Team Kit
  first), else the team's generic gear (no `driverId`) before another driver's
  product. `undefined` when nothing fits.
- `dealOptions(driverId?, team?, seed)`: every product at the level
  `matchingProduct` found, ordered with the seeded pick first. If there is no
  match: general gear (`team: null`) if any, else the featured products, else
  all enabled products — always with the seeded pick first. `[]` only when the
  catalogue is empty.
- `dealFor(...) = dealOptions(...)[0]`. Seeded by a string hash of
  `driverId ?? seed`; never `Math.random`.
- **Game pages** (no entity) fall straight through to the general/featured
  level, seeded by the game slug.
- `shopHero()`: products with a `heroLine`, in list order.
- `shopSections()`: one section per category in the fixed order above; each
  product in exactly one; empty sections dropped.
- `AD_ROTATION`: not built (no floating ad).

### 3. `/shop` — The Paddock Shop

- `h1` "The Paddock Shop", one-line intro, then `AFFILIATE_DISCLOSURE` in visible
  accent text **before the first link**. A short original paragraph about how
  products are picked (Amazon §2(b): product lists need original content).
- **ShopHero slider:** one product per slide, CSS scroll-snap, prev/next
  buttons, 6 s autoplay that pauses on hover/focus, a pause button, no autoplay
  under `prefers-reduced-motion`.
- Category chips (anchor links with counts), then a grid per section: 2 columns
  on phones, 3 wider. Each card is one tap target with `id=<product id>`:
  image on white (`object-contain`), "Team · Type", product name, "View on
  Amazon" + sr-only "(paid link, opens in a new tab)".
- Footer paragraph: sold and shipped by Amazon or third-party sellers on
  Amazon; prices, sizes and delivery countries are set there; F1RaceSignature
  is independent and not affiliated with or endorsed by Formula 1, the FIA, the
  teams, or Amazon. Never "official".
- Metadata: title/description mention paid links; canonical; page-level
  `openGraph` **re-declares** `${SITE_URL}/opengraph-image`.
- Sitemap entry; "Shop" in header `NAV_LINKS` and footer; a shop button in the
  homepage `Hero`.
- `DonatePrompt` does not open on `/shop`; no Ko-fi block in the page body (the
  site-wide footer Ko-fi link stays — it is far from the cards. Builder's call,
  flagged).
- Bio links: `/shop?utm_source=tiktok|instagram|youtube&utm_medium=bio`, never
  direct Amazon links.

### 4. `DealCard`

- In-page `<aside aria-label="Sponsored deal" data-deal-card>`: small "Sponsored
  deal" label, the card, `AFFILIATE_DISCLOSURE` under it. Not an overlay.
- Server/hydration render shows `dealOptions[0]`. In the browser, one random
  option per page load via `useSyncExternalStore` + a module-level `Map`
  (keyed by placement + seed). No interval rotation (the current 10 s
  rotation goes).
- Props: `placement` (`driver_page`, `studio_panel`, `game_top`,
  `game_bottom`), entity inputs, `layout: 'stacked' | 'row'`.
- Renders nothing only when the catalogue is empty.
- Placements: `/drivers/[id]` (row), Studio `Sidebar` for the selected driver
  (stacked; hidden when nothing fits), and the 18 game pages (two slots; the
  bottom slot shows `dealOptions[1]` when there is one, else nothing).
- `InlineAffiliateAd` and the unused `AffiliateShelf` are deleted.

### 5–6. Floating ad / Studio prompt

Not built (see Decided).

### 7. Links, tracking, compliance

- Every Amazon link: `target="_blank"`, `rel={AFFILIATE_REL}`, sr-only
  "(paid link, opens in a new tab)", visible text naming Amazon,
  `onClick` → GA4 `affiliate_click` `{ product, placement, team }` (replaces
  `Analytics.affiliateClicked`).
- No Amazon widgets, SiteStripe iframes, or impression pixels — plain links
  and image URLs only.
- Privacy page: an "Affiliate links" section (Amazon records the click and
  sets its cookies on amazon.com, not on this site). Cookies page: one line
  confirming no affiliate cookies on this site.
- Image fallback: `onError` swaps to the `tile`, so a delisted image never
  shows broken.

### 8. Tests

`lib/affiliateProducts.test.ts`, run with `npm test` → `node --test lib/`
(Node 24 strips types natively). Invariants: unique ids; every `img` on
`m.media-amazon.com`; every `href` is `amazon.com/dp/…` with
`tag=anikanik04-20`; `team` is a known slug or `null`; every product has
`desc` and `heroLine`; no copy contains "official". Pickers: the same input gives
the same output; a team match beats general gear; no match → `[]`; every product
lands in exactly one section; the list order is the tiebreak.

## Owner-only actions (outside the code)

- Confirm **f1racesignature.site is listed** as a site in the Associates
  account that owns `anikanik04-20`.
- Never buy through your own links; don't ask friends or family to (§(u)).
- Review the drafted `desc` / `heroLine` for the 9 products.

## Left to the builder

Exact visual styling (follow site conventions: white text on dark, no emoji,
`.font-display`), file split for shop components, and the hash function.
