# Livery Designer upgrade — design

Date: 2026-12-27 · Status: awaiting owner approval

## Intent

The Livery Designer (`/games/livery-designer`) is the site's most searched page and
now the featured game on `/games`. The owner asked to "improve it, add more
features, improve existing" and left the choice of what to me.

What a visitor gets today: a 3D 2022-spec car (CC-BY Sketchfab model, credited),
8 presets, 7 paint zones with colour pickers, 3 finishes, 10 patterns, number
(2 digits) and name (8 chars), randomize, auto-rotate, fullscreen, PNG download,
a local "garage", and share buttons.

The biggest weaknesses found:

1. **Sharing doesn't share the car.** Share buttons send the plain page URL, so
   whoever opens it sees the default car. For a design game, the share is the
   growth loop, and it's broken.
2. **No tracking.** No events fire, so nobody knows what visitors do.
3. **Thin page for search.** ~100 words of copy under the game.

So this upgrade leads with sharing, then makes the tool nicer to use, then
gives search engines more to read.

## Goals

- A shared link opens the sender's exact car, and shows a preview of it in
  chats and social posts.
- A better-looking download that people want to post (and that carries the
  site name).
- Small tools that make designing nicer: undo/redo, camera angles, full 2026
  grid of team-inspired presets.
- Events in GA so the owner can see what's used.
- A fuller page (how-to, what you can customise, FAQ) for search.

## Non-goals

- A public gallery, voting or accounts (needs moderation; later, maybe).
- Real team logos or sponsor marks (trademarks). Presets stay colour schemes
  "inspired by" teams, with initials only, as today.
- A new 3D car model.

## Anti-goals (would make it a failure even if it works)

- Anything that covers the game: pop-ups, overlays, interstitials (also banned
  by Amazon for the page's deal cards).
- A slower first load: the 3D scene stays lazy-loaded; new code is small.
- Thousands of shared-design pages getting indexed as thin duplicates.
- Shared links that can inject arbitrary text into the page or preview image.

## Approaches considered (sharing, the main build decision)

| | How | Trade-off |
|---|---|---|
| **A. Design in the link** (picked) | The whole design is packed into a short code in the URL, e.g. `/games/livery-designer/d/<code>`. No storage. | Links are ~70 chars, longer than a short code. Nothing to store, moderate or pay for; works forever. |
| B. Save designs on the server | Store each shared design in Supabase (already used for leaderboards) under a short id. | Short links and a future gallery, but needs rate limits, moderation of names, and a database table. Overkill until a gallery is wanted. |
| C. Image-only sharing | Share just the downloaded picture. | No link back to the editable car; the friend can't open or remix it. |

**Picked: A** (my call, owner handed over the choice). B can be added later if
a gallery is wanted: the same code format can be stored then.

## Design

### 1. Share your actual car

- `lib/games/liveryCode.ts`: `encodeDesign(design) → string` and
  `decodeDesign(code) → LiveryDesign | null`. Compact, versioned format, e.g.
  `1-<7 colours as 42 hex chars>-<finish index><pattern index>-<number>-<name>`,
  URL-safe. Decoding is strict: hex colours only, finish/pattern indexes in
  range, number digits ≤ 2, name through `sanitizeMarking(…, 8)`. Anything
  invalid returns `null` and the page falls back to the default car.
- New route `app/games/livery-designer/d/[code]/page.tsx`: renders the same page
  as `/games/livery-designer`, with the game starting from the decoded design.
  Shared body: extract the current page body into one component used by both
  routes, so they can't drift.
  - Metadata: title like `"MAX" #33 — custom F1 livery | F1RaceSignature`,
    `robots: noindex, follow`, canonical → `/games/livery-designer`.
  - Invalid code: show the normal page (default car), still noindex.
- `LiveryDesignerGame` takes an optional `initialDesign` prop. When set, a slim
  note above the stage says "You're viewing a shared design. Change anything to
  make it yours" with a "Start fresh" button. The note is inline, never an overlay.
- Share buttons and a new **Copy link** button use the design link for the
  current design.
- `hasAmazonContent()` must cover `/games/livery-designer/d/*` (it already
  covers `/games/*`; add a test case).

### 2. Link previews of the design

- `app/games/livery-designer/d/[code]/opengraph-image.tsx` (next/og, 1200×630):
  a flat side-profile drawing of an F1 car (hand-made SVG paths) with each zone
  filled in the design's colours, the number roundel, the name, and
  "f1racesignature.site". The server can't render the 3D scene, so this is a
  2D illustration, labelled nothing more than the design's name and number.
- Fonts: bundled locally (the CSP blocks font CDNs). Invalid code → the
  site's default OG image.

### 3. Poster download

- Keep **Download image** (current PNG of the 3D view).
- Add **Download poster**: a 1080×1350 PNG composed on a 2D canvas: the current
  3D view (from the existing capture), the name large, the number, the finish
  and pattern in small type, and "Designed at f1racesignature.site". This is the
  one people post on Instagram/TikTok.

### 4. Camera angles

- Buttons on the stage: **3/4**, **Side**, **Front**, **Top**. Each moves the
  camera smoothly (≈0.6 s) to a fixed position around the existing orbit target
  and turns auto-rotate off. Reduced motion: jump, no animation. The existing
  resize-based camera distance logic keeps working.

### 5. Undo / redo

- History of designs (cap 50). Buttons plus Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z
  (not while typing in the number/name fields).
- A colour-picker drag counts as one step (group changes within ~400 ms).
- Presets, randomize, loading from the garage and "Start fresh" are one step each.
- Pure history logic in `lib/games/liveryHistory.ts` so it can be tested.

### 6. Full 2026 grid of presets

- Add team-inspired presets so all 11 teams are there (currently 5 teams + 3
  fantasy): Williams, Alpine, Haas, Racing Bulls, Audi, Cadillac. Base colours
  from `TEAM_META` in `lib/affiliateProducts.ts`; the remaining zones are the
  builder's call (contrast for wings/halo/rims). Initials only; no logos.
  Keep the 3 fantasy presets.

### 7. Tracking (GA)

Add to `lib/analytics.ts`:
`livery_preset (preset)`, `livery_randomize`, `livery_save`,
`livery_download (kind: image|poster)`, `livery_share (method)`,
`livery_link_copied`, `livery_shared_opened`, `livery_camera (view)`,
`livery_undo`. Consent Mode already gates these.

### 8. Page content for search

Under the game, replace the two paragraphs with:

- **How to design your F1 livery** (4–5 short steps).
- **What you can customise** (zones, finishes, patterns, number, name, presets).
- **Tips for a livery that pops** (contrast, accent on wings, numbers readable).
- **FAQ** (5–6): Is it free? Does it work on phones? How do I save my design?
  How do I share it? Can I recreate my team's livery? Which car is it?
- Plain, factual copy (~500–700 words) that naturally covers "livery maker",
  "livery creator", "design your own F1 car", "2026". Add `FAQPage` JSON-LD
  matching the visible FAQ. Keep the model credit as it is.
- Update meta description to mention sharing and the poster.

## Constraints

- Next.js 16 App Router, React 19, three/drei as now; no new dependencies
  except what next/og already provides.
- Tests: node:test (`npm test`). Pure logic (code encode/decode, history) gets
  tests; components have no test harness.
- CSP blocks CDNs (fonts must be local). Draco/Meshopt blocked (unchanged).
- Site conventions: no emoji icons in UI (GameIcon SVGs), white/readable text,
  `.font-display`, lib/site.ts constants.
- Deal cards stay as they are on this page (top/bottom, no side rails: the page
  is near full-width).

## Left to the builder

- Exact SVG car silhouette, poster layout details, colours for new presets'
  secondary zones, button styling within the existing look.
- Exact code format, as long as it's versioned, URL-safe and strictly decoded.

## Calls I made (owner to check)

- Sharing via design-in-the-link, not stored designs (no gallery yet).
- Shared-design pages are noindex with canonical to the main page.
- Link previews are a 2D drawing, not the 3D render.
- Presets for all 11 teams use the site's existing team colours.
