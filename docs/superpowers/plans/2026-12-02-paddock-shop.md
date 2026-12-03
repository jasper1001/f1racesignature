# The Paddock Shop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the random Amazon ad code with one typed product list, deterministic pickers, an inline `DealCard`, and a `/shop` page ("The Paddock Shop"), all within Amazon Associates' rules.

**Architecture:** `lib/affiliateProducts.ts` holds the data and pure pickers (no `@/` imports, so `node --test` loads it directly). Client components in `components/affiliate/` render links, images and the deal card; `app/shop/page.tsx` is a server page using `components/shop/ShopHero.tsx` for the slider. No overlays of any kind.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind 4, Node 24 `node:test` (native TS type stripping), GA4 via `lib/analytics.ts`.

**Spec:** `docs/superpowers/specs/2026-12-02-paddock-shop-design.md`

## Global Constraints

- Amazon Associates only; tag `anikanik04-20`; links `https://www.amazon.com/dp/<ASIN>?tag=anikanik04-20`.
- Images: `m.media-amazon.com` URLs only, never downloaded/self-hosted, never altered (resize keeping proportions, `object-contain` on white). No overlays on the photo.
- `AFFILIATE_DISCLOSURE = 'As an Amazon Associate, F1RaceSignature earns from qualifying purchases.'` next to every unit and before the first link on `/shop`.
- `AFFILIATE_REL = 'sponsored noopener noreferrer'`; every Amazon link `target="_blank"`, visible text names Amazon (`cta: 'View on Amazon'`), sr-only `(paid link, opens in a new tab)`.
- GA4 event `affiliate_click` with `{ product, placement, team }` (`team` = slug or `'general'`).
- No floating ads, pop-ups, modals or layer ads with Amazon content. No prices, star ratings, reviews. Never the word "official". No Ko-fi / fundraiser copy near Amazon content.
- No `Math.random` during render or in server code; no setState-in-useEffect for picks.
- Site conventions: no emoji, `.font-display` for headings, white text on dark pages (never dim grays like #333/#444/#555), dark ink `#1a1712` on the cream game pages.
- Existing product ids and list order are kept; new products are appended at the end.
- Work on branch `paddock-shop`. Never push; the owner says "push".

## Review Focus

1. **A historic driver's team doesn't map** (any `driver.team` not in `TEAM_META`): `teamSlugFromName` returns `null` and the card shows a featured product, no crash. Pinned in Task 1 (`teamSlugFromName` tests) and Task 3 (SSR check).
2. **A product image URL dies** (Amazon delists): the card swaps to the coloured `tile`, never a broken image. Pinned in Task 2 (manual onError check).
3. **A page has fewer options than slots** (two game-page slots, one matching product): the bottom slot renders nothing rather than repeating the top product. Pinned in Task 1 (`slotProduct` tests).
4. **`enabled: false` products** never appear in deals, hero or sections. Pinned in Task 1.
5. **`/shop#<id>` deep links** land with the card visible below the fixed 56 px header (`scroll-mt-20`), and the slider never autoplays under `prefers-reduced-motion`. Pinned in Task 4 (manual check steps).

---

### Task 0: Commit the compliance hotfix (on `master`)

The working tree already holds the approved hotfix (floating ad removed, disclosure under the game-page card). It ships on its own, before the shop.

- [ ] **Step 1:** `git add app/layout.tsx components/landing/InlineAffiliateAd.tsx components/landing/FloatingAffiliateAd.tsx` (do **not** add `next-env.d.ts` / `tsconfig.tsbuildinfo`).
- [ ] **Step 2:** Commit: `Remove floating Amazon ad; add Associates disclosure to game-page card`.
- [ ] **Step 3:** `git checkout -b paddock-shop`.

---

### Task 1: Product data + pickers + tests

**Files:**
- Rewrite: `lib/affiliateProducts.ts`
- Create: `lib/affiliateProducts.test.ts`
- Modify: `package.json` (add `"test": "node --test lib/"`)
- Delete: `components/landing/AffiliateShelf.tsx` (unused)

**Interfaces — Produces:**
```ts
export type TeamSlug = 'red-bull-racing' | 'ferrari' | 'mercedes' | 'mclaren' | 'aston-martin'
  | 'alpine' | 'williams' | 'racing-bulls' | 'haas' | 'audi' | 'cadillac'
export type ShopCategory = 'Team Kit' | 'Caps' | 'Apparel' | 'Model Cars & Collectibles' | 'Home & Office'
export const SHOP_CATEGORIES: readonly { category: ShopCategory; slug: string }[]
  // order + slugs: team-kit, caps, apparel, model-cars, home-office
export interface AffiliateProduct { id; href; img; desc; type; category: ShopCategory; driverId?: string;
  team: TeamSlug | null; featured: boolean; heroLine?: string; merchant: 'Amazon'; cta: string; accent: string;
  tile: { name: string; bg: string; fg: string }; enabled: boolean }
export const AFFILIATE_PRODUCTS: AffiliateProduct[]
export const AFFILIATE_DISCLOSURE: string
export const AFFILIATE_REL: string
export const TEAM_META: Record<TeamSlug, { label: string; color: string }>
export function teamSlugFromName(name: string | null | undefined): TeamSlug | null
export function hashSeed(s: string): number            // FNV-1a 32-bit, unsigned
export function matchingProduct(driverId?: string, team?: TeamSlug | null, list?: AffiliateProduct[]): AffiliateProduct | undefined
export function dealOptions(o: { driverId?: string; team?: TeamSlug | null; seed: string }, list?: AffiliateProduct[]): AffiliateProduct[]
export function dealFor(o: Parameters<typeof dealOptions>[0], list?: AffiliateProduct[]): AffiliateProduct | undefined
export function slotProduct(options: AffiliateProduct[], offset: number, slot: number): AffiliateProduct | undefined
export function shopHero(list?: AffiliateProduct[]): AffiliateProduct[]
export function shopSections(list?: AffiliateProduct[]): { category: ShopCategory; slug: string; products: AffiliateProduct[] }[]
```
Every picker filters `enabled` first; `list` defaults to `AFFILIATE_PRODUCTS` (for fixtures in tests). All 9 current products are `featured: true` (owner: always show something; random featured items until driver products arrive).

**Picker rules (from spec §2):**
- `matchingProduct`: (a) products with this `driverId`, `Team Kit` first, then list order; else (b) products with this `team`: no `driverId` first, then other drivers' items, list order within each; else `undefined`.
- `dealOptions` level list `L`: (a) or (b) above in that order, first item = `matchingProduct`; else the first non-empty of: general (`team === null`) items, `featured` items, all enabled items — with the seeded pick `L[hashSeed(driverId ?? seed) % L.length]` moved to the front, rest in list order. `[]` only when no product is enabled.
- `slotProduct(options, offset, slot)` = `slot < options.length ? options[(offset + slot) % options.length] : undefined`.
- `teamSlugFromName`: case-insensitive match on `TEAM_META` labels plus aliases `Red Bull → red-bull-racing`, `RB / Racing Bulls / Visa Cash App RB → racing-bulls`, `Sauber / Kick Sauber / Audi → audi`, `Haas F1 Team → haas`; unknown → `null`.

- [ ] **Step 1: Write the failing tests** in `lib/affiliateProducts.test.ts` (`import { test } from 'node:test'`, `assert from 'node:assert/strict'`, import `./affiliateProducts.ts`). Fixture list `F` of 6 products: `f-team-1` (ferrari, no driver, Caps), `f-ham-kit` (ferrari, driverId `hamilton`, Team Kit), `f-ham-cap` (ferrari, `hamilton`, Caps), `f-lec-1` (ferrari, `leclerc`, Apparel), `g-1`, `g-2` (team `null`), `x-off` (mclaren, `enabled: false`). `featured: true` on `f-team-1` and `g-2` only.
  - `matchingProduct('hamilton','ferrari',F).id === 'f-ham-kit'`
  - `matchingProduct('sainz','ferrari',F).id === 'f-team-1'` (generic team before another driver's)
  - `matchingProduct('norris','mclaren',F) === undefined` (disabled ignored)
  - `dealOptions({driverId:'norris',team:'mclaren',seed:'norris'},F)` contains only `g-1`,`g-2`; same call twice → deep-equal
  - with `F` minus `g-*`: `dealOptions({team:'mclaren',seed:'x'},…)` → exactly `['f-team-1']` (featured fallback); with featured also cleared → all 4 enabled; with every product disabled → `[]`
  - `dealOptions({driverId:'hamilton',team:'ferrari',seed:'hamilton'},F)[0].id === 'f-ham-kit'`
  - `slotProduct([a],0,1) === undefined`; `slotProduct([a,b],1,1) === a`; `slotProduct([],0,0) === undefined`
  - `teamSlugFromName('Red Bull Racing') === 'red-bull-racing'`, `('Sauber') === 'audi'`, `('Lotus') === null`, `(undefined) === null`
  - `hashSeed('abc') === hashSeed('abc')` and `>= 0`
  - `shopSections(F)`: every enabled product appears exactly once; no empty section; order follows `SHOP_CATEGORIES`
  - `shopHero(F)` = products with `heroLine`, list order, none disabled
  - **Invariants on real `AFFILIATE_PRODUCTS`:** unique ids; first 9 ids in this exact order: `red-bull-racing-hat-001, red-bull-racing-toy-001, red-bull-racing-toy-002, ferrari-hat-001, ferrari-toy-001, ferrari-tshirt-001, mclaren-toy-001, mercedes-toy-001, mercedes-jacket-001`; every `href` matches `/^https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]{10}\?tag=anikanik04-20$/`; every `img` starts with `https://m.media-amazon.com/images/`; `team` is a `TEAM_META` key or `null`; non-empty `desc` and `heroLine`; at least one `featured`; `merchant === 'Amazon'`, `cta === 'View on Amazon'`; no `desc`/`heroLine` matches `/official/i`.
- [ ] **Step 2:** Run `npm test` → FAIL (exports missing).
- [ ] **Step 3: Gather listing facts.** For each of the 9 ASINs, read `https://www.amazon.com/dp/<ASIN>` **once, without the tag** (no click logged). Record the listing title and one checkable fact (e.g. scale, material, licensing as worded by the seller). If Amazon blocks the fetch, stop and ask the owner for the titles; do not invent.
- [ ] **Step 4: Implement** `lib/affiliateProducts.ts` per the interfaces. Carry `href`/`img` over unchanged from the current file. `desc` = shortened listing title; `heroLine` = one plain factual sentence from the listing; `category` from the listing (hat → Caps; model car/toy → Model Cars & Collectibles; replica team shirt/jacket → Team Kit, otherwise Apparel); `featured: true` on all 9; `accent`/`tile.bg` = team colour, `tile.fg` = `#ffffff`, `tile.name` = `desc`. `TEAM_META` colours: keep the 5 existing, add alpine `#ff87bc`, williams `#005aff`, racing-bulls `#6692ff`, haas `#b6babd`, audi `#00e701`, cadillac `#c9a14a`. Header comment: rules (append-only order, Amazon image rule, no "official"). Delete `AffiliateShelf.tsx`.
- [ ] **Step 5:** `npm test` → all PASS.
- [ ] **Step 6:** Commit `lib/affiliateProducts.ts lib/affiliateProducts.test.ts package.json` + the deletion: `Affiliate data: typed product list, deterministic pickers, tests`. (`tsc` is red until Task 2 replaces `InlineAffiliateAd`; don't push in between.)
- [ ] **Step 7:** Show the owner the 9 `desc`/`heroLine` drafts for review (owner-only action from the spec).

---

### Task 2: Affiliate link, image, DealCard; swap game pages

**Files:**
- Modify: `lib/analytics.ts` (replace `affiliateClicked` with `affiliateClick`)
- Create: `components/affiliate/AffiliateLink.tsx`, `components/affiliate/ProductImage.tsx`, `components/affiliate/DealCard.tsx`
- Modify: the 18 `app/games/*/page.tsx` files that import `InlineAffiliateAd`
- Delete: `components/landing/InlineAffiliateAd.tsx`

**Interfaces:**
- Consumes: Task 1 exports.
- Produces:
```ts
// lib/analytics.ts
Analytics.affiliateClick(p: { product: string; placement: string; team: TeamSlug | null }): void
  // → trackEvent('affiliate_click', { product, placement, team: team ?? 'general' })
// AffiliateLink.tsx ('use client')
export function AffiliateLink(props: { product: AffiliateProduct; placement: string; className?: string; children: React.ReactNode }): JSX.Element
  // <a href target=_blank rel={AFFILIATE_REL} data-track={`affiliate:${id}`} onClick→affiliateClick>{children}<span className="sr-only">(paid link, opens in a new tab)</span></a>
// ProductImage.tsx ('use client')
export function ProductImage(props: { product: AffiliateProduct; className?: string }): JSX.Element
  // <img src={img} alt={desc} loading="lazy" object-contain> on white; onError → render tile (bg/fg/name) instead
// DealCard.tsx ('use client')
export type DealPlacement = 'driver_page' | 'studio_panel' | 'game_top' | 'game_bottom'
export function DealCard(props: { placement: DealPlacement; seed: string; driverId?: string; team?: TeamSlug | null;
  slot?: 0 | 1; layout?: 'row' | 'stacked'; tone?: 'light' | 'dark' }): JSX.Element | null
```

**DealCard behaviour:** `options = dealOptions({driverId, team, seed})`; `offset` from `useSyncExternalStore(() => () => {}, getClientOffset, () => 0)` where `getClientOffset` reads/initialises a module-level `Map<string, number>` keyed by `seed` with `Math.floor(Math.random() * options.length)` (outside render code paths that the compiler checks — a module function). `product = slotProduct(options, offset, slot ?? 0)`; `null` → render nothing. Markup: `<aside aria-label="Sponsored deal" data-deal-card data-placement={placement}>` → small "Sponsored deal" label → card (one `AffiliateLink` wrapping `ProductImage`, "Team · Type" line, `desc`, "View on Amazon") → `<p>{AFFILIATE_DISCLOSURE}</p>`. `layout='stacked'`: image above text; `'row'`: side by side, `max-w-md mx-auto`. `tone='light'` text `#1a1712`; `'dark'` text white / white-75. Team label via `TEAM_META[team]?.label ?? 'F1'`.

- [ ] **Step 1:** Implement `Analytics.affiliateClick`, `AffiliateLink`, `ProductImage`, `DealCard` per the interfaces.
- [ ] **Step 2:** Replace in the 18 game pages, with a one-off Node script (kept in the scratchpad, not the repo): the import line → `import { DealCard } from '@/components/affiliate/DealCard'`; `<InlineAffiliateAd placement="game-top" />` → `<DealCard placement="game_top" seed="<folder-slug>" tone="light" />`; `game-bottom` → same with `placement="game_bottom" slot={1}`. Delete `InlineAffiliateAd.tsx`.
- [ ] **Step 3:** Run `npx tsc --noEmit` → no errors; `npx eslint components/affiliate lib app/games` → no errors; `npm test` → PASS.
- [ ] **Step 4:** Grep check: `grep -rn "InlineAffiliateAd\|pickRandomProduct\|affiliateClicked" app components lib` → no matches.
- [ ] **Step 5:** SSR check (dev server on :3000, `MSYS_NO_PATHCONV=1`): `curl -s localhost:3000/games/lights-out` contains `data-deal-card`, `aria-label="Sponsored deal"`, `As an Amazon Associate, F1RaceSignature earns`, `rel="sponsored noopener noreferrer"`, `(paid link, opens in a new tab)`; two `data-deal-card` occurrences.
- [ ] **Step 6 (Review Focus 2):** In a browser, temporarily change one product's `img` to a bad URL locally → card shows the coloured tile with the product name; revert.
- [ ] **Step 7:** Commit: `DealCard replaces random game-page ad; affiliate_click event`.

---

### Task 3: Driver page + Studio sidebar placements

**Files:**
- Modify: `app/drivers/[id]/page.tsx` (after the "Create a … poster" CTA block, ~line 162, before the Career path section)
- Modify: `components/studio/Sidebar.tsx` (last child inside the scroll container, before `</aside>` ~line 205)

**Interfaces — Consumes:** `DealCard`, `teamSlugFromName` (Task 1/2).

- [ ] **Step 1:** Driver page: `<div className="max-w-5xl mx-auto px-6 pb-8"><DealCard placement="driver_page" seed={driver.id} driverId={driver.id} team={teamSlugFromName(driver.team)} layout="row" tone="dark" /></div>`.
- [ ] **Step 2:** Sidebar: find the selected driver in the `drivers` prop; render `<DealCard placement="studio_panel" seed={selectedDriverId} driverId={selectedDriverId} team={teamSlugFromName(selected?.team)} layout="stacked" tone="dark" />` in a `px-4 pb-6` wrapper.
- [ ] **Step 3:** `npx tsc --noEmit` and `npx eslint app/drivers components/studio` → clean.
- [ ] **Step 4 (Review Focus 1):** SSR: `/drivers/verstappen` contains `data-deal-card` and `Red Bull Racing`; `/drivers/hamilton` contains `data-deal-card` with a Ferrari product; a driver whose team is Williams/Haas/Cadillac (pick one from `public/data/drivers.json`) still contains a `data-deal-card` (featured fallback) and returns 200; `/studio` returns 200.
- [ ] **Step 5:** Commit: `Deal cards on driver pages and Studio sidebar`.

---

### Task 4: `/shop` — The Paddock Shop

**Files:**
- Create: `app/shop/page.tsx`, `components/shop/ShopHero.tsx`
- Modify: `app/sitemap.ts` (core array), `components/layout/Header.tsx` (`NAV_LINKS`, append `{ href: '/shop', label: 'Shop' }`), `components/layout/Footer.tsx` (explore list, after Predictions), `components/landing/Hero.tsx` (third button after "Standings", same secondary style, label "The Paddock Shop"), `components/layout/DonatePrompt.tsx` (never opens when `usePathname()` starts with `/shop`)

**Interfaces — Consumes:** `shopHero`, `shopSections`, `AFFILIATE_DISCLOSURE`, `TEAM_META`, `AffiliateLink`, `ProductImage`, `SITE_URL`.
**Produces:** `export function ShopHero(props: { products: AffiliateProduct[] }): JSX.Element` ('use client').

**Exact copy:**
- `h1`: `The Paddock Shop`
- Intro: `Hand-picked F1 team gear and model cars that go with the drivers and teams on this site.`
- Disclosure (accent `#d4a017`, before the slider): `AFFILIATE_DISCLOSURE`
- Original paragraph: `We pick every item by hand from Amazon listings for the teams and drivers we cover. We don't show prices because Amazon sets and changes them — tap through to see the current price, sizes and delivery options.`
- Footer: `Products are sold and shipped by Amazon or by third-party sellers on Amazon. Prices, sizes and the countries they deliver to are set there, not by us. F1RaceSignature is an independent fan site and is not affiliated with or endorsed by Formula 1, the FIA, any team, or Amazon.`
- Metadata: title `The Paddock Shop — F1 Team Gear (Paid Links)`; description `Hand-picked F1 team caps, kit and model cars on Amazon. Contains paid affiliate links.`; `alternates.canonical: '/shop'`; `openGraph: { title, description, url: '/shop', type: 'website', images: [{ url: `${SITE_URL}/opengraph-image`, width: 1200, height: 630 }] }`.

**Layout:** Header/Footer wrapper and `#030303` background as in `app/privacy/page.tsx`. After the copy: `<ShopHero>`; category chips (`<a href="#<slug>">{category} ({count})</a>`); per section `<section id={slug}>` with `h2` and a grid `grid-cols-2 sm:grid-cols-3 gap-3`; each card `<article id={product.id} className="scroll-mt-20">` wrapped by one `AffiliateLink placement="shop_grid"` containing `ProductImage` (white box, square), "Team · Type" (`TEAM_META[team]?.label ?? 'F1'`), `desc`, "View on Amazon". No Ko-fi block on the page.

**ShopHero:** horizontal `overflow-x-auto snap-x snap-mandatory` track, one `snap-center` full-width slide per product (big `ProductImage`, label line, `desc`, `heroLine`, `AffiliateLink placement="shop_hero"` "View on Amazon"); prev/next buttons (`aria-label`); 6000 ms autoplay via `scrollTo` on the track; pauses while hovered or focus-within; pause/play toggle button (`aria-pressed`); reduced motion read with `useSyncExternalStore` on `matchMedia('(prefers-reduced-motion: reduce)')` → no autoplay at all; current index derived from the track's scroll position on `scroll`.

- [ ] **Step 1:** Implement `ShopHero`, `app/shop/page.tsx`, and the nav/footer/hero/sitemap/DonatePrompt edits.
- [ ] **Step 2:** `npx tsc --noEmit`, `npx eslint app/shop components/shop components/layout components/landing app/sitemap.ts` → clean.
- [ ] **Step 3:** SSR `/shop`: 200; the disclosure text appears **before** the first `amazon.com/dp/` occurrence (compare string offsets); 9 `id="<product id>"` cards; contains `og:image` with `/opengraph-image`; `<link rel="canonical"` ends `/shop`; no `/official/i`; no `ko-fi.com` before the site footer.
- [ ] **Step 4:** `curl localhost:3000/sitemap.xml` contains `/shop`; `/` contains `href="/shop"` (hero + nav).
- [ ] **Step 5 (Review Focus 5):** Browser at 390 px: swipe snaps per slide; prev/next work; autoplay advances every ~6 s and holds on hover; pause button stops it; with OS reduced-motion on, no autoplay; `/shop#ferrari-hat-001` lands with the card fully below the header.
- [ ] **Step 6:** Commit: `Add The Paddock Shop (/shop) with hero slider and category grid`.

---

### Task 5: Privacy + cookie pages

**Files:** Modify `app/privacy/page.tsx`, `app/cookies/page.tsx`.

- [ ] **Step 1:** Privacy: new `<Section title="Affiliate links">`: `Some pages show products from Amazon. These are paid links: as an Amazon Associate, F1RaceSignature earns from qualifying purchases. The links are plain links and images, with no Amazon tracking code on our pages. When you click one, Amazon records the click and sets its own cookies on amazon.com under Amazon's privacy notice. We count clicks in Google Analytics (which product, and where on the page it was); Google Analytics only uses cookies if you've accepted analytics cookies.` Update "Last updated" to `December 2026`.
- [ ] **Step 2:** Cookies: one paragraph in the most relevant existing section: `Affiliate links to Amazon don't set cookies on this site. Amazon may set cookies on amazon.com after you click through.` Update "Last updated" if present.
- [ ] **Step 3:** SSR: `/privacy` contains `Affiliate links`; `/cookies` contains `don't set cookies on this site`.
- [ ] **Step 4:** Commit: `Privacy and cookie pages: affiliate links section`.

---

### Task 6: Whole-branch verification

- [ ] **Step 1:** `npm test` → PASS; `npx tsc --noEmit` → clean; `npm run lint` → no errors (warnings allowed by config).
- [ ] **Step 2:** `npm run build` → succeeds (needs ~3 GB free RAM; if the machine is short, report it rather than skip silently).
- [ ] **Step 3:** `grep -rni "official" app/shop components/affiliate components/shop lib/affiliateProducts.ts` → only negations ("not affiliated…"), none describing products.
- [ ] **Step 4:** `grep -rn "amazon-adsystem\|ws-na\.\|ir-na\." app components lib` → no matches (no Amazon widgets/pixels).
- [ ] **Step 5:** Report to the owner: branch `paddock-shop` ready, the bio links (`/shop?utm_source=tiktok&utm_medium=bio`, `instagram`, `youtube`), and the two owner-only checks (site listed in Associates; no self-purchases). Do not push or merge.
