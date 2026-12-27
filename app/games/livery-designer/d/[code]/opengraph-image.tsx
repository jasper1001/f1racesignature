import { ImageResponse } from 'next/og'
import { CarProfileSvg } from '@/components/games/livery/CarProfileSvg'
import { DEFAULT_DESIGN } from '@/lib/games/livery'
import { decodeDesign } from '@/lib/games/liveryCode'

// Link preview for a shared design: the car in its own colours, so a shared
// link shows the actual livery in chats and feeds.
export const alt = 'A custom F1 car livery made in the 3D Livery Designer on F1RaceSignature'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const ACCENT = '#e0115f'

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const shared = decodeDesign(code)
  const design = shared ?? DEFAULT_DESIGN
  const title = !shared ? 'Design your own F1 livery' : shared.name || 'Custom F1 livery'
  const showNumber = Boolean(shared && shared.number)

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f4f1ea',
        }}
      >
        <div style={{ display: 'flex', fontSize: 22, letterSpacing: 6, color: ACCENT, fontWeight: 700, marginBottom: 6 }}>
          3D LIVERY DESIGNER
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: 22, color: '#1a1712', marginBottom: 18 }}>
          <div style={{ display: 'flex', fontSize: 76, fontWeight: 800, letterSpacing: -2 }}>{title}</div>
          {showNumber && (
            <div style={{ display: 'flex', fontSize: 64, fontWeight: 800, color: ACCENT }}>#{design.number}</div>
          )}
        </div>

        <CarProfileSvg colors={design.colors} number={design.number} width={1000} />

        <div style={{ display: 'flex', marginTop: 22, fontSize: 24, color: '#1a1712' }}>
          Build yours at f1racesignature.site
        </div>
      </div>
    ),
    size,
  )
}
