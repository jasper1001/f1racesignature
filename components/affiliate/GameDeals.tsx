import { DealCard } from './DealCard'

// Deal cards on a game page. Two cards per page, wherever they fit best:
// - big screens: one card in each empty side margin, beside the game;
// - smaller screens: one card above the game and one below it.
//
// The side cards are part of the page (absolute inside an in-flow anchor, they
// scroll with the page) and only appear when the margin is wide enough that
// they never touch the game. They are not floating or sticky: Amazon bans its
// links in pop-ups and layer ads.
//
// Each game's column has its own max width, so the cutoff is per width:
// game width + 2 × (64px edge gap, clear of the Explore tab + 240px card + 24px gap).
// Tailwind needs the full class names written out, hence the table.
const BREAKPOINTS = {
  '2xl': { show: 'min-[1330px]:block', hide: 'min-[1330px]:hidden' }, // 672px
  '3xl': { show: 'min-[1430px]:block', hide: 'min-[1430px]:hidden' }, // 768px
  '4xl': { show: 'min-[1560px]:block', hide: 'min-[1560px]:hidden' }, // 896px
  '5xl': { show: 'min-[1680px]:block', hide: 'min-[1680px]:hidden' }, // 1024px
  '6xl': { show: 'min-[1810px]:block', hide: 'min-[1810px]:hidden' }, // 1152px
} as const

export type GameWidth = keyof typeof BREAKPOINTS

/** Goes where the game starts: the top card on smaller screens, the side cards on big ones. */
export function GameDealsTop({ seed, width }: { seed: string; width: GameWidth }) {
  const bp = BREAKPOINTS[width]
  return (
    <>
      <div className={`px-4 py-6 ${bp.hide}`}>
        <DealCard placement="game_top" seed={seed} tone="light" />
      </div>
      <div className="relative h-0">
        <div className={`absolute left-16 top-8 hidden w-60 ${bp.show}`}>
          <DealCard placement="game_side_left" seed={seed} layout="stacked" tone="light" />
        </div>
        <div className={`absolute right-16 top-8 hidden w-60 ${bp.show}`}>
          <DealCard placement="game_side_right" seed={seed} slot={1} layout="stacked" tone="light" />
        </div>
      </div>
    </>
  )
}

/** Goes after the game: the bottom card, only on screens without side cards. */
export function GameDealsBottom({ seed, width }: { seed: string; width: GameWidth }) {
  return (
    <div className={`px-4 py-6 ${BREAKPOINTS[width].hide}`}>
      <DealCard placement="game_bottom" seed={seed} slot={1} tone="light" />
    </div>
  )
}
