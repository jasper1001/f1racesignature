// Affiliate products: hand-picked F1 items on Amazon (Associates tag
// anikanik04-20). Single source of truth for The Paddock Shop (/shop) and the
// inline "Sponsored deal" cards.
//
// Rules:
//  - APPEND new products at the END. List order is the tiebreak in every picker;
//    inserting mid-list changes which product a page shows.
//  - Never reuse or renumber an `id`: it's the /shop#anchor and the analytics id.
//  - `img` is the Amazon image URL (m.media-amazon.com). Amazon forbids
//    downloading/self-hosting its product images, so never copy them into
//    public/. Display them unaltered (resizing that keeps proportions is fine).
//  - `desc` / `heroLine` must be plain facts about the listing. Never call a
//    product "official", never show prices, ratings or reviews.
//  - `enabled: false` pulls a product without losing its id.
//  - `featured` products are the fallback when nothing fits a page.
//
// Keep this module free of `@/` imports: `npm test` loads it with plain Node.

export type TeamSlug =
  | 'red-bull-racing'
  | 'ferrari'
  | 'mercedes'
  | 'mclaren'
  | 'aston-martin'
  | 'alpine'
  | 'williams'
  | 'racing-bulls'
  | 'haas'
  | 'audi'
  | 'cadillac'

export type ShopCategory =
  | 'Team Kit'
  | 'Caps'
  | 'Apparel'
  | 'Model Cars & Collectibles'
  | 'Home & Office'

/** Shop section order and their #anchors. */
export const SHOP_CATEGORIES: readonly { category: ShopCategory; slug: string }[] = [
  { category: 'Team Kit', slug: 'team-kit' },
  { category: 'Caps', slug: 'caps' },
  { category: 'Apparel', slug: 'apparel' },
  { category: 'Model Cars & Collectibles', slug: 'model-cars' },
  { category: 'Home & Office', slug: 'home-office' },
]

export interface AffiliateProduct {
  /** Stable id: the /shop#anchor and the analytics id. */
  id: string
  /** Amazon product link with our Associates tag. */
  href: string
  /** Amazon image URL (m.media-amazon.com). Never self-hosted. */
  img: string
  /** Product name. */
  desc: string
  /** Product noun, e.g. "Cap", "Model Car". */
  type: string
  category: ShopCategory
  /** Driver whose product this is (matches /drivers/[id]). */
  driverId?: string
  /** Team slug; null = general F1 gear. */
  team: TeamSlug | null
  /** In the fallback pool when nothing fits a page. */
  featured: boolean
  /** One factual sentence; having one puts the product in the shop slider. */
  heroLine?: string
  merchant: 'Amazon'
  cta: string
  accent: string
  /** Shown instead of the photo if the image fails to load. */
  tile: { name: string; bg: string; fg: string }
  enabled: boolean
}

export const AFFILIATE_DISCLOSURE =
  'As an Amazon Associate, F1RaceSignature earns from qualifying purchases.'

export const AFFILIATE_REL = 'sponsored noopener noreferrer'

export const TEAM_META: Record<TeamSlug, { label: string; color: string }> = {
  'red-bull-racing': { label: 'Red Bull Racing', color: '#1e41ff' },
  ferrari: { label: 'Ferrari', color: '#dc0000' },
  mercedes: { label: 'Mercedes', color: '#00d2be' },
  mclaren: { label: 'McLaren', color: '#ff8000' },
  'aston-martin': { label: 'Aston Martin', color: '#229971' },
  alpine: { label: 'Alpine', color: '#ff87bc' },
  williams: { label: 'Williams', color: '#005aff' },
  'racing-bulls': { label: 'Racing Bulls', color: '#6692ff' },
  haas: { label: 'Haas', color: '#b6babd' },
  audi: { label: 'Audi', color: '#00e701' },
  cadillac: { label: 'Cadillac', color: '#c9a14a' },
}

const amazon = (asin: string) => `https://www.amazon.com/dp/${asin}?tag=anikanik04-20`
// Amazon's own SiteStripe short links (link.amazon), sent by the owner; they carry the tag.
const short = (code: string) => `https://link.amazon/${code}`

function product(
  p: Omit<AffiliateProduct, 'merchant' | 'cta' | 'accent' | 'tile' | 'enabled' | 'featured'> &
    Partial<Pick<AffiliateProduct, 'enabled' | 'featured'>>,
): AffiliateProduct {
  const color = p.team ? TEAM_META[p.team].color : '#d4a017'
  return {
    merchant: 'Amazon',
    cta: 'View on Amazon',
    accent: color,
    tile: { name: p.desc, bg: color, fg: '#ffffff' },
    enabled: true,
    featured: true,
    ...p,
  }
}

// Order matters — append only.
export const AFFILIATE_PRODUCTS: AffiliateProduct[] = [
  product({
    id: 'red-bull-racing-hat-001',
    href: amazon('B0BSJWVF99'),
    img: 'https://m.media-amazon.com/images/I/61h34GJWudL._AC_SX679_.jpg',
    desc: 'Oracle Red Bull Racing Flat-Brim Cap by New Era',
    type: 'Cap',
    category: 'Caps',
    team: 'red-bull-racing',
    heroLine: 'A navy New Era cap with a red flat brim and the Oracle Red Bull Racing logo on the front.',
  }),
  product({
    id: 'red-bull-racing-toy-001',
    href: amazon('B0G2SJM6CW'),
    img: 'https://m.media-amazon.com/images/I/61Q-OJCHOfL._AC_SX679_.jpg',
    desc: 'Funko Pop! Racing Max Verstappen Vinyl Figure',
    type: 'Figure',
    category: 'Model Cars & Collectibles',
    driverId: 'verstappen',
    team: 'red-bull-racing',
    heroLine: 'Funko Pop! Racing No. 14: Max Verstappen in his Red Bull race suit and helmet.',
  }),
  product({
    id: 'red-bull-racing-toy-002',
    href: amazon('B0DJ1BZD97'),
    img: 'https://m.media-amazon.com/images/I/718Awlob4IL._AC_SX679_.jpg',
    desc: 'LEGO Technic Oracle Red Bull Racing F1 Car (42206)',
    type: 'Model Car',
    category: 'Model Cars & Collectibles',
    team: 'red-bull-racing',
    heroLine: 'LEGO Technic set 42206: a 1,639-piece Oracle Red Bull Racing F1 car for builders aged 18+.',
  }),
  product({
    id: 'ferrari-hat-001',
    href: amazon('B0G543F789'),
    img: 'https://m.media-amazon.com/images/I/71K4bQOCqSL._AC_SX679_.jpg',
    desc: 'Scuderia Ferrari No. 44 Cap',
    type: 'Cap',
    category: 'Caps',
    driverId: 'hamilton',
    team: 'ferrari',
    heroLine: "A red Ferrari cap with the prancing-horse shield on the front and Hamilton's No. 44 on the brim.",
  }),
  product({
    id: 'ferrari-toy-001',
    href: amazon('B0DM1JP8DS'),
    img: 'https://m.media-amazon.com/images/I/61RVcfh6zaL._AC_SX679_.jpg',
    desc: 'Scuderia Ferrari F1 Model Car (No. 55)',
    type: 'Model Car',
    category: 'Model Cars & Collectibles',
    team: 'ferrari',
    heroLine: 'A scale model of the Scuderia Ferrari F1 car in its red No. 55 race livery.',
  }),
  product({
    id: 'ferrari-tshirt-001',
    href: amazon('B0FKPFCKBK'),
    img: 'https://m.media-amazon.com/images/I/61pVqdcIhZL._AC_SX679_.jpg',
    desc: 'Scuderia Ferrari Team Polo by Puma',
    type: 'Team Polo',
    category: 'Team Kit',
    team: 'ferrari',
    heroLine: "A red-and-white Puma polo with a zip collar, the Ferrari shield and the team's sponsor logos.",
  }),
  product({
    id: 'mclaren-toy-001',
    href: amazon('B0FMZRRYFP'),
    img: 'https://m.media-amazon.com/images/I/71u0+pxhtOL._AC_SX679_.jpg',
    desc: 'LEGO Technic McLaren MCL39 F1 Car (42228)',
    type: 'Model Car',
    category: 'Model Cars & Collectibles',
    team: 'mclaren',
    heroLine: 'LEGO Technic set 42228: a 1,675-piece model of the McLaren MCL39 for builders aged 18+.',
  }),
  product({
    id: 'mercedes-toy-001',
    href: amazon('B0CGXZQYMV'),
    img: 'https://m.media-amazon.com/images/I/71U3eRb0M5L._AC_SX679_.jpg',
    desc: 'LEGO Technic Mercedes-AMG F1 W14 E Performance (42171)',
    type: 'Model Car',
    category: 'Model Cars & Collectibles',
    team: 'mercedes',
    heroLine: 'LEGO Technic set 42171: a 1,642-piece Mercedes-AMG F1 W14 E Performance for builders aged 18+.',
  }),
  product({
    id: 'mercedes-jacket-001',
    href: amazon('B0F55NN21X'),
    img: 'https://m.media-amazon.com/images/I/618aCJo+meL._AC_SX679_.jpg',
    desc: 'Mercedes-AMG Petronas F1 Track Jacket by adidas',
    type: 'Track Jacket',
    category: 'Apparel',
    team: 'mercedes',
    heroLine: 'A black adidas full-zip track jacket with teal stripes and the Mercedes-AMG Petronas F1 Team logo.',
  }),
  product({
    id: 'ferrari-helmet-001',
    href: short('B0caLd5DO'),
    img: 'https://m.media-amazon.com/images/I/81KF2MakGTL._AC_SX679_.jpg',
    desc: 'LEGO Editions Scuderia Ferrari HP Lewis Hamilton Helmet (43022)',
    type: 'LEGO Helmet',
    category: 'Model Cars & Collectibles',
    driverId: 'hamilton',
    team: 'ferrari',
    heroLine: "LEGO Editions set 43022: an 884-piece model of Hamilton's yellow Ferrari helmet, with a display stand and a Hamilton minifigure. Ages 14+.",
  }),
  product({
    id: 'legend-helmet-001',
    href: short('B09jiSWu7'),
    img: 'https://m.media-amazon.com/images/I/71qO6-Fso2L._AC_SX679_.jpg',
    desc: 'LEGO Editions Ayrton Senna Helmet (43024)',
    type: 'LEGO Helmet',
    category: 'Model Cars & Collectibles',
    driverId: 'senna',
    team: null,
    heroLine: "LEGO Editions set 43024: a 931-piece model of Senna's yellow-and-green helmet, with a stand marking his first world title in 1988 and a Senna minifigure. Ages 14+.",
  }),
  product({
    id: 'mclaren-helmet-001',
    href: short('B05RibApe'),
    img: 'https://m.media-amazon.com/images/I/81QQE5tuORL._AC_SX679_.jpg',
    desc: 'LEGO Editions McLaren Mastercard F1 Team Lando Norris Helmet (43023)',
    type: 'LEGO Helmet',
    category: 'Model Cars & Collectibles',
    driverId: 'norris',
    team: 'mclaren',
    heroLine: "LEGO Editions set 43023: a 793-piece model of Norris's neon-yellow helmet, with a display stand and a Norris minifigure. Ages 14+.",
  }),
  product({
    id: 'ferrari-helmet-002',
    href: short('B0fOmOR0o'),
    img: 'https://m.media-amazon.com/images/I/81tXI3B70aL._AC_SX679_.jpg',
    desc: 'LEGO Editions Scuderia Ferrari HP Charles Leclerc Helmet (43014)',
    type: 'LEGO Helmet',
    category: 'Model Cars & Collectibles',
    driverId: 'leclerc',
    team: 'ferrari',
    heroLine: "LEGO Editions set 43014: an 886-piece model of Leclerc's red-and-white Ferrari helmet, with a display stand and a Leclerc minifigure. Ages 14+.",
  }),
]

// ── Team names ──────────────────────────────────────────────────────────────

const TEAM_ALIASES: Record<string, TeamSlug> = {
  'red bull': 'red-bull-racing',
  rb: 'racing-bulls',
  'visa cash app rb': 'racing-bulls',
  sauber: 'audi',
  'kick sauber': 'audi',
  'haas f1 team': 'haas',
}

/** Maps a display team name ("Red Bull Racing", "Sauber") to a slug, or null. */
export function teamSlugFromName(name: string | null | undefined): TeamSlug | null {
  if (!name) return null
  const key = name.trim().toLowerCase()
  for (const [slug, meta] of Object.entries(TEAM_META) as [TeamSlug, { label: string }][]) {
    if (meta.label.toLowerCase() === key) return slug
  }
  return TEAM_ALIASES[key] ?? null
}

// ── Where Amazon content appears ────────────────────────────────────────────

/**
 * True on routes that show Amazon products (the shop, the Studio sidebar, game
 * pages, driver pages). The Ko-fi fundraiser must not appear on these: Amazon
 * forbids placing a cause next to its content (Program Policies §6(d)).
 */
export function hasAmazonContent(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return (
    pathname === '/shop' ||
    pathname.startsWith('/shop/') ||
    pathname === '/studio' ||
    pathname.startsWith('/studio/') ||
    pathname.startsWith('/games/') ||
    pathname.startsWith('/drivers/')
  )
}

// ── Pickers (pure, deterministic) ───────────────────────────────────────────

/** FNV-1a 32-bit hash, unsigned. Seeds picks so server and browser agree. */
export function hashSeed(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

const enabledOf = (list: AffiliateProduct[]) => list.filter((p) => p.enabled)

/** Driver's own items (Team Kit first), else the team's (generic before other drivers'). */
function matchLevel(
  driverId: string | undefined,
  team: TeamSlug | null | undefined,
  list: AffiliateProduct[],
): AffiliateProduct[] {
  const live = enabledOf(list)
  if (driverId) {
    const own = live.filter((p) => p.driverId === driverId)
    if (own.length) return [...own.filter((p) => p.category === 'Team Kit'), ...own.filter((p) => p.category !== 'Team Kit')]
  }
  if (team) {
    // Generic team gear only; another driver's item (e.g. a No. 44 cap on
    // Leclerc's page) only when the team has nothing generic.
    const ofTeam = live.filter((p) => p.team === team)
    const generic = ofTeam.filter((p) => !p.driverId)
    return generic.length ? generic : ofTeam
  }
  return []
}

/** The product that truly fits this driver/team, or undefined. */
export function matchingProduct(
  driverId?: string,
  team?: TeamSlug | null,
  list: AffiliateProduct[] = AFFILIATE_PRODUCTS,
): AffiliateProduct | undefined {
  return matchLevel(driverId, team, list)[0]
}

/**
 * Every product at the best level that has any: the driver/team match, else
 * general gear, else featured, else everything enabled. The first item is the
 * pick (the match, or a seeded pick at the fallback levels); the rest keep list
 * order. Empty only when nothing is enabled.
 */
export function dealOptions(
  o: { driverId?: string; team?: TeamSlug | null; seed: string },
  list: AffiliateProduct[] = AFFILIATE_PRODUCTS,
): AffiliateProduct[] {
  const match = matchLevel(o.driverId, o.team, list)
  if (match.length) return match
  const live = enabledOf(list)
  // General = no team and no driver: a driver's item (a Senna helmet) never becomes the site-wide fallback.
  const general = live.filter((p) => p.team === null && !p.driverId)
  const featured = live.filter((p) => p.featured)
  const pool = general.length ? general : featured.length ? featured : live
  if (!pool.length) return []
  const pick = pool[hashSeed(o.driverId ?? o.seed) % pool.length]
  return [pick, ...pool.filter((p) => p !== pick)]
}

export function dealFor(
  o: { driverId?: string; team?: TeamSlug | null; seed: string },
  list: AffiliateProduct[] = AFFILIATE_PRODUCTS,
): AffiliateProduct | undefined {
  return dealOptions(o, list)[0]
}

/** The product for a card slot after rotating by `offset`; never repeats a product. */
export function slotProduct(
  options: AffiliateProduct[],
  offset: number,
  slot: number,
): AffiliateProduct | undefined {
  return slot < options.length ? options[(offset + slot) % options.length] : undefined
}

/** Products with a heroLine, in list order (the shop slider). */
export function shopHero(list: AffiliateProduct[] = AFFILIATE_PRODUCTS): AffiliateProduct[] {
  return enabledOf(list).filter((p) => p.heroLine)
}

/** Shop sections in fixed order; each product in exactly one; empty ones dropped. */
export function shopSections(
  list: AffiliateProduct[] = AFFILIATE_PRODUCTS,
): { category: ShopCategory; slug: string; products: AffiliateProduct[] }[] {
  const live = enabledOf(list)
  return SHOP_CATEGORIES.map(({ category, slug }) => ({
    category,
    slug,
    products: live.filter((p) => p.category === category),
  })).filter((s) => s.products.length > 0)
}
