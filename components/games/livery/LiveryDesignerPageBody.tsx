import Link from 'next/link'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { DealCard } from '@/components/affiliate/DealCard'
import { LiveryDesignerGame } from '@/components/games/LiveryDesignerGame'
import { GameAbout } from '@/components/games/GameAbout'
import type { LiveryDesign } from '@/lib/games/livery'

const ACCENT = '#e0115f'

// The Livery Designer page, shared by /games/livery-designer and the
// shared-design links at /games/livery-designer/d/[code].
export function LiveryDesignerPageBody({ initialDesign }: { initialDesign?: LiveryDesign }) {
  return (
    <>
      <Header />
      <main className="pt-14 min-h-screen" style={{ background: '#f4f1ea' }}>

        {/* Hero */}
        <div className="relative border-b border-[#dcd5c6] py-10 px-6 text-center overflow-hidden">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(circle, rgba(0,0,0,0.045) 1px, transparent 1px)',
              backgroundSize: '28px 28px',
            }}
          />
          <div
            className="absolute inset-0 pointer-events-none anim-streaks opacity-60"
            style={{ backgroundImage: `repeating-linear-gradient(115deg, transparent 0 46px, ${ACCENT}0d 46px 48px, transparent 48px 94px)` }}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: `radial-gradient(ellipse 60% 40% at 50% 0%, ${ACCENT}14 0%, transparent 70%)` }}
          />

          <Link
            href="/games"
            className="relative inline-flex items-center gap-1.5 text-[#1a1712] text-xs font-mono uppercase tracking-widest hover:text-[#e0115f] transition-colors mb-6"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M8 2L4 6l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Mini Games
          </Link>

          <p className="relative text-xs font-mono uppercase tracking-widest mb-4" style={{ color: ACCENT }}>
            Car Design
          </p>
          <h1
            className="relative text-4xl md:text-5xl text-[#1a1712] mb-4 font-display"
          >
            Livery Designer
          </h1>
          <p className="relative text-[#1a1712] text-sm max-w-md mx-auto leading-relaxed">
            Paint and style your own F1 car in 3D — bodywork, wings, wheels and finish.
            Add your number and name, spin it around, then save and share it.
          </p>
        </div>

        <div className="px-4 py-6"><DealCard placement="game_top" seed="livery-designer" tone="light" /></div>

        {/* Studio: near full-width so the 3D stage gets the room */}
        <div className="max-w-[1600px] mx-auto px-3 md:px-6 py-6">
          <LiveryDesignerGame initialDesign={initialDesign} />
        </div>

        <GameAbout
          title="Design your own F1 livery in 3D"
          accent={ACCENT}
          paragraphs={[
            "A full 3D F1 car model, ready to paint — bodywork, wings, wheels, and finish, all customizable in real time. Spin it around, try color combinations you'd never see on an actual grid, add your own number and name, and see it rendered as a proper 3D livery rather than a flat template.",
            "Whether you're recreating a favorite team's colors, designing a fantasy livery, or just experimenting with what works visually on an F1 car's surfaces, the result is yours to save and share once you're happy with it.",
          ]}
        /><div className="px-4 py-6"><DealCard placement="game_bottom" seed="livery-designer" slot={1} tone="light" /></div>
      </main>
      <Footer />
    </>
  )
}
