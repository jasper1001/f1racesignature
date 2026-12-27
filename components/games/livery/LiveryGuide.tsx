import { LIVERY_FAQ } from '@/lib/games/liveryFaq'

// Crawlable how-to + FAQ under the Livery Designer. Plain server markup; the
// FAQ uses the same array as the page's FAQPage JSON-LD.

const STEPS: { title: string; body: string }[] = [
  {
    title: 'Pick a starting point',
    body: 'Start from a team-inspired preset or the default car. Presets are colour schemes inspired by the 2026 grid, a quick base to make your own.',
  },
  {
    title: 'Paint the zones',
    body: 'Tap any paint zone, from the body and nose to the wings, sidepods, halo, wheel rims and number trim, and choose a colour. The 3D car updates as you drag.',
  },
  {
    title: 'Choose a finish and pattern',
    body: 'Switch between gloss, matte and metallic paint, then add a pattern such as stripes, a fade, carbon weave, chevrons, flames or camo.',
  },
  {
    title: 'Add your number and name',
    body: 'Give the car a race number of up to two digits and a name or initials of up to eight characters. They appear on the nose, sidepods and engine cover.',
  },
  {
    title: 'Check it from every angle, then share',
    body: 'Use the 3/4, side, front and top views or drag to orbit. When you are happy, save it to your garage, download an image or a poster, or copy a link that opens your exact car.',
  },
]

const CUSTOMISE = [
  'Seven paint zones: body, nose, wings, sidepods, halo, wheel rims and number trim',
  'Three finishes: gloss, matte and metallic',
  'Ten patterns, from solid and stripes to chequered, hexagons and lightning',
  'Your own race number and name or initials',
  '14 team-inspired colour presets, plus a Surprise button for random liveries',
  'Undo and redo (Ctrl+Z / Ctrl+Shift+Z) for every change',
]

const TIPS = [
  'Limit yourself to two main colours and one accent. The best F1 liveries read clearly at 300 km/h.',
  'Put your strongest contrast on the sidepods and engine cover. That is where the eye lands in side-on shots.',
  'Dark wings and a bright body make the car look lower and longer. Try it in the side view.',
  'Matte paint suits deep colours; metallic brings out silvers, golds and blues.',
  'Use the accent colour for the number trim so your number stands out from any angle.',
]

export function LiveryGuide({ accent }: { accent: string }) {
  const eyebrow = 'text-xs font-mono uppercase tracking-widest mb-2'
  const h2 = 'text-2xl text-[#1a1712] mb-4 font-display'
  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 pb-14 space-y-12 text-[#1a1712]">
      <div>
        <p className={eyebrow} style={{ color: accent }}>Guide</p>
        <h2 className={h2}>How to design your F1 livery</h2>
        <p className="text-sm leading-relaxed mb-5">
          This free F1 livery creator lets you design your own F1 car on a full 3D model, right in the browser.
          Here is how to go from a blank car to a livery worth sharing.
        </p>
        <ol className="space-y-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4">
              <span className="shrink-0 w-7 h-7 rounded-full grid place-items-center text-xs font-mono text-white" style={{ background: accent }}>
                {i + 1}
              </span>
              <div>
                <h3 className="text-sm font-semibold mb-1">{s.title}</h3>
                <p className="text-sm leading-relaxed">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div>
        <h2 className={h2}>What you can customise</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed">
          {CUSTOMISE.map((c) => <li key={c}>{c}</li>)}
        </ul>
      </div>

      <div>
        <h2 className={h2}>Tips for a livery that pops</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed">
          {TIPS.map((t) => <li key={t}>{t}</li>)}
        </ul>
      </div>

      <div>
        <p className={eyebrow} style={{ color: accent }}>FAQ</p>
        <h2 className={h2}>Livery maker questions</h2>
        <div className="divide-y divide-[#dcd5c6] border-y border-[#dcd5c6]">
          {LIVERY_FAQ.map((f) => (
            <details key={f.q} className="group py-3">
              <summary className="cursor-pointer list-none flex items-center justify-between gap-4 text-sm font-semibold">
                {f.q}
                <span className="shrink-0 transition-transform group-open:rotate-45 text-lg leading-none" style={{ color: accent }} aria-hidden="true">+</span>
              </summary>
              <p className="mt-2 text-sm leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
