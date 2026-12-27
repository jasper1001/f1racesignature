import type { LiveryColors } from '@/lib/games/livery'

// Side profile of a modern F1 car, nose to the right, painted from a design's
// zone colours. Plain markup with no hooks so it renders both in the page and
// inside next/og (Satori). The race number is a positioned div, not SVG text,
// because Satori does not draw SVG <text>.

const VIEW_W = 1000
const VIEW_H = 320
// Faint edge so white or cream liveries still read against a light background.
const OUTLINE = 'rgba(0,0,0,0.22)'
// Number roundel on the sidepod, in viewBox units.
const ROUNDEL = { x: 452, y: 206, r: 30 }

function readableOn(hex: string): string {
  const n = parseInt(hex.replace('#', ''), 16)
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#111111' : '#ffffff'
}

export function CarProfileSvg({ colors, number, width }: { colors: LiveryColors; number: string; width: number }) {
  const height = Math.round((width * VIEW_H) / VIEW_W)
  const k = width / VIEW_W
  const r = ROUNDEL.r * k

  return (
    <div style={{ display: 'flex', position: 'relative', width, height }}>
      <svg width={width} height={height} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} xmlns="http://www.w3.org/2000/svg">
        {/* Ground shadow */}
        <ellipse cx="510" cy="296" rx="470" ry="10" fill="rgba(0,0,0,0.14)" />

        {/* Rear wing: pillar, endplate, main plane, beam wing */}
        <rect x="112" y="88" width="10" height="104" fill="#232323" />
        <rect x="38" y="66" width="22" height="156" rx="4" fill={colors.wings} />
        <rect x="38" y="66" width="114" height="24" rx="5" fill={colors.wings} />
        <rect x="58" y="180" width="84" height="12" rx="4" fill={colors.wings} />

        {/* Chassis: gearbox, engine cover up to the airbox, cockpit, nose base */}
        <path
          d="M110 250 L110 200 L150 172 C250 128 380 98 466 92 L512 94 C530 110 548 140 560 150 L648 156 C720 176 800 200 880 216 L880 250 Z"
          fill={colors.body}
          stroke={OUTLINE}
          strokeWidth="2"
        />
        {/* Engine-cover accent stripe */}
        <path d="M176 176 Q330 124 470 104" fill="none" stroke={colors.accent} strokeWidth="9" strokeLinecap="round" />

        {/* Nose cone */}
        <path d="M700 172 C770 190 840 206 880 216 L952 229 L946 243 L880 250 L700 250 Z" fill={colors.nose} stroke={OUTLINE} strokeWidth="2" />

        {/* Sidepod */}
        <path d="M300 250 L300 186 C332 160 420 150 520 160 L604 172 C612 202 604 234 584 250 Z" fill={colors.sidepods} stroke={OUTLINE} strokeWidth="2" />

        {/* Floor edge */}
        <rect x="120" y="246" width="770" height="8" rx="3" fill="#1d1d1d" />

        {/* Driver helmet + halo */}
        <circle cx="602" cy="136" r="19" fill="#1a1712" />
        <path d="M546 152 C562 104 640 108 662 156" fill="none" stroke={colors.halo} strokeWidth="12" strokeLinecap="round" />

        {/* Front wing: flap, main plane, endplate */}
        <rect x="868" y="248" width="112" height="10" rx="4" fill={colors.wings} />
        <rect x="848" y="262" width="142" height="14" rx="5" fill={colors.wings} />
        <rect x="974" y="230" width="15" height="48" rx="4" fill={colors.wings} />

        {/* Wheels: tyre, rim, hub */}
        {[215, 790].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="230" r="62" fill="#161616" />
            <circle cx={cx} cy="230" r="36" fill={colors.rims} />
            <circle cx={cx} cy="230" r="10" fill="#2b2b2b" />
          </g>
        ))}

        {/* Roundel backing (the number sits on top as a div) */}
        <circle cx={ROUNDEL.x} cy={ROUNDEL.y} r={ROUNDEL.r} fill={colors.accent} stroke="#ffffff" strokeWidth="4" />
      </svg>

      {number && (
        <div
          style={{
            position: 'absolute',
            left: ROUNDEL.x * k - r,
            top: ROUNDEL.y * k - r,
            width: r * 2,
            height: r * 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: r * (number.length > 1 ? 0.95 : 1.15),
            fontWeight: 800,
            color: readableOn(colors.accent),
            lineHeight: 1,
          }}
        >
          {number}
        </div>
      )}
    </div>
  )
}
