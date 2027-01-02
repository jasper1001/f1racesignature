import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fetchJsonOrThrow, fetchJsonWithRetry, retryDelayMs, UpstreamDataError } from './retryFetch.ts'

const res = (status: number, body: unknown = {}) => ({ ok: status < 400, status, json: async () => body })

test('retries a rate-limited request with a distinct URL and returns the data', async () => {
  const urls: string[] = []
  const out = await fetchJsonWithRetry(async (url) => {
    urls.push(url)
    return urls.length === 1 ? res(429) : res(200, { ok: 1 })
  }, 'https://x/a.json', { attempts: 3, delayMs: 0 })
  assert.deepEqual(out, { ok: 1 })
  assert.deepEqual(urls, ['https://x/a.json', 'https://x/a.json?retry=1'])
})

test('appends the retry marker to an existing query string', async () => {
  const urls: string[] = []
  await fetchJsonWithRetry(async (url) => {
    urls.push(url)
    return urls.length === 1 ? res(503) : res(200)
  }, 'https://x/a.json?limit=100', { attempts: 3, delayMs: 0 })
  assert.equal(urls[1], 'https://x/a.json?limit=100&retry=1')
})

test('does not retry a 404', async () => {
  let calls = 0
  const out = await fetchJsonWithRetry(async () => { calls++; return res(404) }, 'https://x/a.json', { attempts: 3, delayMs: 0 })
  assert.equal(out, null)
  assert.equal(calls, 1)
})

test('gives up after the last attempt, including on network errors', async () => {
  let calls = 0
  const out = await fetchJsonWithRetry(async () => { calls++; throw new Error('net') }, 'https://x/a.json', { attempts: 3, delayMs: 0 })
  assert.equal(out, null)
  assert.equal(calls, 3)
})

test('retryDelayMs grows with each attempt and adds jitter', () => {
  assert.equal(retryDelayMs(1, 1000, null, () => 0), 1000)
  assert.equal(retryDelayMs(2, 1000, null, () => 0), 2000)
  assert.equal(retryDelayMs(2, 1000, null, () => 0.5), 2500)
})

test('retryDelayMs honours a Retry-After header, capped at 10 seconds', () => {
  assert.equal(retryDelayMs(1, 1000, '3', () => 0), 3000)
  assert.equal(retryDelayMs(1, 1000, '60', () => 0), 10000)
  assert.equal(retryDelayMs(1, 1000, 'soon', () => 0), 1000)
})

test('fetchJsonOrThrow throws UpstreamDataError once retries are exhausted', async () => {
  await assert.rejects(
    fetchJsonOrThrow(async () => res(503), 'https://x/a.json', undefined, { attempts: 2, delayMs: 0 }),
    UpstreamDataError,
  )
})

test('fetchJsonOrThrow throws on a malformed body and passes a valid (even empty) one', async () => {
  const hasEnvelope = (d: unknown) => typeof d === 'object' && d !== null && 'MRData' in d
  await assert.rejects(
    fetchJsonOrThrow(async () => res(200, { error: 'x' }), 'https://x/a.json', hasEnvelope, { attempts: 1, delayMs: 0 }),
    UpstreamDataError,
  )
  const empty = { MRData: { RaceTable: { Races: [] } } }
  assert.deepEqual(await fetchJsonOrThrow(async () => res(200, empty), 'https://x/a.json', hasEnvelope, { attempts: 1, delayMs: 0 }), empty)
})
