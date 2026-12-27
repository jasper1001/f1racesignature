// Tell Bing (and the other IndexNow engines: Yandex, Seznam, Naver, ...) which
// pages exist or changed, so they are crawled within minutes instead of waiting.
//
//   npm run indexnow                     every URL in the live sitemap
//   npm run indexnow -- /shop /games     only these paths
//
// Run it AFTER a deploy is live: the engines fetch the key file from the site to
// check the submission, so it must already be served. The key is public by
// design (it sits at the site root); it only proves we own the host.

const HOST = 'f1racesignature.site'
const SITE = `https://${HOST}`
const KEY = 'd5c734e2634b53745f43f88981f13514'
const KEY_LOCATION = `${SITE}/${KEY}.txt`
const ENDPOINT = 'https://api.indexnow.org/indexnow'
const UA = { 'User-Agent': 'f1racesignature-indexnow/1.0' }

async function sitemapUrls() {
  const res = await fetch(`${SITE}/sitemap.xml`, { headers: UA })
  if (!res.ok) throw new Error(`sitemap.xml: HTTP ${res.status}`)
  const xml = await res.text()
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim())
}

async function main() {
  // The engines reject the whole batch if the key file is not served correctly.
  const keyRes = await fetch(KEY_LOCATION, { headers: UA })
  const served = keyRes.ok ? (await keyRes.text()).trim() : ''
  if (served !== KEY) throw new Error(`Key file not live at ${KEY_LOCATION} (HTTP ${keyRes.status}). Deploy first.`)

  const paths = process.argv.slice(2)
  const urlList = paths.length
    ? paths.map((p) => (p.startsWith('http') ? p : `${SITE}${p.startsWith('/') ? '' : '/'}${p}`))
    : await sitemapUrls()
  const foreign = urlList.filter((u) => new URL(u).host !== HOST)
  if (foreign.length) throw new Error(`Not on ${HOST}: ${foreign.join(', ')}`)
  if (!urlList.length) throw new Error('No URLs to submit')

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { ...UA, 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList }),
  })
  // 200 = accepted, 202 = accepted (key check pending). Anything else is an error.
  const body = await res.text()
  if (res.status !== 200 && res.status !== 202) throw new Error(`IndexNow HTTP ${res.status}: ${body}`)
  console.log(`IndexNow: submitted ${urlList.length} URL(s) — HTTP ${res.status}`)
}

main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
