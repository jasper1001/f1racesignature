import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import { Inter, Playfair_Display } from 'next/font/google'
import './globals.css'
import { Providers } from '@/components/Providers'
import { CookieBanner } from '@/components/layout/CookieBanner'
import { DonatePrompt } from '@/components/layout/DonatePrompt'
import { ExploreRail } from '@/components/layout/ExploreRail'
import { FloatingAffiliateAd } from '@/components/landing/FloatingAffiliateAd'
import { SiteSearch } from '@/components/layout/SiteSearch'
import { SITE_URL, CONTACT_EMAIL } from '@/lib/site'

const GA_MEASUREMENT_ID = 'G-HVKDBEVYBD'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
  style: ['normal', 'italic'],
})

const DESCRIPTION =
  'Transform legendary F1 lap data into collectible poster art. Racing lines, speed traces, and sector data from iconic Formula 1 drives — Senna, Hamilton, Schumacher, Verstappen — rendered as cinematic prints you\'d hang in a museum.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'F1RaceSignature — Where Speed Becomes Art',
    template: '%s | F1RaceSignature',
  },
  description: DESCRIPTION,
  applicationName: 'F1RaceSignature',
  authors: [{ name: 'F1RaceSignature', url: SITE_URL }],
  creator: 'F1RaceSignature',
  publisher: 'F1RaceSignature',
  category: 'Art & Design',
  keywords: [
    'F1 art',
    'Formula 1 poster',
    'F1 telemetry art',
    'racing line art',
    'F1 wall art',
    'race data visualization',
    'Formula 1 print',
    'Senna Monaco poster',
    'Hamilton Silverstone art',
    'Verstappen Abu Dhabi poster',
    'Schumacher lap art',
    'motorsport poster',
    'circuit map art',
    'F1 collectible prints',
    'F1 speed heatmap',
    'F1 sector split',
    'Formula 1 fan art',
    'F1 gift idea',
    'Grand Prix poster',
    'F1 data art',
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: 'F1RaceSignature',
    title: 'F1RaceSignature — Where Speed Becomes Art',
    description: DESCRIPTION,
    locale: 'en_US',
    images: [
      {
        url: `${SITE_URL}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: 'F1RaceSignature — Formula 1 telemetry as collectible poster art',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'F1RaceSignature — Where Speed Becomes Art',
    description: 'F1 telemetry as a museum exhibit. Legendary drives — Senna, Hamilton, Verstappen — rendered as collectible art.',
    images: [`${SITE_URL}/opengraph-image`],
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-48.png', sizes: '48x48', type: 'image/png' },
    ],
    shortcut: '/favicon.svg',
    apple: { url: '/apple-touch-icon.png', sizes: '180x180' },
  },
  verification: {
    google: [
      '3f3qJMCfNOHhuenfPZcNEthUo7efQmOrIPp4Y-5SmNQ',
      '3YLBw-7OT0A8qI0f_LeVIcRWTIbvz13_tIUV2BCZuaQ',
    ],
  },
  // Pinterest website claim (Settings → Claimed external accounts).
  other: {
    'p:domain_verify': '23b2b125730b334f1a4412862a087fe6',
  },
}

export const viewport: Viewport = {
  themeColor: '#030303',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <head>
        {/* Impact.com site ownership verification — Impact expects the
            non-standard `value` attribute, so render the tag verbatim. */}
        <meta name="impact-site-verification" {...{ value: '26fecbb9-6dc4-4227-aeb8-edfb7895746f' }} />

        {/* Structured data — WebSite + Organization */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'WebSite',
                  '@id': `${SITE_URL}/#website`,
                  url: SITE_URL,
                  name: 'F1RaceSignature',
                  description: DESCRIPTION,
                  publisher: { '@id': `${SITE_URL}/#org` },
                },
                {
                  '@type': 'Organization',
                  '@id': `${SITE_URL}/#org`,
                  name: 'F1RaceSignature',
                  url: SITE_URL,
                  slogan: 'Where speed becomes art',
                  email: CONTACT_EMAIL,
                  logo: {
                    '@type': 'ImageObject',
                    url: `${SITE_URL}/opengraph-image`,
                    width: 1200,
                    height: 630,
                  },
                  contactPoint: {
                    '@type': 'ContactPoint',
                    email: CONTACT_EMAIL,
                    contactType: 'customer support',
                  },
                },
              ],
            }),
          }}
        />

        {/* Google Consent Mode v2 — deny by default until user accepts */}
        <Script id="google-consent-init" strategy="beforeInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('consent', 'default', {
              analytics_storage: 'denied',
              ad_storage: 'denied',
              ad_user_data: 'denied',
              ad_personalization: 'denied',
              wait_for_update: 500,
            });
          `}
        </Script>

        {/* Google AdSense */}
        <Script
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6124787857767080"
          strategy="beforeInteractive"
          crossOrigin="anonymous"
        />

        {/* Google tag (gtag.js) */}
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA_MEASUREMENT_ID}');
          `}
        </Script>
      </head>
      <body>
        <Providers>{children}</Providers>
        <SiteSearch />
        <ExploreRail />
        <FloatingAffiliateAd />
        <CookieBanner />
        <DonatePrompt />
      </body>
    </html>
  )
}
