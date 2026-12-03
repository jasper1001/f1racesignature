'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { BrandMark } from '@/components/icons/BrandMark'
import { OPEN_SITE_SEARCH } from '@/components/layout/SiteSearch'
import { SEASON } from '@/lib/site'

function openSearch() {
  window.dispatchEvent(new Event(OPEN_SITE_SEARCH))
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.7" />
      <path d="M21 21l-4.3-4.3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

const NAV_LINKS: { href: string; label: string; badge?: string }[] = [
  { href: '/studio', label: 'Studio', badge: 'Beta' },
  { href: '/games', label: 'Mini Games' },
  { href: '/drivers', label: 'Drivers' },
  { href: '/blog', label: 'Blog' },
  { href: '/garage', label: 'My Garage' },
  { href: '/results', label: `${SEASON} Season` },
  { href: '/predictions', label: 'Predictions' },
  { href: '/schedule', label: 'Schedule' },
  { href: '/calendar', label: 'Calendar' },
  { href: '/shop', label: 'Shop' },
]

export function Header() {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 bg-[#030303]/90 backdrop-blur-md border-b border-[#111111]">
        <div className="px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group" onClick={() => setMenuOpen(false)}>
            <BrandMark className="w-7 h-7 group-hover:-translate-y-0.5 transition-transform duration-300" />
            <span className="text-white font-semibold tracking-tight" style={{ fontFamily: 'var(--font-playfair), Georgia, serif' }}>
              F1Race<span className="text-[#d4a017]">Signature</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative px-4 py-1.5 text-sm font-medium transition-colors rounded-lg ${
                    active ? 'text-white' : 'text-[#aaaaaa] hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 bg-white/5 border border-[#222222] rounded-lg"
                      transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                    />
                  )}
                  <span className="relative flex items-center gap-1.5">
                    {link.label}
                    {link.badge && (
                      <span className="px-1.5 py-px text-[9px] font-semibold uppercase tracking-wider text-gold border border-gold/40 rounded-full leading-normal">
                        {link.badge}
                      </span>
                    )}
                  </span>
                </Link>
              )
            })}
            <button
              onClick={openSearch}
              aria-label="Search the site"
              title="Search (⌘K)"
              className="ml-1 flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-[#aaaaaa] hover:text-white rounded-lg border border-[#222222] hover:border-[#333333] transition-colors"
            >
              <SearchIcon />
              <kbd className="font-mono text-[10px] text-white/60">⌘K</kbd>
            </button>
            {pathname !== '/studio' && !pathname.startsWith('/games') && (
              <Link href="/studio" className="ml-2 px-4 py-1.5 text-sm font-medium bg-[#d4a017] text-black rounded-lg hover:bg-[#e8b84b] transition-colors">
                Create Poster
              </Link>
            )}
          </nav>

          {/* Mobile: search + Create Poster + hamburger */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={openSearch}
              aria-label="Search the site"
              className="w-9 h-9 flex items-center justify-center text-[#aaaaaa] hover:text-white transition-colors"
            >
              <SearchIcon className="w-[18px] h-[18px]" />
            </button>
            {pathname !== '/studio' && !pathname.startsWith('/games') && (
              <Link href="/studio" className="px-3 py-1.5 text-xs font-medium bg-[#d4a017] text-black rounded-lg hover:bg-[#e8b84b] transition-colors">
                Create
              </Link>
            )}
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="w-9 h-9 flex flex-col items-center justify-center gap-1.5 text-[#aaaaaa] hover:text-white transition-colors"
              aria-label="Menu"
              aria-expanded={menuOpen}
            >
              <span className={`block w-5 h-0.5 bg-current transition-all duration-200 ${menuOpen ? 'rotate-45 translate-y-2' : ''}`} />
              <span className={`block w-5 h-0.5 bg-current transition-all duration-200 ${menuOpen ? 'opacity-0' : ''}`} />
              <span className={`block w-5 h-0.5 bg-current transition-all duration-200 ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile dropdown */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="fixed top-14 left-0 right-0 z-39 bg-[#030303]/95 backdrop-blur-md border-b border-[#111111] md:hidden"
          >
            <nav className="flex flex-col p-4 gap-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className={`px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                    pathname === link.href
                      ? 'bg-white/8 text-white border border-[#222222]'
                      : 'text-[#aaaaaa] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {link.label}
                    {link.badge && (
                      <span className="px-1.5 py-px text-[9px] font-semibold uppercase tracking-wider text-gold border border-gold/40 rounded-full leading-normal">
                        {link.badge}
                      </span>
                    )}
                  </span>
                </Link>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
