/**
 * Pinterest copy and pairings. Pin titles, descriptions and links are built from the
 * site's own data (races.json, the games registry, lib/articles.ts); this file holds
 * only what Pinterest needs on top: boards, keywords, a hook per game, and which
 * circuit or lap illustrates each game and article.
 */

// Create these boards on the Pinterest account before uploading the CSV:
// the bulk upload matches board names exactly.
export const BOARDS = {
  race: 'F1 Racing Line Posters',
  game: 'F1 Games & Quizzes',
  article: 'Formula 1 Explained',
  livery: 'F1 Livery Designs',
}

export const KEYWORDS = {
  race: 'f1 poster, formula 1 wall art, f1 racing line, f1 telemetry, motorsport art, f1 gifts',
  game: 'f1 games, formula 1 quiz, f1 trivia, free online games, f1 fans',
  article: 'formula 1, f1 explained, f1 history, motorsport, f1 fans',
  livery: 'f1 livery, f1 livery design, custom f1 car, f1 car design, formula 1 car, f1 fans',
}

/** Pin headline + the real circuit drawn on each game's pin. Keys are registry ids. */
export const GAMES = {
  'track-builder': { hook: 'Rebuild a scrambled F1 circuit', track: 'monza' },
  'championship-decider': { hook: 'Would you have made the right call?', track: 'abu_dhabi' },
  'pit-stop-timer': { hook: 'How sharp are your pit stop reflexes?', track: 'silverstone' },
  'track-outline': { hook: 'Name the F1 circuit from its outline', track: 'bahrain' },
  'draw-the-circuit': { hook: 'Could you draw Suzuka from memory?', track: 'suzuka' },
  'name-that-lap': { hook: 'Name the circuit from one racing line', track: 'hungaroring' },
  'guess-the-lap-time': { hook: 'Guess the F1 lap time', track: 'spa' },
  'podium-scramble': { hook: 'Put the F1 podium back in order', track: 'interlagos' },
  connections: { hook: 'F1 Connections: a daily puzzle', track: 'cota' },
  'tier-list': { hook: 'Rank F1 drivers from S to D tier', track: 'red_bull_ring' },
  'career-path': { hook: 'Name the F1 driver from their teams', track: 'canada' },
  'higher-lower': { hook: 'More F1 wins or fewer?', track: 'zandvoort' },
  'predict-driver': { hook: 'Wordle for F1 fans', track: 'barcelona' },
  'guess-the-driver': { hook: 'Guess the F1 driver from the clues', track: 'imola' },
  'team-radio': { hook: 'Who said it on F1 team radio?', track: 'baku' },
  'lights-out': { hook: 'Test your F1 start reaction time', track: 'monaco' },
  'livery-designer': { hook: 'Design your own F1 livery in 3D', track: 'miami' },
}

/** The legendary lap drawn on each article's pin. Unlisted articles cycle through the laps. */
export const ARTICLE_LAP = {
  '10-greatest-f1-laps': 'verstappen_abu_dhabi_2021',
  'how-to-read-f1-telemetry': 'hamilton_silverstone_2020',
  'senna-schumacher-hamilton-greatest': 'hamilton_singapore_2018',
  'f1-racing-lines-explained': 'leclerc_baku_2022',
  'f1-data-strategy': 'norris_miami_2024',
  'greatest-f1-championships': 'verstappen_mexico_2021',
  'understanding-f1-sector-times': 'piastri_hungary_2024',
  'iconic-f1-circuits-explained': 'norris_zandvoort_2024',
  'hamilton-vs-schumacher': 'hamilton_hungary_2020',
  'lost-f1-circuits': 'hamilton_sochi_2019',
  'f1-2026-regulations-explained': 'antonelli_silverstone_2026',
  'madrid-f1-grand-prix-2026': 'sainz_singapore_2023',
  'cadillac-f1-2026-entry': 'perez_las_vegas_2023',
  'what-do-f1-sector-colours-mean': 'leclerc_australia_2022',
  'beginner-guide-to-f1': 'norris_australia_2025',
}

/**
 * Livery Designer renders for the livery pins (capture-liveries.mjs shoots these
 * from the live designer). `preset` and `pattern` are the designer's button labels;
 * avoid the "Carbon" pattern, whose label clashes with the Carbon preset.
 */
export const LIVERY_SHOTS = [
  { id: 'scarlet', preset: 'Scarlet', hook: 'Classic scarlet red' },
  { id: 'papaya', preset: 'Papaya', hook: 'Papaya orange and blue' },
  { id: 'silver-arrow', preset: 'Silver Arrow', hook: 'Black, silver and teal' },
  { id: 'midnight', preset: 'Midnight', hook: 'Midnight blue, red and gold' },
  { id: 'racing-green', preset: 'Racing Green', hook: 'British racing green' },
  { id: 'carbon', preset: 'Carbon', hook: 'Matte carbon fibre' },
  { id: 'inferno', preset: 'Inferno', hook: 'Black with orange flames' },
  { id: 'le-mans', preset: 'Le Mans', hook: 'Le Mans racing stripes' },
  { id: 'papaya-chevrons', preset: 'Papaya', pattern: 'Chevrons', hook: 'Papaya with chevrons' },
  { id: 'midnight-lightning', preset: 'Midnight', pattern: 'Lightning', hook: 'Midnight with lightning bolts' },
  { id: 'green-camo', preset: 'Racing Green', pattern: 'Camo', hook: 'Racing green camo' },
  { id: 'silver-hex', preset: 'Silver Arrow', pattern: 'Hexagons', hook: 'Silver arrow hexagons' },
]

/** CC BY 4.0 credit for the 3D car model, required wherever its renders appear. */
export const MODEL_CREDIT = '3D model: "Formula 1 2022 Car" by luis.adrian.villagrana (Sketchfab), CC BY 4.0'
