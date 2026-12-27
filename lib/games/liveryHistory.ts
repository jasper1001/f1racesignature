// Undo/redo for the Livery Designer. Pure and immutable so it can be tested and
// dropped into React state as-is.
//
// Rapid changes with the same key (e.g. dragging one colour picker) within
// MERGE_WINDOW_MS update the current step instead of creating dozens of steps.

export const HISTORY_LIMIT = 50
export const MERGE_WINDOW_MS = 400

export interface History<T> {
  past: T[]
  present: T
  future: T[]
  lastKey: string | null
  lastAt: number
}

export function createHistory<T>(initial: T): History<T> {
  return { past: [], present: initial, future: [], lastKey: null, lastAt: 0 }
}

export function pushHistory<T>(h: History<T>, next: T, opts: { key?: string; at?: number } = {}): History<T> {
  if (next === h.present) return h
  const key = opts.key ?? null
  const at = opts.at ?? Date.now()
  const merge = key !== null && key === h.lastKey && at - h.lastAt < MERGE_WINDOW_MS
  const past = merge ? h.past : [...h.past, h.present].slice(-HISTORY_LIMIT)
  return { past, present: next, future: [], lastKey: key, lastAt: at }
}

export function undoHistory<T>(h: History<T>): History<T> {
  if (!h.past.length) return h
  return {
    past: h.past.slice(0, -1),
    present: h.past[h.past.length - 1],
    future: [h.present, ...h.future],
    lastKey: null,
    lastAt: 0,
  }
}

export function redoHistory<T>(h: History<T>): History<T> {
  if (!h.future.length) return h
  return {
    past: [...h.past, h.present].slice(-HISTORY_LIMIT),
    present: h.future[0],
    future: h.future.slice(1),
    lastKey: null,
    lastAt: 0,
  }
}

export const canUndo = <T>(h: History<T>): boolean => h.past.length > 0
export const canRedo = <T>(h: History<T>): boolean => h.future.length > 0
