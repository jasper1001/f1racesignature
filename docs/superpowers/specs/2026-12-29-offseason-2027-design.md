# Off-season mode, 2027 calendar and 2026 season review — design

Approved by the owner on 2026-12-29 ("go").

## Why
The 2026 season ended on 6 Dec (23 rounds; Antonelli champion). The site still reads as mid-season:
- The homepage shows "NEXT RACE Abu Dhabi" with a countdown stuck at 00:00:00, "0 to go", and "Live Now".
- /results says "LIVE … after round 23", and its meta description says Antonelli "leads".
- On 1 Jan the `SEASON` constant flips to 2027. Jolpica has no 2027 data yet, so standings, the schedule and the race hub would go blank.
- The homepage Title Race chart is broken: it stops at R17. It fires about 8 paginated requests in parallel, Jolpica rate-limits them, and the failed pages are silently dropped.

## Goals
1. **Season rollover.** `SEASON` is the calendar year, except in January and February, when it is the previous year. The `NEXT_PUBLIC_F1_SEASON` override stays.
2. **Static 2027 calendar.** 24 rounds, taken from the F1/FIA calendar graphic published 16 Sep 2026.
   - Race dates only; session times show "TBC".
   - Sprint weekends get a Sprint session dated the middle day of the weekend.
   - Footnote: Türkiye is subject to FIA circuit homologation.
   - It is used only while Jolpica returns no races for that year, so live data takes over automatically.
3. **Season-complete state.** This is the period after the last round of `SEASON` has finished.
   - Homepage hero: the champion card, the constructors' champion, and a countdown to the next season's opener.
   - The progress strip reads "Season complete".
   - A next-season calendar strip.
   - The "Live Now" card becomes "Final standings + season review".
   - The copy says "standings" rather than "live standings".
4. **/results.** "Final" wording, a champion banner, and final-standings share text. Its schedule card points to the next season.
5. **/schedule and /calendar.** Show the next season once the current one is complete, with a note that times are TBC.
6. **Title Race chart fix.** Fetch result pages sequentially, with retry.
7. **Blog post.** "2026 F1 Season Review". Every fact comes from Jolpica data pulled 2026-12-29.

## Non-goals
- No change to the Predictions page; it already has an end-of-season message.
- No fix for the doubled title suffix.

## Anti-goals
- No invented data: no session times, and no dates that aren't on the published calendar graphic.
- Don't call anything "official".
- The site must never show a blank page or "temporarily unavailable" in January because of the rollover.

## Approach (chosen)
**Picked:** pure helpers in `lib/season.ts`, testable with `node:test`, plus a static calendar module, with the pages switching on `isSeasonComplete`.

**Rejected:** making `SEASON` dynamic per request from the API. `SEASON` is a sync constant used by the nav and metadata, so this needs too much refactoring.

**Rejected:** pinning the season with an environment variable. It needs a manual Vercel change every year.
