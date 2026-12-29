// Site-wide constants. Safe to import from both server and client code —
// keep this module free of any server-only APIs.

import { seasonForDate } from './season.ts'

export const SITE_URL = 'https://f1racesignature.site'

/** Single contact inbox shown on About/Privacy/Terms/Cookies and in schema.org data. */
export const CONTACT_EMAIL = 'wayfarerwondersblog@gmail.com'

/** Donation link used by the footer, Explore rail and donate prompt. */
export const KOFI_URL = 'https://ko-fi.com/jascodingvibes'

/**
 * The current F1 season, derived automatically from the date (see seasonForDate):
 * the calendar year, except in January and February, when the just-finished
 * season stays current so its final standings remain on show. The new season
 * takes over on 1 March, ahead of the opener. Everything (nav labels, metadata,
 * API queries) derives from this, so no yearly code change is needed.
 *
 * Off-season pages show the NEXT season's calendar via getDisplaySchedule(), which
 * falls back to lib/calendars/<year>.ts until the F1 API publishes it.
 *
 * Escape hatch: set NEXT_PUBLIC_F1_SEASON to pin a specific year.
 */
export const SEASON = process.env.NEXT_PUBLIC_F1_SEASON || seasonForDate(new Date())
