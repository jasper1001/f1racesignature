// JSON fetch that survives the Jolpica API's burst rate limit. A production build
// renders many pages at once, and a 429 there used to blank whole sections (the
// standings, the title chart) until the next hourly revalidation. Retries use a
// distinct URL (?retry=n) so a cached failure is never handed back.

export interface MinimalResponse {
  ok: boolean
  status: number
  headers?: { get(name: string): string | null }
  json(): Promise<unknown>
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const retryable = (status: number) => status === 429 || status >= 500

/**
 * Wait before retry `attempt` (1-based): linear backoff plus random jitter, so
 * parallel build workers that were rate-limited together don't retry in lockstep.
 * A Retry-After header (seconds) wins when present, capped at 10 s.
 */
export function retryDelayMs(attempt: number, baseMs: number, retryAfter: string | null, rand: () => number = Math.random): number {
  const seconds = retryAfter !== null ? Number(retryAfter) : NaN
  if (Number.isFinite(seconds) && seconds >= 0) return Math.min(seconds * 1000, 10_000)
  return baseMs * attempt + Math.round(rand() * baseMs)
}

function retryUrl(url: string, attempt: number): string {
  if (attempt === 0) return url
  return `${url}${url.includes('?') ? '&' : '?'}retry=${attempt}`
}

/** Fetch JSON, retrying rate limits, server errors and network failures. Returns null on failure. */
export async function fetchJsonWithRetry<T>(
  doFetch: (url: string) => Promise<MinimalResponse>,
  url: string,
  opts: { attempts: number; delayMs: number } = { attempts: 5, delayMs: 1000 },
): Promise<T | null> {
  let retryAfter: string | null = null
  for (let attempt = 0; attempt < opts.attempts; attempt++) {
    if (attempt > 0 && opts.delayMs > 0) await sleep(retryDelayMs(attempt, opts.delayMs, retryAfter))
    retryAfter = null
    try {
      const res = await doFetch(retryUrl(url, attempt))
      if (res.ok) return (await res.json()) as T
      if (!retryable(res.status)) return null
      retryAfter = res.headers?.get('retry-after') ?? null
    } catch {
      // network error — retry
    }
  }
  return null
}

/**
 * Thrown when upstream data can't be fetched (or comes back malformed). Pages that
 * read the F1 API are statically generated with ISR, so throwing is the safe
 * failure: during `next build` it fails the build (production keeps the previous
 * deployment), and during a background revalidation Next.js keeps serving the
 * last good page. Returning null instead used to render empty sections.
 */
export class UpstreamDataError extends Error {
  name = 'UpstreamDataError'
}

/** Like fetchJsonWithRetry, but throws UpstreamDataError instead of returning null. */
export async function fetchJsonOrThrow<T>(
  doFetch: (url: string) => Promise<MinimalResponse>,
  url: string,
  isValid: (data: unknown) => boolean = () => true,
  opts?: { attempts: number; delayMs: number },
): Promise<T> {
  const data = await fetchJsonWithRetry<T>(doFetch, url, opts)
  if (data === null) throw new UpstreamDataError(`Upstream request failed after retries: ${url}`)
  if (!isValid(data)) throw new UpstreamDataError(`Upstream returned malformed data: ${url}`)
  return data
}
