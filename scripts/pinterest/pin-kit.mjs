/**
 * Shared pieces for the Pinterest pin generator: page template, headless browser,
 * screenshots, racing-line drawing, posting schedule and the CSV for Pinterest's
 * "Bulk create Pins" upload. Adapted from the anik-anik pin kit.
 */
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

export const HERE = dirname(fileURLToPath(import.meta.url))
export const ROOT = join(HERE, '..', '..')
export const OUT_DIR = join(ROOT, 'public', 'pins')
export const SITE = 'https://f1racesignature.site'
export const W = 1000
export const H = 1500

const args = process.argv.slice(2)
export const arg = (name) => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// Site palette (carbon_fiber theme). All copy is white or a bright accent: no dim greys on black.
export const RED = '#e8002d'
export const SLOW = '#ff1744'
export const MID = '#ffea00'
export const FAST = '#00e676'

export const PAGE = (body) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800;900&family=Playfair+Display:ital,wght@1,600;1,700;1,800&family=JetBrains+Mono:wght@500;700;800&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:Inter,"Segoe UI",Arial,sans-serif;color:#fff;background:#050505;position:relative}
body:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 80% 55% at 50% 48%,rgba(255,255,255,.045),transparent 70%)}
.fit{overflow:hidden}
.mono{font-family:"JetBrains Mono",Consolas,monospace}
.display{font-family:"Playfair Display",Georgia,serif;font-style:italic;font-weight:700;letter-spacing:-.01em;line-height:1.02;text-wrap:balance}
.brand{position:absolute;top:58px;left:0;right:0;text-align:center;font-size:24px;font-weight:700;letter-spacing:.42em;color:#fff}
.toprule{position:absolute;top:0;left:0;right:0;height:8px;background:${RED}}
.kicker{display:inline-block;font-weight:800;font-size:26px;letter-spacing:.16em;text-transform:uppercase;border-radius:999px;padding:12px 26px}
.footer{position:absolute;left:0;right:0;bottom:0;height:120px;background:${RED};display:flex;align-items:center;justify-content:space-between;padding:0 56px}
.site{color:#fff;font-weight:900;font-size:42px;letter-spacing:-.02em}
.cta{color:#fff;font-weight:800;font-size:30px}
</style></head><body>${body}</body></html>`

export const footer = (cta) => `<div class="footer"><span class="site">f1racesignature.site</span><span class="cta">${esc(cta)}</span></div>`

/** Headline size by length so short lines fill the space and long ones still fit. */
export const sizeFor = (text, max, min, perChar = 1.6, base = 18) =>
  Math.max(min, Math.min(max, Math.round(max - (text.length - base) * perChar)))

// ── Racing-line art ────────────────────────────────────────────────────────────

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mix = (a, b, t) => {
  const [A, B] = [hex(a), hex(b)]
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`
}
/** Speed → colour on the site's slow-red / mid-yellow / fast-green heatmap. */
const heat = (t) => (t < 0.5 ? mix(SLOW, MID, t * 2) : mix(MID, FAST, (t - 0.5) * 2))

/** Catmull-Rom smoothing of a closed loop, carrying speed along. */
function smooth(pts, steps = 5) {
  const n = pts.length
  const out = []
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n]
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t
      const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
      out.push({ x: cr(p0.x, p1.x, p2.x, p3.x), y: cr(p0.y, p1.y, p2.y, p3.y), speed: p1.speed + (p2.speed - p1.speed) * t })
    }
  }
  return out
}

/**
 * An SVG of a real lap: dark track ribbon plus the line coloured by speed, fitted
 * (aspect kept) into a w×h box. Same projection as components/StaticPoster.tsx
 * (x·500, y·420) so the shape matches the site's posters.
 */
export function lapSvg(telemetry, w, h, { pad = 0.05, line = 7, ribbon = 34, glow = true, mono = null, opacity = 1 } = {}) {
  const raw = telemetry.points.map((p) => ({ x: p.x * 500, y: p.y * 420, speed: p.speed }))
  const pts = smooth(raw)
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y)
  const x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys)
  const s = Math.min((w * (1 - 2 * pad)) / (x1 - x0), (h * (1 - 2 * pad)) / (y1 - y0))
  const tx = (w - (x1 - x0) * s) / 2 - x0 * s
  const ty = (h - (y1 - y0) * s) / 2 - y0 * s
  const P = pts.map((p) => ({ x: +(p.x * s + tx).toFixed(1), y: +(p.y * s + ty).toFixed(1), speed: p.speed }))
  const d = P.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('') + 'Z'

  // Colour scale on the 5th–95th percentile so one slow hairpin doesn't wash out the rest.
  const sorted = raw.map((p) => p.speed).sort((a, b) => a - b)
  const lo = sorted[Math.floor(sorted.length * 0.05)], hi = sorted[Math.floor(sorted.length * 0.95)]
  const norm = (v) => Math.max(0, Math.min(1, (v - lo) / (hi - lo || 1)))

  const segs = P.map((p, i) => {
    const q = P[(i + 1) % P.length]
    const c = mono ?? heat(norm((p.speed + q.speed) / 2))
    return `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke="${c}"/>`
  }).join('')

  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;opacity:${opacity}">
    <defs><filter id="g" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter></defs>
    <path d="${d}" fill="none" stroke="#1c1c1c" stroke-width="${ribbon}" stroke-linejoin="round"/>
    <path d="${d}" fill="none" stroke="#2b2b2b" stroke-width="${ribbon * 0.62}" stroke-linejoin="round"/>
    ${glow ? `<g stroke-width="${line * 2.6}" stroke-linecap="round" filter="url(#g)" opacity=".55">${segs}</g>` : ''}
    <g stroke-width="${line}" stroke-linecap="round">${segs}</g>
  </svg>`
}

/** A circuit's real centreline (public/data/tracks/*.json) drawn in one colour, with glow. */
export function trackSvg(track, w, h, color, { line = 10 } = {}) {
  return `<svg width="${w}" height="${h}" viewBox="${track.viewBox}" preserveAspectRatio="xMidYMid meet" style="display:block;overflow:visible">
    <defs><filter id="t" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter></defs>
    <path d="${track.centerlinePath}" fill="none" stroke="${color}" stroke-width="${line * 2.4}" stroke-linejoin="round" stroke-linecap="round" filter="url(#t)" opacity=".5"/>
    <path d="${track.centerlinePath}" fill="none" stroke="${color}" stroke-width="${line}" stroke-linejoin="round" stroke-linecap="round"/>
  </svg>`
}

// ── Browser + screenshots ──────────────────────────────────────────────────────

const BROWSERS = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
]

/** A headless browser on its own throwaway profile. */
export async function openBrowser() {
  const executablePath = process.env.CHROME_PATH || BROWSERS.find((p) => existsSync(p))
  if (!executablePath) throw new Error('Edge/Chrome not found (set CHROME_PATH)')
  const profile = mkdtempSync(join(tmpdir(), 'f1-pins-'))
  // Windows sometimes hands child processes __COMPAT_LAYER=DetectorsAppHealth;
  // with it Edge exits at once ("Failed to launch the browser process: Code: 0").
  const env = { ...process.env }
  delete env.__COMPAT_LAYER
  const browser = await puppeteer.launch({ executablePath, headless: true, userDataDir: profile, env, args: ['--hide-scrollbars'] })
  browser.closeAndClean = async () => {
    await browser.close().catch(() => {})
    rmSync(profile, { recursive: true, force: true })
  }
  return browser
}

/** Renders one pin to a JPEG, failing if any [data-fit] text overflows its box. */
export async function shoot(browser, html, file) {
  const page = await browser.newPage()
  try {
    await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 })
    await page.setContent(PAGE(html), { waitUntil: 'networkidle0', timeout: 60_000 })
    await page.evaluate(() => document.fonts.ready)
    const problem = await page.evaluate(() => {
      for (const el of document.querySelectorAll('[data-fit]'))
        if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) return `text too big: ${el.innerText}`
      return null
    })
    if (problem) throw new Error(`${file}: ${problem}`)
    await page.screenshot({ path: file, type: 'jpeg', quality: 88 })
  } finally {
    await page.close().catch(() => {})
  }
}

// ── Schedule + CSV ─────────────────────────────────────────────────────────────

/**
 * Posting times in UTC. The F1 audience is split between Europe and the Americas:
 * 12:00 = Europe lunch / US East morning, 17:00 = Europe evening / US lunch,
 * 22:00 = US evening.
 */
export const SLOT_HOURS_UTC = [12, 17, 22]

/** Tomorrow 00:00 UTC: the default start, so the first pin lands on tomorrow's first slot. */
export const defaultStart = () => {
  const d = new Date()
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1))
}

/** `count` posting times (UTC, no zone suffix, as Pinterest's CSV wants) from `start`, at the given UTC hours each day. */
export function schedule(count, start, hours) {
  const sortedHours = [...hours].sort((a, b) => a - b)
  const times = []
  const day = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()))
  while (times.length < count) {
    for (const h of sortedHours) {
      const t = new Date(day.getTime() + h * 3600_000)
      if (t >= start && times.length < count) times.push(t)
    }
    day.setUTCDate(day.getUTCDate() + 1)
  }
  return times.map((t) => t.toISOString().replace(/\.\d{3}Z$/, ''))
}

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`

/** Writes the bulk-upload CSV after checking Pinterest's title and description limits. */
export function writeCsv(file, pins, times) {
  for (const p of pins) if (p.title.length > 100) throw new Error(`title over 100 characters: ${p.title}`)
  for (const p of pins) if (p.description.length > 500) throw new Error(`description over 500 characters (${p.description.length}): ${p.title}`)
  const header = ['Title', 'Media URL', 'Pinterest board', 'Thumbnail', 'Description', 'Link', 'Publish date', 'Keywords']
  const rows = pins.map((p, i) => [p.title, p.media, p.board, '', p.description, p.link, times[i], p.keywords])
  writeFileSync(file, [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n')
}
