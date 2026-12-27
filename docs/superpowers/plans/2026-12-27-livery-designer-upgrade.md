# Livery Designer Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Livery Designer shareable (design links + per-design previews + poster), nicer to use (undo/redo, camera views, full-grid presets), measurable (GA events) and richer for search (guide + FAQ).

**Architecture:** The design is packed into a versioned URL code (`lib/games/liveryCode.ts`); a new dynamic route `/games/livery-designer/d/[code]` renders the same page body with that design and its own OG image. Undo/redo is a pure history module wrapped by the game component. Camera views are a small rig inside the existing R3F scene. No new dependencies.

**Tech Stack:** Next.js 16 App Router, React 19, three / @react-three/fiber / drei, next/og, node:test with type stripping (`npm test`).

**Spec:** `docs/superpowers/specs/2026-12-27-livery-designer-upgrade-design.md`

## Global Constraints

- No new dependencies; next/og is built in. Fonts must be local (CSP blocks font CDNs); next/og's bundled default font is fine.
- Nothing may cover the game: no pop-ups, overlays or interstitials. Notes and buttons are inline.
- Shared-design pages: `robots: { index: false, follow: true }`, canonical `/games/livery-designer`.
- Names go through `sanitizeMarking(s, 8)` (A–Z, 0–9, space, max 8); numbers are 0–2 digits.
- Presets are colour schemes only, initials only, no team logos or sponsor marks; labels stay generic like the existing ones (Scarlet, Papaya, …), never "official".
- Site conventions: no emoji icons in UI (inline SVG icons like the existing `Icon*` components), readable text colours, `.font-display` for display type, `SITE_URL` from `lib/site.ts` for absolute URLs in new code.
- Keep the CC BY 4.0 model credit exactly as it is.
- Deal cards on this page stay top/bottom (`DealCard` placement `game_top` / `game_bottom`), unchanged.
- Tests run with `npm test` (`node --test "lib/**/*.test.ts"`); test files import with the `.ts` extension.

## Review Focus

1. A link cut short by a chat app or edited by hand → the default car loads, no crash, page still noindex; OG image falls back to the site default (Task 1 decode tests; Task 5 manual check).
2. A name with a space ("MAX V") or an empty number/name → the link round-trips exactly (Task 1 tests).
3. Dragging a colour picker → one undo step, not dozens (Task 2 merge test).
4. Pressing Ctrl+Z while typing in the name/number field → the field's own text undo, not a design undo (Task 4: `isTypingTarget` test).
5. Shared text on X must contain the design link (today's share text has no link at all) (Task 1 `liveryShareText` test).

---

### Task 1: Design code (encode, decode, link, share text)

**Files:**
- Create: `lib/games/liveryCode.ts`
- Test: `lib/games/liveryCode.test.ts`

**Interfaces:**
- Consumes: `LiveryDesign`, `ZONE_LABELS`, `FINISHES`, `PATTERNS`, `PRESETS`, `DEFAULT_DESIGN` from `lib/games/livery.ts`.
- Produces:
  - `encodeDesign(design: LiveryDesign): string`
  - `decodeDesign(code: string): LiveryDesign | null`
  - `liveryPath(design: LiveryDesign): string` → `/games/livery-designer/d/<code>`
  - `liveryShareText(design: LiveryDesign, url: string): string`

Format (exactly five `-`-separated parts):
`1-<42 hex: colours in ZONE_LABELS order, no '#', lowercase>-<finish index 0–2><pattern index 0–9>-<number 0–2 digits>-<name, spaces as '_'>`.
Example: `DEFAULT_DESIGN` → `1-d11e2ad11e2a161616d11e2a161616e8c64affffff-00-16-YOU`.

- [ ] **Step 1: Write the failing tests** in `lib/games/liveryCode.test.ts`:

```ts
test('encodeDesign: default design has the documented code', () => {
  assert.equal(encodeDesign(DEFAULT_DESIGN), '1-d11e2ad11e2a161616d11e2a161616e8c64affffff-00-16-YOU')
})
test('decodeDesign(encodeDesign(x)) round-trips the default and every preset', () => {
  for (const d of [DEFAULT_DESIGN, ...PRESETS.map((p) => p.design)]) assert.deepEqual(decodeDesign(encodeDesign(d)), d)
})
test('round-trips a name with a space and empty number/name', () => {
  const a = { ...DEFAULT_DESIGN, name: 'MAX V', number: '' }
  const b = { ...DEFAULT_DESIGN, name: '', number: '7' }
  assert.deepEqual(decodeDesign(encodeDesign(a)), a)
  assert.deepEqual(decodeDesign(encodeDesign(b)), b)
})
test('decodeDesign accepts upper-case hex and returns lower-case #rrggbb', () => {
  const code = encodeDesign(DEFAULT_DESIGN).replace('d11e2a', 'D11E2A')
  assert.equal(decodeDesign(code)?.colors.body, '#d11e2a')
})
test('decodeDesign rejects malformed codes', () => {
  const ok = encodeDesign(DEFAULT_DESIGN)
  for (const bad of ['', '2' + ok.slice(1), ok.slice(0, 20), ok + '-x', ok.replace('-00-', '-30-'), ok.replace('-00-', '-0a-'),
    ok.replace('-16-', '-123-'), ok.replace('-YOU', '-TOOLONGNAME'), ok.replace('-YOU', '-<b>'), ok.replace('d11e2a', 'zz1e2a')])
    assert.equal(decodeDesign(bad), null, bad)
})
test('liveryPath and liveryShareText carry the design link', () => {
  assert.equal(liveryPath(DEFAULT_DESIGN), '/games/livery-designer/d/1-d11e2ad11e2a161616d11e2a161616e8c64affffff-00-16-YOU')
  assert.match(liveryShareText(DEFAULT_DESIGN, 'https://x.test/d/abc'), /https:\/\/x\.test\/d\/abc$/)
  assert.match(liveryShareText(DEFAULT_DESIGN, 'u'), /"YOU" #16/)
})
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL, module `./liveryCode.ts` not found.
- [ ] **Step 3: Implement** the four functions in `lib/games/liveryCode.ts`. `liveryShareText` keeps today's wording ("I just designed my own F1 car — "NAME" #NUM in the 3D Livery Designer. Build yours:") and appends ` ${url}`; omit the `"NAME" #NUM` part when name is empty.
- [ ] **Step 4: Run** `npm test` — Expected: all pass.
- [ ] **Step 5: Commit** `git add lib/games/liveryCode.ts lib/games/liveryCode.test.ts && git commit -m "Livery: design code for share links"`

### Task 2: Undo/redo history

**Files:**
- Create: `lib/games/liveryHistory.ts`
- Test: `lib/games/liveryHistory.test.ts`

**Interfaces:**
- Produces:
  - `interface History<T> { past: T[]; present: T; future: T[]; lastKey: string | null; lastAt: number }`
  - `createHistory<T>(initial: T): History<T>`
  - `pushHistory<T>(h: History<T>, next: T, opts?: { key?: string; at?: number }): History<T>` — if `opts.key` equals `h.lastKey` and `at - h.lastAt < 400`, replace `present` without adding to `past`; otherwise move `present` to `past` (cap 50, drop oldest). Always clears `future`. `next === h.present` returns `h` unchanged.
  - `undoHistory<T>(h)`, `redoHistory<T>(h)` (no-ops at the ends; both reset `lastKey` to `null`), `canUndo(h): boolean`, `canRedo(h): boolean`
  - `HISTORY_LIMIT = 50`, `MERGE_WINDOW_MS = 400`

- [ ] **Step 1: Write the failing tests:** push→undo→redo returns the right `present`; undo at start and redo at end are no-ops; `past.length` never exceeds 50 after 60 pushes; two pushes with key `'color:body'` at t=0 and t=300 make one step, at t=0 and t=500 make two; same time but different keys make two; a push after undo empties `future`.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL, module not found.
- [ ] **Step 3: Implement** `lib/games/liveryHistory.ts` (pure, immutable updates).
- [ ] **Step 4: Run** `npm test` — Expected: all pass.
- [ ] **Step 5: Commit** `git commit -m "Livery: undo/redo history"`

### Task 3: Full 2026 grid of presets

**Files:**
- Modify: `lib/games/livery.ts` (`PRESETS`)
- Test: `lib/games/liveryCode.test.ts` (add one test)

**Interfaces:**
- Consumes: `TEAM_META` colours from `lib/affiliateProducts.ts` as the base colour for each new preset.
- Produces: `PRESETS` with 14 entries: the existing 8 unchanged and in order, then 6 new ones inspired by Williams, Alpine, Haas, Racing Bulls, Audi, Cadillac. Generic labels (e.g. "Ocean", "Pink Blue", "Stealth White", "Sky Blue", "Titan", "Gold Rush"), initials-style names (≤ 3 chars), valid `#rrggbb` lower-case colours.

- [ ] **Step 1: Write the failing test:** `PRESETS.length === 14`, ids unique, labels unique, first 8 ids equal the current ones in order, every preset round-trips through `encodeDesign`/`decodeDesign`, no label contains a team name from `TEAM_META` (case-insensitive).
- [ ] **Step 2: Run** `npm test` — Expected: FAIL (length 8).
- [ ] **Step 3: Add** the 6 presets (secondary zone colours are the builder's call; keep contrast for wings/halo/rims).
- [ ] **Step 4: Run** `npm test` — Expected: all pass.
- [ ] **Step 5: Commit** `git commit -m "Livery: presets for the full 2026 grid"`

### Task 4: Game component — history, shared note, copy link, sharing, tracking

**Files:**
- Modify: `components/games/LiveryDesignerGame.tsx`
- Modify: `components/games/ShareButtons.tsx` (optional prop only)
- Modify: `lib/analytics.ts`
- Create: `lib/games/liveryKeys.ts` + `lib/games/liveryKeys.test.ts`

**Interfaces:**
- Consumes: Task 1 (`liveryPath`, `liveryShareText`), Task 2 (history functions).
- Produces:
  - `LiveryDesignerGame({ initialDesign }: { initialDesign?: LiveryDesign })`
  - `ShareButtons` gains optional `onShare?: (method: 'x' | 'facebook' | 'copy') => void` (existing 30+ callers unaffected).
  - `isTypingTarget(el: { tagName?: string; isContentEditable?: boolean } | null): boolean` in `lib/games/liveryKeys.ts` — true for INPUT, TEXTAREA, SELECT or contentEditable.
  - `Analytics` additions in `lib/analytics.ts`: `liveryPreset(preset: string)`, `liveryRandomize()`, `liverySave()`, `liveryDownload(kind: 'image' | 'poster')`, `liveryShare(method: string)`, `liveryLinkCopied()`, `liverySharedOpened()`, `liveryCamera(view: string)`, `liveryUndo()` → events `livery_preset {preset}`, `livery_randomize`, `livery_save`, `livery_download {kind}`, `livery_share {method}`, `livery_link_copied`, `livery_shared_opened`, `livery_camera {view}`, `livery_undo`.

- [ ] **Step 1: Write the failing test** for `isTypingTarget`: INPUT/TEXTAREA/SELECT → true, `{ isContentEditable: true }` → true, BUTTON/DIV/null → false.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL, module not found.
- [ ] **Step 3: Implement** `lib/games/liveryKeys.ts`; run `npm test` — Expected: pass.
- [ ] **Step 4: Wire history** into the game: state is a `History<LiveryDesign>` seeded with `initialDesign ?? DEFAULT_DESIGN`; colour pickers push with key `color:<zone>`; number/name with key `number` / `name`; presets, Surprise, Reset, garage load and Start fresh push without a key. Undo/Redo buttons (SVG icons, disabled via `canUndo`/`canRedo`) sit with the stage buttons; Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z on `window` unless `isTypingTarget(e.target)`.
- [ ] **Step 5: Shared note**: when `initialDesign` is given, show an inline note above the stage — "You're viewing a shared design. Change anything to make it yours." with a **Start fresh** button (pushes `DEFAULT_DESIGN`, hides the note). Fire `liverySharedOpened()` once on mount.
- [ ] **Step 6: Sharing**: link = `SITE_URL + liveryPath(design)`; pass `liveryShareText(design, link)` and `link` to `ShareButtons` with `onShare={(m) => Analytics.liveryShare(m)}`; add a **Copy link** button (clipboard, "Copied" for 2 s, `liveryLinkCopied()`). Fire the other events at their buttons.
- [ ] **Step 7: Verify** `npx tsc --noEmit` (no errors), `npx eslint components/games lib` (no new errors), `npm test` (pass).
- [ ] **Step 8: Commit** `git commit -m "Livery: undo/redo, shared-design note, copy link, design links in shares, GA events"`

### Task 5: Shared-design route

**Files:**
- Create: `components/games/livery/LiveryDesignerPageBody.tsx` (current page body, moved)
- Modify: `app/games/livery-designer/page.tsx` (keeps metadata + JSON-LD, renders the body)
- Create: `app/games/livery-designer/d/[code]/page.tsx`
- Test: `lib/affiliateProducts.test.ts` (one assertion)

**Interfaces:**
- Consumes: `decodeDesign` (Task 1), `LiveryDesignerGame({ initialDesign })` (Task 4).
- Produces: `LiveryDesignerPageBody({ initialDesign }: { initialDesign?: LiveryDesign })` — Header, hero, game, guide slot, deal cards, Footer, exactly as today's page.

- [ ] **Step 1: Write the failing test:** in `lib/affiliateProducts.test.ts`, add `/games/livery-designer/d/1-abc` to the `hasAmazonContent ... carry Amazon cards` list. (Expected to already pass: `/games/*` is covered. If it passes at once, that's the confirmation; keep it as a regression guard.)
- [ ] **Step 2: Move** the page body into `LiveryDesignerPageBody`; `page.tsx` renders `<LiveryDesignerPageBody />`. Verify `npx tsc --noEmit` passes and the page looks unchanged in `next dev --webpack`.
- [ ] **Step 3: Add** `d/[code]/page.tsx`: `params: Promise<{ code: string }>`; `decodeDesign(code)` (null → default car, no note). `generateMetadata` → title `"NAME" #NUM — custom F1 livery | F1RaceSignature` (or `Custom F1 livery | F1RaceSignature` when invalid/empty), `robots: { index: false, follow: true }`, `alternates.canonical: '/games/livery-designer'`. Do not add these URLs to the sitemap.
- [ ] **Step 4: Verify** `npm run build` succeeds; in dev, `/games/livery-designer/d/<code of a preset>` shows that car + note, `/games/livery-designer/d/garbage` shows the default car without crashing, and the HTML contains `noindex`.
- [ ] **Step 5: Commit** `git commit -m "Livery: shared-design route (noindex, canonical to main page)"`

### Task 6: Per-design link preview image

**Files:**
- Create: `app/games/livery-designer/d/[code]/opengraph-image.tsx`
- Create: `components/games/livery/CarProfileSvg.tsx` (side-profile drawing, also reusable)

**Interfaces:**
- Consumes: `decodeDesign` (Task 1).
- Produces: `CarProfileSvg({ colors, number, width }: { colors: LiveryColors; number: string; width: number })` — plain SVG (no hooks, works inside next/og): side profile of a modern F1 car, nose to the right, with body, nose, wings (front + rear), sidepods, halo and rims filled from `colors`, number roundel in `accent` on the sidepod.

- [ ] **Step 1: Implement** `CarProfileSvg` (hand-drawn paths; builder's call on shape).
- [ ] **Step 2: Implement** the OG image (1200×630, `size`, `contentType = 'image/png'`, `alt`): background `#f4f1ea`, car centred, name large and `#NUM`, "f1racesignature.site" small. Invalid code → render the same layout with `DEFAULT_DESIGN` and the title "Design your own F1 livery".
- [ ] **Step 3: Verify** `npm run build`; in dev open `/games/livery-designer/d/<code>/opengraph-image` for two presets (colours differ) and for `garbage` (fallback, HTTP 200).
- [ ] **Step 4: Commit** `git commit -m "Livery: link preview image of the shared design"`

### Task 7: Camera views

**Files:**
- Modify: `components/games/livery/Scene.tsx`
- Modify: `components/games/livery/F1Car.tsx` (export `CAR_YAW = -0.5`, used by the group rotation)
- Modify: `components/games/LiveryDesignerGame.tsx` (buttons)

**Interfaces:**
- Produces: `type CameraView = 'threeQuarter' | 'side' | 'front' | 'top'`; `SceneProps.view?: { name: CameraView; nonce: number }` (nonce lets the same view be re-requested).

View directions in car space (nose = +z), rotated about y by `CAR_YAW`, at the camera's current distance from `ORBIT_TARGET`: threeQuarter `(1, 0.45, 1.2)`, side `(1, 0.12, 0)`, front `(0, 0.25, 1)`, top `(0.001, 1, 0.001)`.

- [ ] **Step 1: Implement** a `CameraRig` inside `Scene` (OrbitControls with `makeDefault`): on a new `view.nonce`, tween the camera to the target direction over 600 ms (ease-in-out) and update controls; with `prefers-reduced-motion: reduce`, jump. `AutoFrame` keeps working on resize.
- [ ] **Step 2: Add** the four view buttons on the stage (inline, bottom-right, not covering the car centre); clicking one turns auto-spin off and fires `liveryCamera(view)`.
- [ ] **Step 3: Verify** `npx tsc --noEmit`; in dev each button shows the expected angle (side = number roundel facing the camera, front = nose-on, top = from above).
- [ ] **Step 4: Commit** `git commit -m "Livery: camera view buttons"`

### Task 8: Poster download

**Files:**
- Create: `components/games/livery/poster.ts`
- Modify: `components/games/LiveryDesignerGame.tsx`

**Interfaces:**
- Produces: `makeLiveryPoster(capture: string, design: LiveryDesign): Promise<string>` — PNG data URL, 1080×1350.

- [ ] **Step 1: Implement** `makeLiveryPoster`: background `#f4f1ea`; the captured 3D view cover-fitted into the top ~70 %; below it the name in large display type, `#NUM` in `design.colors.accent` on a dark plate when the accent is light, a small line "<Finish> · <Pattern>", and "Designed at f1racesignature.site" at the bottom.
- [ ] **Step 2: Replace** the "PNG" action with two: **Image** (today's download) and **Poster** (`makeLiveryPoster` → download `f1-livery-<name>-<num>-poster.png`); each fires `liveryDownload(kind)`.
- [ ] **Step 3: Verify** in dev: the poster downloads, is 1080×1350, text is legible for a light and a dark preset.
- [ ] **Step 4: Commit** `git commit -m "Livery: poster download"`

### Task 9: Guide + FAQ for search

**Files:**
- Create: `lib/games/liveryFaq.ts` + `lib/games/liveryFaq.test.ts`
- Create: `components/games/livery/LiveryGuide.tsx`
- Modify: `components/games/livery/LiveryDesignerPageBody.tsx` (replace `GameAbout` with `LiveryGuide`)
- Modify: `app/games/livery-designer/page.tsx` (meta description, FAQ JSON-LD)

**Interfaces:**
- Produces: `LIVERY_FAQ: { q: string; a: string }[]` (6 items: free?, phones?, save?, share?, recreate my team's colours?, which car?) and `faqJsonLd(items): object` (`@type: FAQPage`, `mainEntity` of `Question`/`acceptedAnswer`).

- [ ] **Step 1: Write the failing test:** `LIVERY_FAQ.length === 6`; `faqJsonLd(LIVERY_FAQ).mainEntity` has the same questions in order; every answer is non-empty and none contains "official".
- [ ] **Step 2: Run** `npm test` — Expected: FAIL, module not found.
- [ ] **Step 3: Implement** `liveryFaq.ts`. Answers are factual about this tool (free, works in mobile browsers, saves to this browser's garage, share link opens the exact car, presets are team-inspired colour schemes without logos, the car is a 2022-spec model credited to its author).
- [ ] **Step 4: Implement** `LiveryGuide`: sections "How to design your F1 livery" (5 steps), "What you can customise", "Tips for a livery that pops", and the FAQ (visible, same array). ~500–700 words total, naturally covering "livery maker", "livery creator", "design your own F1 car", "2026". Add the FAQ JSON-LD to the main page only (not the noindex `/d/` pages). Update the meta description to mention share links and the poster.
- [ ] **Step 5: Verify** `npm test`, `npx tsc --noEmit`, `npm run build`.
- [ ] **Step 6: Commit** `git commit -m "Livery: how-to guide and FAQ for search"`
