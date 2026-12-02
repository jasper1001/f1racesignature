#!/usr/bin/env node
/**
 * Makes Pinterest pin images (1000x1500) for F1RaceSignature and a CSV for
 * Pinterest's "Bulk create Pins" upload:
 *   • race    — one racing-line poster per legendary lap (public/data/races.json) → /race/{id}
 *   • game    — one per mini-game in lib/games/registry.ts → /games/{id}
 *   • article — one per blog article in lib/articles.ts → /blog/{slug}
 *   • livery  — 3D renders from the Livery Designer (run capture-liveries.mjs first) → /games/livery-designer
 *
 *   node scripts/pinterest/make-pins.mjs [--types race,game,article] [--ids a,b] [--csv file.csv]
 *                                        [--start 2026-12-03T00:00:00Z] [--per-day 3 | --hours 12,17,22]
 *
 * Images go to public/pins/ (served at https://f1racesignature.site/pins/...), so they
 * must be pushed and deployed before the CSV is uploaded: Pinterest downloads them by URL.
 * The CSV goes to scripts/pinterest/pinterest-bulk.csv by default.
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createJiti } from 'jiti'
import {
  HERE, OUT_DIR, RED, ROOT, SITE, SLOT_HOURS_UTC, FAST, MID, SLOW, W,
  arg, defaultStart, esc, footer, lapSvg, openBrowser, schedule, shoot, sizeFor, trackSvg, writeCsv,
} from './pin-kit.mjs'
import { ARTICLE_LAP, BOARDS, GAMES as GAME_PINS, KEYWORDS, LIVERY_SHOTS, MODEL_CREDIT } from './pins.config.mjs'

const json = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'))
const jiti = createJiti(import.meta.url, { alias: { '@': ROOT } })
const { GAMES } = await jiti.import(join(ROOT, 'lib', 'games', 'registry.ts'))
const { ARTICLES } = await jiti.import(join(ROOT, 'lib', 'articles.ts'))

const RACES = json('public/data/races.json')
const driversRaw = json('public/data/drivers.json')
const DRIVERS = new Map((Array.isArray(driversRaw) ? driversRaw : Object.values(driversRaw)).map((d) => [d.id, d]))
const telemetry = (file) => json(`public/data/telemetry/${file}.json`)
const track = (id) => json(`public/data/tracks/${id}.json`)

const CSV_FILE = join(HERE, arg('--csv') ?? 'pinterest-bulk.csv')
const utm = (type, id) => `utm_source=pinterest&utm_medium=social&utm_campaign=${type}&utm_content=${id}`
const clip = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)).replace(/[,;:—–-]$/, '') + '…')

const brand = `<div class="toprule"></div><div class="brand mono">F1RACESIGNATURE</div>`
const pill = (text, color) =>
  `<span class="kicker mono" style="border:3px solid ${color};color:#fff">${esc(text)}</span>`

// ── Designs ────────────────────────────────────────────────────────────────────

function racePin(race) {
  const driver = DRIVERS.get(race.driverId)
  if (!driver) throw new Error(`unknown driver ${race.driverId}`)
  const t = telemetry(race.telemetryFile)
  const full = `${race.circuitName} · ${race.location}`
  const place = full.length <= 42 ? full : race.circuitName
  const stat = (label, value, color = '#fff') => `<div>
      <div class="mono" style="font-size:20px;font-weight:700;letter-spacing:.24em;color:#e5e5e5">${label}</div>
      <div class="mono" style="font-size:52px;font-weight:800;color:${color};margin-top:6px">${esc(value)}</div></div>`
  const html = `${brand}
    <div class="fit" data-fit style="position:absolute;top:112px;left:56px;right:56px;height:262px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">
      <div class="mono" style="color:${RED};font-size:26px;font-weight:800;letter-spacing:.22em">LEGENDARY LAP · ${race.year}</div>
      <div class="display" style="font-size:${sizeFor(driver.name, 112, 70, 5, 14)}px;margin-top:14px">${esc(driver.name)}</div>
      <div style="font-size:38px;font-weight:700;margin-top:14px">${esc(race.name)}</div>
    </div>
    <div style="position:absolute;top:384px;left:40px">${lapSvg(t, 920, 770)}</div>
    <div style="position:absolute;top:1172px;left:56px;right:56px;height:2px;background:#3a3a3a"></div>
    <div style="position:absolute;top:1196px;left:56px;right:56px;display:flex;justify-content:space-between">
      ${stat('LAP TIME', t.lapTime ?? race.lapTime, RED)}${stat('TOP SPEED', `${t.topSpeed} km/h`)}${stat('AVG', `${t.averageSpeed} km/h`)}
    </div>
    <div style="position:absolute;top:1322px;left:56px;right:56px;display:flex;justify-content:space-between;align-items:center">
      <div class="fit" data-fit style="font-size:24px;font-weight:700;white-space:nowrap;max-width:560px">${esc(place)}</div>
      <div class="mono" style="display:flex;align-items:center;gap:12px;font-size:20px;font-weight:700;letter-spacing:.14em">SLOW
        <span style="width:150px;height:10px;border-radius:5px;background:linear-gradient(90deg,${SLOW},${MID},${FAST})"></span>FAST</div>
    </div>
    ${footer('Make your own poster →')}`
  return {
    id: race.id,
    html,
    title: `${driver.name} · ${race.name} | F1 Racing Line Poster`,
    description:
      `${race.description} Real telemetry from ${driver.name}'s lap at ${race.circuitName} turned into art: ` +
      `${t.lapTime ?? race.lapTime} lap, ${t.topSpeed} km/h top speed, coloured by speed. Make your own free F1 poster on F1RaceSignature.`,
    link: `${SITE}/race/${race.id}?${utm('race', race.id)}`,
    keywords: `${driver.name.toLowerCase()}, ${race.circuitName.toLowerCase()}, ${KEYWORDS.race}`,
  }
}

function gamePin(game) {
  const cfg = GAME_PINS[game.id]
  if (!cfg) throw new Error(`no hook/track for game ${game.id} in pins.config.mjs`)
  const html = `${brand}
    <div style="position:absolute;top:128px;left:0;right:0;text-align:center">${pill(`Free F1 game · ${game.tag}`, game.accent)}</div>
    <div class="fit" data-fit style="position:absolute;top:218px;left:64px;right:64px;height:270px;display:flex;align-items:center;justify-content:center;text-align:center">
      <div class="display" style="font-size:${sizeFor(cfg.hook, 100, 74, 1.6, 20)}px">${esc(cfg.hook)}</div>
    </div>
    <div style="position:absolute;top:520px;left:120px">${trackSvg(track(cfg.track), 760, 590, game.accent)}</div>
    <div class="fit" data-fit style="position:absolute;top:1150px;left:72px;right:72px;height:150px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
      <div style="font-size:34px;font-weight:700;line-height:1.25;text-wrap:balance">${esc(game.blurb)}</div>
    </div>
    <div class="mono" style="position:absolute;top:1316px;left:0;right:0;text-align:center;font-size:24px;font-weight:800;letter-spacing:.12em;color:${game.accent}">
      ${esc(game.title.toUpperCase())} · ${esc(game.duration.replace('~', '').toUpperCase())} · NO SIGN-UP</div>
    ${footer('Play free →')}`
  return {
    id: game.id,
    html,
    title: `${game.title}: ${cfg.hook} | Free F1 Game`.length <= 100 ? `${game.title}: ${cfg.hook} | Free F1 Game` : `${game.title} | Free F1 Game`,
    description: `${game.description} Free to play in your browser, ${game.duration.replace('~', 'about ')}, no sign-up. One of ${GAMES.length} F1 games and quizzes on F1RaceSignature.`,
    link: `${SITE}${game.href}?${utm('game', game.id)}`,
    keywords: `${game.title.toLowerCase()}, ${KEYWORDS.game}`,
  }
}

function articlePin(article, i) {
  const lapId = ARTICLE_LAP[article.slug] ?? RACES[i % RACES.length].id
  const race = RACES.find((r) => r.id === lapId)
  if (!race) throw new Error(`unknown lap ${lapId} for article ${article.slug}`)
  const html = `${brand}
    <div style="position:absolute;top:128px;left:0;right:0;text-align:center">${pill(article.category, RED)}</div>
    <div class="fit" data-fit style="position:absolute;top:214px;left:64px;right:64px;height:380px;display:flex;align-items:center;justify-content:center;text-align:center">
      <div class="display" style="font-size:${sizeFor(article.title, 96, 66, 0.75, 40)}px">${esc(article.title)}</div>
    </div>
    <div style="position:absolute;top:610px;left:60px">${lapSvg(telemetry(race.telemetryFile), 880, 560, { line: 6, ribbon: 28 })}</div>
    <div style="position:absolute;top:1178px;left:72px;right:72px;text-align:center;font-size:29px;font-weight:600;line-height:1.32;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">${esc(article.description)}</div>
    <div class="mono" style="position:absolute;top:1328px;left:0;right:0;text-align:center;font-size:22px;font-weight:800;letter-spacing:.16em;color:${RED}">${article.readMinutes}-MIN READ</div>
    ${footer('Read the guide →')}`
  return {
    id: article.slug,
    html,
    title: clip(article.title, 100),
    description: clip(`${article.description} ${article.intro}`, 440) + ' Read the full guide free on F1RaceSignature.',
    link: `${SITE}/blog/${article.slug}?${utm('article', article.slug)}`,
    keywords: `${article.category.toLowerCase()}, ${KEYWORDS.article}`,
  }
}

// Livery pins sit on the designer's cream studio backdrop, so the dark-on-light copy here is deliberate.
const LIVERY_HEADLINES = ['Design your own F1 livery', 'Paint a real F1 car in 3D', 'Which livery would you race?', 'Build your dream F1 car']
const INK = '#1a1712'

function liveryPin(shot, i) {
  const file = join(HERE, 'livery-shots', `${shot.id}.png`)
  if (!existsSync(file)) throw new Error(`no render for ${shot.id}: run node scripts/pinterest/capture-liveries.mjs first`)
  const src = `data:image/png;base64,${readFileSync(file).toString('base64')}`
  const headline = LIVERY_HEADLINES[i % LIVERY_HEADLINES.length]
  const fade = 'linear-gradient(180deg,transparent 0,#000 16%,#000 84%,transparent 100%)'
  const html = `
    <div style="position:absolute;inset:0;background:linear-gradient(180deg,#f6f3ec 0%,#ebe5d8 55%,#dcd4c3 100%)"></div>
    <div class="toprule"></div><div class="brand mono" style="color:${INK}">F1RACESIGNATURE</div>
    <div style="position:absolute;top:128px;left:0;right:0;text-align:center"><span class="kicker mono" style="border:3px solid ${RED};color:${INK}">Free 3D livery designer</span></div>
    <div class="fit" data-fit style="position:absolute;top:214px;left:64px;right:64px;height:230px;display:flex;align-items:center;justify-content:center;text-align:center">
      <div class="display" style="color:${INK};font-size:${sizeFor(headline, 104, 78, 1.6, 20)}px">${esc(headline)}</div>
    </div>
    <div style="position:absolute;top:440px;left:0;width:${W}px;height:700px;overflow:hidden;-webkit-mask-image:${fade};mask-image:${fade}">
      <img src="${src}" style="position:absolute;left:0;top:-135px;width:1000px">
    </div>
    <div class="fit" data-fit style="position:absolute;top:1150px;left:64px;right:64px;height:90px;display:flex;align-items:center;justify-content:center;text-align:center">
      <div style="color:${INK};font-size:40px;font-weight:800">Livery: ${esc(shot.hook)}</div>
    </div>
    <div class="mono" style="position:absolute;top:1252px;left:0;right:0;text-align:center;font-size:23px;font-weight:800;letter-spacing:.12em;color:${RED}">7 PAINT ZONES · 10 PATTERNS · 3 FINISHES</div>
    <div style="position:absolute;top:1318px;left:40px;right:40px;text-align:center;font-size:17px;font-weight:600;color:#4a4337">${esc(MODEL_CREDIT)}</div>
    ${footer('Design yours free →')}`
  return {
    id: shot.id,
    html,
    title: `${shot.hook} F1 Livery | Design Your Own F1 Car in 3D`,
    description:
      `A ${shot.hook.toLowerCase()} livery made in the free 3D Livery Designer on F1RaceSignature. Paint seven zones of a 2022-spec F1 car, ` +
      `choose gloss, matte or metallic, add stripes, flames, camo or lightning, then spin it in 3D and save it. No sign-up. ${MODEL_CREDIT}.`,
    link: `${SITE}/games/livery-designer?${utm('livery', shot.id)}`,
    keywords: KEYWORDS.livery,
  }
}

const SOURCES = {
  race: () => RACES.map(racePin),
  game: () => GAMES.map(gamePin),
  article: () => ARTICLES.map(articlePin),
  livery: () => LIVERY_SHOTS.map(liveryPin),
}

/** Spreads each type evenly through the schedule (no week of nothing but posters). */
function interleave(groups) {
  return groups
    .flatMap((g) => g.map((pin, i) => ({ pin, key: (i + 0.5) / g.length })))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.pin)
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true })
  const types = (arg('--types') ?? 'race,game,article,livery').split(',')
  const only = arg('--ids')?.split(',')
  const groups = types.map((type) => {
    if (!SOURCES[type]) throw new Error(`unknown type ${type}`)
    return SOURCES[type]()
      .filter((p) => !only || only.includes(p.id))
      .map((p) => ({ ...p, type, file: `${type}-${p.id}.jpg`, board: BOARDS[type] }))
  })
  const pins = interleave(groups)

  const browser = await openBrowser()
  try {
    for (const p of pins) {
      await shoot(browser, p.html, join(OUT_DIR, p.file))
      console.log('made', p.file)
    }
  } finally {
    await browser.closeAndClean()
  }

  const start = arg('--start') ? new Date(arg('--start')) : defaultStart()
  const hours = arg('--hours') ? arg('--hours').split(',').map(Number) : SLOT_HOURS_UTC.slice(0, Number(arg('--per-day') ?? 3))
  const times = schedule(pins.length, start, hours)
  writeCsv(CSV_FILE, pins.map((p) => ({ ...p, media: `${SITE}/pins/${p.file}` })), times)

  const days = (new Date(times.at(-1) + 'Z') - Date.now()) / 86_400_000
  console.log(`\n${pins.length} pins, first ${times[0]} UTC, last ${times.at(-1)} UTC`)
  if (days > 30) console.log(`⚠ the last pin is ${Math.ceil(days)} days out; Pinterest only schedules ~30 days ahead. Split the CSV or post more per day.`)
  console.log('CSV:', CSV_FILE)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
