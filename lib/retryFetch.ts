// JSON fetch that survives the Jolpica API's burst rate limit. A production build
// renders many pages at once, and a 429 there used to blank whole sections (the
// standings, the title chart) until the next hourly revalidation. Retries use a
// distinct URL (?retry=n) so a cached failure is never handed back.

export interface MinimalResponse {
  ok: boolean
  status: number
  json(): Promise<unknown>
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const retryable = (status: number) => status === 429 || status >= 500

function retryUrl(url: string, attempt: number): string {
  if (attempt === 0) return url
  return `${url}${url.includes('?') ? '&' : '?'}retry=${attempt}`
}

/** Fetch JSON, retrying rate limits, server errors and network failures. Returns null on failure. */
export async function fetchJsonWithRetry<T>(
  doFetch: (url: string) => Promise<MinimalResponse>,
  url: string,
  opts: { attempts: number; delayMs: number } = { attempts: 3, delayMs: 1000 },
): Promise<T | null> {
  for (let attempt = 0; attempt < opts.attempts; attempt++) {
    if (attempt > 0 && opts.delayMs > 0) await sleep(opts.delayMs * attempt)
    try {
      const res = await doFetch(retryUrl(url, attempt))
      if (res.ok) return (await res.json()) as T
      if (!retryable(res.status)) return null
    } catch {
      // network error — retry
    }
  }
  return null
}
