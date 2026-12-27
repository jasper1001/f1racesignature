// Livery Designer FAQ: shown on the page and emitted as FAQPage JSON-LD on the
// main designer page. Answers describe this tool only, factually.

export const LIVERY_FAQ: { q: string; a: string }[] = [
  {
    q: 'Is the F1 Livery Designer free?',
    a: 'Yes. The livery maker is completely free, with no account, download or sign-up. Open the page and start painting the car straight away.',
  },
  {
    q: 'Does it work on my phone?',
    a: 'Yes. The 3D car runs in any modern mobile browser: drag with one finger to orbit, pinch to zoom, and use the same colour, finish and pattern controls as on desktop.',
  },
  {
    q: 'How do I save my livery?',
    a: 'Press Save to keep the design in Your garage, which is stored in this browser on this device. Tap a saved car to load it again. To keep a design anywhere else, copy its link or download the image or poster.',
  },
  {
    q: 'How do I share my design?',
    a: 'Use Copy link, or the X and Facebook buttons. Every share carries a link that opens your exact car in the designer, colours, finish, pattern, number and name included, and the link preview shows your livery.',
  },
  {
    q: "Can I recreate my favourite team's colours?",
    a: 'Yes. Start from one of the team-inspired presets, which cover colour schemes from across the 2026 grid, or set each paint zone yourself. Presets are colour schemes only, with no team logos or sponsor marks.',
  },
  {
    q: 'Which car is the 3D model?',
    a: 'A 2022-regulation Formula 1 car: "Formula 1 2022 Car" by luis.adrian.villagrana on Sketchfab, used under the CC BY 4.0 licence, with its paint zones adapted for this designer.',
  },
]

export function faqJsonLd(items: { q: string; a: string }[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }
}
