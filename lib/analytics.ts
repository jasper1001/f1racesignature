declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    dataLayer?: unknown[]
  }
}

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? 'G-HVKDBEVYBD'

export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>,
) {
  if (typeof window === 'undefined' || !window.gtag) return
  window.gtag('event', eventName, {
    ...(GA_MEASUREMENT_ID && { send_to: GA_MEASUREMENT_ID }),
    ...params,
  })
}

export const Analytics = {
  driverSelected: (driverId: string) =>
    trackEvent('driver_selected', { driver_id: driverId }),

  raceSelected: (raceId: string) =>
    trackEvent('race_selected', { race_id: raceId }),

  vizModeChanged: (mode: string) =>
    trackEvent('viz_mode_changed', { viz_mode: mode }),

  themeChanged: (theme: string) =>
    trackEvent('theme_changed', { theme }),

  exportFormatChanged: (format: string) =>
    trackEvent('export_format_changed', { format }),

  exportClicked: (format: string, driverId: string, raceId: string) =>
    trackEvent('export_clicked', { format, driver_id: driverId, race_id: raceId }),

  // Conversion: fires only after the poster PNG actually downloads
  exportCompleted: (format: string, driverId: string, raceId: string) =>
    trackEvent('export_completed', { format, driver_id: driverId, race_id: raceId }),

  compareToggled: (enabled: boolean) =>
    trackEvent('compare_toggled', { enabled }),

  surpriseMe: () => trackEvent('surprise_me'),

  shareClicked: (method: string) => trackEvent('share_clicked', { method }),

  lapPlayed: () => trackEvent('lap_played'),

  posterSaved: (raceId: string) => trackEvent('poster_saved', { race_id: raceId }),

  studioOpened: () => trackEvent('studio_opened'),

  pageViewed: (page: string) => trackEvent('page_view', { page_path: page }),

  // Generic UI click — fired by the global ClickTracker for any button/link
  uiClick: (params: {
    label: string
    element: string
    href?: string
    section?: string
    page: string
  }) => trackEvent('ui_click', params),

  // ── Higher or Lower game ──────────────────────────────────────────────────
  hlGameStarted: () =>
    trackEvent('hl_game_started'),

  hlGuessSubmitted: (stat: string, correct: boolean, streak: number) =>
    trackEvent('hl_guess_submitted', { stat, correct, streak }),

  hlGameOver: (finalStreak: number, bestStreak: number) =>
    trackEvent('hl_game_over', { final_streak: finalStreak, best_streak: bestStreak }),

  hlShareClicked: (streak: number) =>
    trackEvent('hl_share_clicked', { streak }),

  hlPlayAgain: () =>
    trackEvent('hl_play_again'),

  // ── Donations (Ko-fi) ─────────────────────────────────────────────────────
  donatePromptShown: (interactions: number) =>
    trackEvent('donate_prompt_shown', { interactions }),

  donatePromptDismissed: (method: string) =>
    trackEvent('donate_prompt_dismissed', { method }),

  // Conversion-intent click on a donation link. `method` = kofi.
  donateClicked: (method: string, placement: string) =>
    trackEvent('donate_click', { method, placement }),

  // ── Affiliate links (Amazon) ──────────────────────────────────────────────
  // Click on a product → Amazon. `product` is our own id from
  // affiliateProducts.ts, so we can attribute without Amazon's reporting.
  affiliateClick: (p: { product: string; placement: string; team: string | null }) =>
    trackEvent('affiliate_click', {
      product: p.product,
      placement: p.placement,
      team: p.team ?? 'general',
    }),

  // ── Livery Designer ───────────────────────────────────────────────────────
  liveryPreset: (preset: string) => trackEvent('livery_preset', { preset }),
  liveryRandomize: () => trackEvent('livery_randomize'),
  liverySave: () => trackEvent('livery_save'),
  liveryDownload: (kind: 'image' | 'poster') => trackEvent('livery_download', { kind }),
  liveryShare: (method: string) => trackEvent('livery_share', { method }),
  liveryLinkCopied: () => trackEvent('livery_link_copied'),
  liverySharedOpened: () => trackEvent('livery_shared_opened'),
  liveryCamera: (view: string) => trackEvent('livery_camera', { view }),
  liveryUndo: () => trackEvent('livery_undo'),
}
