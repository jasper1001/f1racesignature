import { FINISHES, PATTERNS, type LiveryDesign } from '@/lib/games/livery'
import { isLightColor } from '@/lib/games/liveryColor'

// A 1080×1350 (4:5, Instagram portrait) poster of the current livery: the 3D
// view on top, the name, number and spec below. Drawn on a canvas client-side.

const W = 1080
const H = 1350
const PAD = 60
const PHOTO_H = 900
const INK = '#1a1712'

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

// Colour of the shot's top and bottom edge rows (the studio backdrop).
function edgeColors(img: HTMLImageElement): [string, string] {
  const c = document.createElement('canvas')
  c.width = 1
  c.height = img.height
  const ctx = c.getContext('2d')!
  ctx.drawImage(img, img.width / 2, 0, 1, img.height, 0, 0, 1, img.height)
  const px = (y: number) => {
    const [r, g, b] = ctx.getImageData(0, y, 1, 1).data
    return `rgb(${r}, ${g}, ${b})`
  }
  return [px(1), px(img.height - 2)]
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export async function makeLiveryPoster(capture: string, design: LiveryDesign): Promise<string> {
  const img = await loadImage(capture)
  if (document.fonts?.ready) await document.fonts.ready
  const display = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'Georgia, serif'

  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#f4f1ea'
  ctx.fillRect(0, 0, W, H)

  // 3D view in a rounded frame. The stage is wider than the frame, so the
  // whole shot is fitted (never cropping the car) and the space above and
  // below is filled with the backdrop's own top and bottom colours.
  const fw = W - PAD * 2
  const scale = Math.min(fw / img.width, PHOTO_H / img.height)
  const dw = img.width * scale
  const dh = img.height * scale
  const dx = PAD + (fw - dw) / 2
  const dy = PAD + (PHOTO_H - dh) / 2
  const [topColor, bottomColor] = edgeColors(img)
  ctx.save()
  roundRect(ctx, PAD, PAD, fw, PHOTO_H, 28)
  ctx.clip()
  ctx.fillStyle = topColor
  ctx.fillRect(PAD, PAD, fw, PHOTO_H / 2)
  ctx.fillStyle = bottomColor
  ctx.fillRect(PAD, PAD + PHOTO_H / 2, fw, PHOTO_H / 2)
  ctx.drawImage(img, dx, dy, dw, dh)
  ctx.restore()

  // Name (large, display face) and number.
  const nameY = PAD + PHOTO_H + 150
  const name = design.name || 'My livery'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = INK
  let size = 132
  ctx.font = `italic ${size}px ${display}`
  const numText = design.number ? `#${design.number}` : ''
  ctx.font = `bold 96px ${display}`
  const numW = numText ? ctx.measureText(numText).width + 48 : 0
  ctx.font = `italic ${size}px ${display}`
  while (size > 60 && ctx.measureText(name).width > fw - numW - 24) {
    size -= 6
    ctx.font = `italic ${size}px ${display}`
  }
  ctx.fillText(name, PAD, nameY)

  if (numText) {
    const accent = design.colors.accent
    ctx.font = `bold 96px ${display}`
    const tw = ctx.measureText(numText).width
    // A light accent would vanish on the cream page: give it a dark plate.
    const plate = isLightColor(accent)
    const x = W - PAD - tw - (plate ? 24 : 0)
    if (plate) {
      ctx.fillStyle = INK
      roundRect(ctx, x - 24, nameY - 92, tw + 48, 120, 18)
      ctx.fill()
    }
    ctx.fillStyle = accent
    ctx.fillText(numText, x, nameY)
  }

  // Spec line + credit.
  const finish = FINISHES.find((f) => f.key === design.finish)?.label ?? design.finish
  const pattern = PATTERNS.find((p) => p.key === design.pattern)?.label ?? design.pattern
  ctx.fillStyle = INK
  ctx.font = '600 34px system-ui, sans-serif'
  ctx.fillText(`${finish} · ${pattern}`.toUpperCase(), PAD, nameY + 70)

  ctx.font = '28px system-ui, sans-serif'
  ctx.fillText('Designed at f1racesignature.site', PAD, H - PAD)

  return c.toDataURL('image/png')
}
