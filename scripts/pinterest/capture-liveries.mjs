#!/usr/bin/env node
/**
 * Captures real 3D renders from the live Livery Designer for the livery pins:
 * opens /games/livery-designer in headless Edge, stops the auto-spin, applies each
 * team-inspired preset (optionally with a pattern) and saves the WebGL canvas.
 *
 *   node scripts/pinterest/capture-liveries.mjs [--url http://localhost:3000]
 *
 * Shots go to scripts/pinterest/livery-shots/<id>.png (git-ignored); make-pins.mjs
 * --types livery turns them into pins. Which designs are shot is LIVERY_SHOTS in
 * pins.config.mjs.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { HERE, SITE, arg, openBrowser } from './pin-kit.mjs'
import { LIVERY_SHOTS } from './pins.config.mjs'

const OUT = join(HERE, 'livery-shots')
const URL = `${arg('--url') ?? SITE}/games/livery-designer`
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Clicks the first button whose visible text is exactly `label`. */
async function clickButton(page, label) {
  const ok = await page.evaluate((label) => {
    const b = [...document.querySelectorAll('button')].find((el) => el.innerText.trim() === label)
    b?.click()
    return !!b
  }, label)
  if (!ok) throw new Error(`no button "${label}" on ${URL}`)
}

async function main() {
  mkdirSync(OUT, { recursive: true })
  const browser = await openBrowser()
  try {
    const page = await browser.newPage()
    // Wide desktop stage so the car fills the frame; 2x for a crisp pin.
    await page.setViewport({ width: 1500, height: 1150, deviceScaleFactor: 2 })
    await page.goto(URL, { waitUntil: 'networkidle0', timeout: 120_000 })
    await page.waitForSelector('canvas', { timeout: 60_000 })
    await sleep(4000) // GLB + environment map
    await clickButton(page, 'Stop spin')

    for (const shot of LIVERY_SHOTS) {
      await clickButton(page, shot.preset)
      if (shot.pattern) await clickButton(page, shot.pattern)
      await sleep(1500)
      const data = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'))
      writeFileSync(join(OUT, `${shot.id}.png`), Buffer.from(data.split(',')[1], 'base64'))
      console.log('shot', shot.id)
    }
  } finally {
    await browser.closeAndClean()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
