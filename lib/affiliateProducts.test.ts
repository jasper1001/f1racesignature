import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  AFFILIATE_PRODUCTS,
  SHOP_CATEGORIES,
  TEAM_META,
  dealFor,
  dealOptions,
  hashSeed,
  hasAmazonContent,
  matchingProduct,
  shopHero,
  shopSections,
  slotProduct,
  teamSlugFromName,
  type AffiliateProduct,
  type ShopCategory,
  type TeamSlug,
} from './affiliateProducts.ts'

function p(
  id: string,
  team: TeamSlug | null,
  category: ShopCategory,
  extra: Partial<AffiliateProduct> = {},
): AffiliateProduct {
  return {
    id,
    href: `https://www.amazon.com/dp/B000000000?tag=anikanik04-20`,
    img: 'https://m.media-amazon.com/images/I/x.jpg',
    desc: id,
    type: 'Thing',
    category,
    team,
    featured: false,
    heroLine: `${id} line`,
    merchant: 'Amazon',
    cta: 'View on Amazon',
    accent: '#000000',
    tile: { name: id, bg: '#000000', fg: '#ffffff' },
    enabled: true,
    ...extra,
  }
}

const F: AffiliateProduct[] = [
  p('f-team-1', 'ferrari', 'Caps', { featured: true }),
  p('f-ham-kit', 'ferrari', 'Team Kit', { driverId: 'hamilton' }),
  p('f-ham-cap', 'ferrari', 'Caps', { driverId: 'hamilton' }),
  p('f-lec-1', 'ferrari', 'Apparel', { driverId: 'leclerc' }),
  p('g-1', null, 'Model Cars & Collectibles'),
  p('g-2', null, 'Home & Office', { featured: true }),
  p('x-off', 'mclaren', 'Caps', { enabled: false }),
]
const ids = (list: AffiliateProduct[]) => list.map((x) => x.id)
const noGeneral = F.filter((x) => x.team !== null)

// ── matchingProduct ─────────────────────────────────────────────────────────

test("matchingProduct: a driver's own Team Kit beats their other items", () => {
  assert.equal(matchingProduct('hamilton', 'ferrari', F)?.id, 'f-ham-kit')
})

test("matchingProduct: generic team gear beats another driver's item", () => {
  assert.equal(matchingProduct('sainz', 'ferrari', F)?.id, 'f-team-1')
})

test('matchingProduct: disabled products never match', () => {
  assert.equal(matchingProduct('norris', 'mclaren', F), undefined)
})

// ── dealOptions / dealFor ───────────────────────────────────────────────────

test("dealOptions: team level never offers another driver's product when generic team gear exists", () => {
  assert.deepEqual(ids(dealOptions({ driverId: 'sainz', team: 'ferrari', seed: 'sainz' }, F)), ['f-team-1'])
})

test("dealOptions: team level falls back to other drivers' items only when no generic gear exists", () => {
  const noGeneric = F.filter((x) => x.id !== 'f-team-1')
  const got = ids(dealOptions({ driverId: 'sainz', team: 'ferrari', seed: 'sainz' }, noGeneric))
  assert.deepEqual([...got].sort(), ['f-ham-cap', 'f-ham-kit', 'f-lec-1'])
})

test('dealOptions: a driver match comes first', () => {
  assert.equal(dealOptions({ driverId: 'hamilton', team: 'ferrari', seed: 'hamilton' }, F)[0].id, 'f-ham-kit')
  assert.equal(dealFor({ driverId: 'hamilton', team: 'ferrari', seed: 'hamilton' }, F)?.id, 'f-ham-kit')
})

test('dealOptions: no match falls back to general gear, deterministically', () => {
  const a = dealOptions({ driverId: 'norris', team: 'mclaren', seed: 'norris' }, F)
  assert.deepEqual([...ids(a)].sort(), ['g-1', 'g-2'])
  assert.deepEqual(a, dealOptions({ driverId: 'norris', team: 'mclaren', seed: 'norris' }, F))
})

test('dealOptions: without general gear, falls back to featured products', () => {
  assert.deepEqual(ids(dealOptions({ team: 'mclaren', seed: 'x' }, noGeneral)), ['f-team-1'])
})

test("dealOptions: a driver's item without a team (e.g. a Senna helmet) is not general gear", () => {
  const legend = p('legend', null, 'Model Cars & Collectibles', { driverId: 'senna' })
  assert.deepEqual(ids(dealOptions({ team: 'mclaren', seed: 'x' }, [...noGeneral, legend])), ['f-team-1'])
})

test('dealOptions: without featured products, falls back to every enabled product', () => {
  const plain = noGeneral.map((x) => ({ ...x, featured: false }))
  const got = dealOptions({ team: 'mclaren', seed: 'x' }, plain)
  assert.deepEqual([...ids(got)].sort(), ['f-ham-cap', 'f-ham-kit', 'f-lec-1', 'f-team-1'])
})

test('dealOptions: empty only when nothing is enabled', () => {
  const off = F.map((x) => ({ ...x, enabled: false }))
  assert.deepEqual(dealOptions({ seed: 'x' }, off), [])
})

test('dealOptions: the seeded pick is first and the rest keep list order', () => {
  const plain = noGeneral.map((x) => ({ ...x, featured: false }))
  const got = ids(dealOptions({ seed: 'lights-out' }, plain))
  const pool = ['f-team-1', 'f-ham-kit', 'f-ham-cap', 'f-lec-1']
  const pick = pool[hashSeed('lights-out') % pool.length]
  assert.deepEqual(got, [pick, ...pool.filter((x) => x !== pick)])
})

// ── slotProduct ─────────────────────────────────────────────────────────────

test('slotProduct: a second slot with one option renders nothing', () => {
  const [a, b] = F
  assert.equal(slotProduct([a], 0, 1), undefined)
  assert.equal(slotProduct([a, b], 1, 1), a)
  assert.equal(slotProduct([], 0, 0), undefined)
})

// ── hasAmazonContent (keeps the Ko-fi fundraiser away from Amazon cards) ─────

test('hasAmazonContent: shop, studio, game pages and driver pages carry Amazon cards', () => {
  for (const path of ['/shop', '/studio', '/games/lights-out', '/games/livery-designer/d/1-abc', '/drivers/hamilton']) {
    assert.equal(hasAmazonContent(path), true, path)
  }
})

test('hasAmazonContent: the rest of the site does not', () => {
  for (const path of ['/', '/games', '/drivers', '/results', '/blog/some-post', '/shopping', null]) {
    assert.equal(hasAmazonContent(path), false, String(path))
  }
})

// ── teamSlugFromName / hashSeed ─────────────────────────────────────────────

test('teamSlugFromName: labels, aliases and unknown names', () => {
  assert.equal(teamSlugFromName('Red Bull Racing'), 'red-bull-racing')
  assert.equal(teamSlugFromName('ferrari'), 'ferrari')
  assert.equal(teamSlugFromName('Sauber'), 'audi')
  assert.equal(teamSlugFromName('RB'), 'racing-bulls')
  assert.equal(teamSlugFromName('Lotus'), null)
  assert.equal(teamSlugFromName(undefined), null)
})

test('hashSeed: stable and non-negative', () => {
  assert.equal(hashSeed('abc'), hashSeed('abc'))
  assert.ok(hashSeed('abc') >= 0)
  assert.notEqual(hashSeed('abc'), hashSeed('abd'))
})

// ── shop ────────────────────────────────────────────────────────────────────

test('shopSections: every enabled product exactly once, no empty sections, fixed order', () => {
  const sections = shopSections(F)
  const all = sections.flatMap((s) => ids(s.products))
  assert.deepEqual([...all].sort(), ids(F.filter((x) => x.enabled)).sort())
  assert.ok(sections.every((s) => s.products.length > 0))
  const order = SHOP_CATEGORIES.map((c) => c.category)
  const idx = sections.map((s) => order.indexOf(s.category))
  assert.deepEqual(idx, [...idx].sort((a, b) => a - b))
})

test('shopHero: products with a heroLine, list order, never disabled', () => {
  const list = [...F, p('no-line', null, 'Caps', { heroLine: undefined })]
  assert.deepEqual(ids(shopHero(list)), ['f-team-1', 'f-ham-kit', 'f-ham-cap', 'f-lec-1', 'g-1', 'g-2'])
})

// ── invariants on the real catalogue ────────────────────────────────────────

test('catalogue: ids unique and the original 9 keep their order', () => {
  const all = ids(AFFILIATE_PRODUCTS)
  assert.equal(new Set(all).size, all.length)
  assert.deepEqual(all.slice(0, 9), [
    'red-bull-racing-hat-001',
    'red-bull-racing-toy-001',
    'red-bull-racing-toy-002',
    'ferrari-hat-001',
    'ferrari-toy-001',
    'ferrari-tshirt-001',
    'mclaren-toy-001',
    'mercedes-toy-001',
    'mercedes-jacket-001',
  ])
})

test('catalogue: every product follows the Amazon rules', () => {
  for (const x of AFFILIATE_PRODUCTS) {
    // Full amazon.com link with the tag, or Amazon's own SiteStripe short link (carries the tag).
    assert.match(
      x.href,
      /^(https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]{10}\?tag=anikanik04-20|https:\/\/link\.amazon\/[A-Za-z0-9]+)$/,
      x.id,
    )
    assert.ok(x.img.startsWith('https://m.media-amazon.com/images/'), x.id)
    assert.ok(x.team === null || x.team in TEAM_META, x.id)
    assert.ok(x.desc.trim().length > 0, x.id)
    assert.ok((x.heroLine ?? '').trim().length > 0, x.id)
    assert.equal(x.merchant, 'Amazon', x.id)
    assert.equal(x.cta, 'View on Amazon', x.id)
    assert.doesNotMatch(`${x.desc} ${x.heroLine}`, /official/i, x.id)
  }
  assert.ok(AFFILIATE_PRODUCTS.some((x) => x.featured))
})
