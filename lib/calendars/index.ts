// Hand-maintained calendars for seasons the F1 API hasn't published yet.
// getSchedule() uses these only when the API returns no races for that year.

import type { Race } from '../f1api.ts'
import { CALENDAR_2027, NOTES_2027 } from './2027.ts'

export const STATIC_CALENDARS: Record<string, Race[]> = {
  '2027': CALENDAR_2027,
}

/** Caveats published with a calendar (shown under the schedule). */
export const CALENDAR_NOTES: Record<string, string[]> = {
  '2027': NOTES_2027,
}
