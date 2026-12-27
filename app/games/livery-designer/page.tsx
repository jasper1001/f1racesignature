import type { Metadata } from 'next'
import { LiveryDesignerPageBody } from '@/components/games/livery/LiveryDesignerPageBody'
import { LIVERY_FAQ, faqJsonLd } from '@/lib/games/liveryFaq'

export const metadata: Metadata = {
  title: 'F1 Livery Designer — Customize Your Own 3D F1 Car | F1RaceSignature',
  description:
    'Free 3D F1 livery maker: paint the bodywork, wings, sidepods and wheels, pick a finish and pattern, add your number and name, then share a link to your exact car or download a poster.',
  keywords: ['F1 livery designer', 'F1 livery maker', 'F1 livery creator', 'design your own F1 car', '3D F1 car customizer', 'F1 car paint game', 'Formula 1 livery editor', 'F1 mini game'],
  alternates: { canonical: '/games/livery-designer' },
  openGraph: {
    title: 'F1 Livery Designer — Customize Your Own 3D F1 Car',
    description: 'Paint and style your own F1 car in 3D — bodywork, wings, wheels, finish, number and name. Spin it and share it.',
    url: '/games/livery-designer',
    type: 'website',
    siteName: 'F1RaceSignature',
    locale: 'en_US',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'F1 Livery Designer — 3D Car Customizer on F1RaceSignature' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'F1 Livery Designer — Customize Your Own 3D F1 Car',
    description: 'Paint and style your own F1 car in 3D, then spin it and share your design.',
    images: ['/opengraph-image'],
  },
}

export default function LiveryDesignerPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'F1 Livery Designer — Customize Your Own 3D F1 Car',
        description: 'Design your own Formula 1 car livery in 3D: paint the bodywork, wings and wheels, pick a finish, add a number and name, then share it.',
        url: 'https://f1racesignature.site/games/livery-designer',
        isPartOf: { '@id': 'https://f1racesignature.site/#website' },
        breadcrumb: {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://f1racesignature.site' },
            { '@type': 'ListItem', position: 2, name: 'Mini Games', item: 'https://f1racesignature.site/games' },
            { '@type': 'ListItem', position: 3, name: 'Livery Designer' },
          ],
        },
      }) }} />
      {/* FAQ rich result: main page only (the /d/ share pages are noindex). */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(LIVERY_FAQ)) }} />
      <LiveryDesignerPageBody />
    </>
  )
}
