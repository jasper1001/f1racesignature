// Share-link codes for the Livery Designer: the whole design packed into a
// short, URL-safe string, so a link opens the sender's exact car with nothing
// stored on a server.
//
// Format (v1), five parts joined by '-':
//   1-<7 colours as 42 hex chars, ZONE_LABELS order>-<finish idx><pattern idx>-<number>-<name>
// e.g. 1-d11e2ad11e2a161616d11e2a161616e8c64affffff-00-16-YOU
// Spaces in the name are written as '_'. Decoding is strict: anything that is
// not exactly this shape returns null and the caller shows the default car.

import { FINISHES, PATTERNS, ZONE_LABELS, type LiveryColors, type LiveryDesign } from './livery.ts'

const VERSION = '1'
const NAME_MAX = 8

export function encodeDesign(design: LiveryDesign): string {
  const colours = ZONE_LABELS.map(({ key }) => design.colors[key].replace('#', '').toLowerCase()).join('')
  const finish = FINISHES.findIndex((f) => f.key === design.finish)
  const pattern = PATTERNS.findIndex((p) => p.key === design.pattern)
  const name = design.name.replace(/ /g, '_')
  // Inputs allow 2 digits; older saved designs may hold 3, so trim defensively.
  const number = design.number.replace(/\D/g, '').slice(0, 2)
  return [VERSION, colours, `${finish}${pattern}`, number, name].join('-')
}

export function decodeDesign(code: string): LiveryDesign | null {
  const parts = code.split('-')
  if (parts.length !== 5) return null
  const [version, colours, style, number, rawName] = parts
  if (version !== VERSION) return null
  if (!/^[0-9a-fA-F]{42}$/.test(colours)) return null
  if (!/^[0-9]{2}$/.test(style)) return null
  if (!/^[0-9]{0,2}$/.test(number)) return null
  if (!/^[A-Z0-9_]*$/.test(rawName) || rawName.length > NAME_MAX) return null

  const finish = FINISHES[Number(style[0])]
  const pattern = PATTERNS[Number(style[1])]
  if (!finish || !pattern) return null

  const colors = {} as LiveryColors
  ZONE_LABELS.forEach(({ key }, i) => {
    colors[key] = `#${colours.slice(i * 6, i * 6 + 6).toLowerCase()}`
  })
  return { colors, finish: finish.key, pattern: pattern.key, number, name: rawName.replace(/_/g, ' ') }
}

export function liveryPath(design: LiveryDesign): string {
  return `/games/livery-designer/d/${encodeDesign(design)}`
}

// '"NAME" #NUM', or whichever part exists; '' when the car has neither.
export function liveryLabel(design: LiveryDesign): string {
  const name = design.name ? `"${design.name}"` : ''
  const num = design.number ? `#${design.number}` : ''
  return [name, num].filter(Boolean).join(' ')
}

export function liveryShareText(design: LiveryDesign, url: string): string {
  const label = liveryLabel(design)
  const who = label ? ` — ${label}` : ''
  return `I just designed my own F1 car${who} in the 3D Livery Designer. Build yours: ${url}`
}
