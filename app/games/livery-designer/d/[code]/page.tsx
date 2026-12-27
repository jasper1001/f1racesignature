import type { Metadata } from 'next'
import { LiveryDesignerPageBody } from '@/components/games/livery/LiveryDesignerPageBody'
import { decodeDesign, liveryLabel } from '@/lib/games/liveryCode'

// A shared design: the full designer, pre-loaded with someone's car. These
// URLs are endless variations of one page, so they stay out of the index and
// point search engines at the main designer page.
type Props = { params: Promise<{ code: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params
  const design = decodeDesign(code)
  const label = design ? liveryLabel(design) : ''
  const title = label ? `${label} — custom F1 livery` : 'Custom F1 livery'
  const description = 'A custom F1 car livery made in the 3D Livery Designer. Open it, change anything, and build your own.'
  return {
    title,
    description,
    robots: { index: false, follow: true },
    alternates: { canonical: '/games/livery-designer' },
    openGraph: { title, description, type: 'website', siteName: 'F1RaceSignature', locale: 'en_US' },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export default async function SharedLiveryPage({ params }: Props) {
  const { code } = await params
  // An invalid or truncated link falls back to the default car, with no note.
  const design = decodeDesign(code) ?? undefined
  return <LiveryDesignerPageBody initialDesign={design} />
}
