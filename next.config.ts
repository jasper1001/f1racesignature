import type { NextConfig } from 'next'
import path from 'path'

// Google AdSense (script tag in app/layout.tsx). Only the hosts AdSense needs:
// its loader and ad code, the ad-serving and click hosts, and the ad-quality
// (anti-fraud) frames on ep1/ep2.adtrafficquality.google, plus the www.google.com
// helper frame AdSense injects on every page.
const ADSENSE_SCRIPTS = 'https://pagead2.googlesyndication.com https://tpc.googlesyndication.com https://googleads.g.doubleclick.net https://adservice.google.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google'
const ADSENSE_FRAMES = 'https://www.google.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google'
const ADSENSE_IMAGES = 'https://pagead2.googlesyndication.com https://tpc.googlesyndication.com https://googleads.g.doubleclick.net https://ep1.adtrafficquality.google'
const ADSENSE_CONNECT = 'https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://adservice.google.com https://ep1.adtrafficquality.google'

// next/font/google serves fonts locally at build time — no external font CDN needed in CSP
const ContentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://www.googletagmanager.com ${ADSENSE_SCRIPTS}`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  // Amazon product images (affiliate shelf) are served from the Amazon media CDN
  `img-src 'self' data: blob: https://m.media-amazon.com ${ADSENSE_IMAGES}`,
  // Supabase: REST + auth over https, realtime over wss (leaderboards)
  `connect-src 'self' https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.googletagmanager.com https://api.jolpi.ca https://*.supabase.co wss://*.supabase.co ${ADSENSE_CONNECT}`,
  `frame-src ${ADSENSE_FRAMES}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

const securityHeaders = [
  // Prevents the site being embedded in iframes (clickjacking)
  { key: 'X-Frame-Options', value: 'DENY' },
  // Stops browsers guessing MIME types from content
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Legacy XSS filter for older browsers
  { key: 'X-XSS-Protection', value: '1; mode=block' },
  // Only send origin (no path/query) in Referer header to third parties
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Lock down hardware APIs the site doesn't use
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
  // Force HTTPS for 2 years, include subdomains
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'Content-Security-Policy', value: ContentSecurityPolicy },
]

const nextConfig: NextConfig = {
  // Pages that read the F1 API pace and retry their requests (Jolpica rate-limits
  // bursts), so a cold build of /results can need more than the default 60 s.
  staticPageGenerationTimeout: 180,
  reactStrictMode: true,
  turbopack: {
    root: path.resolve(__dirname),
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ]
  },
}

export default nextConfig
