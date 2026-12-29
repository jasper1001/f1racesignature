// A tiny in-process request throttle: at most `maxConcurrent` tasks in flight and
// task starts spaced at least `minSpacingMs` apart. Used for the Jolpica API,
// which rate-limits bursts — a production build renders many pages at once and
// would otherwise fire dozens of requests in the same instant.

export function createThrottle({ maxConcurrent, minSpacingMs }: { maxConcurrent: number; minSpacingMs: number }) {
  let active = 0
  let nextStart = 0
  const queue: (() => void)[] = []

  const pump = () => {
    if (active >= maxConcurrent || queue.length === 0) return
    const wait = Math.max(0, nextStart - Date.now())
    if (wait > 0) {
      setTimeout(pump, wait)
      return
    }
    active++
    nextStart = Date.now() + minSpacingMs
    queue.shift()!()
    pump()
  }

  return function run<T>(task: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      queue.push(() => {
        task().then(resolve, reject).finally(() => {
          active--
          pump()
        })
      })
      pump()
    })
  }
}
