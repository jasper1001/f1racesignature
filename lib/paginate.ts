// Sequential, retrying pagination. The Jolpica API rate-limits bursts (a handful
// of requests per second), so firing every page in parallel silently drops some
// of them. Fetching one page at a time — with a short retry on failure — keeps
// a season's results complete.

export interface Page<T> {
  total: number
  items: T[]
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * Collect every item across offset-paginated pages. If a page still fails after
 * its retries, collection stops there: the items fetched so far are returned with
 * `complete: false`, so callers can refuse to present partial data as the whole.
 */
export async function collectPages<T>(
  fetchPage: (offset: number) => Promise<Page<T> | null>,
  pageSize: number,
  opts: { retries: number; delayMs: number } = { retries: 2, delayMs: 800 },
): Promise<{ items: T[]; complete: boolean }> {
  const out: T[] = []
  let total = Infinity
  for (let offset = 0; offset < total; offset += pageSize) {
    let page: Page<T> | null = null
    for (let attempt = 0; attempt <= opts.retries && !page; attempt++) {
      if (attempt > 0 && opts.delayMs > 0) await sleep(opts.delayMs * attempt)
      page = await fetchPage(offset)
    }
    if (!page) return { items: out, complete: false }
    total = page.total
    out.push(...page.items)
  }
  return { items: out, complete: true }
}
