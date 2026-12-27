// Is black text more readable than white on this colour? WCAG relative
// luminance: above ~0.179, contrast with black beats contrast with white.
// Used for number roundels on the preview image and the poster.
export function isLightColor(hex: string): boolean {
  const n = parseInt(hex.replace('#', ''), 16)
  const lin = (c: number) => {
    const v = c / 255
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  }
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255)
  return L > 0.179
}
