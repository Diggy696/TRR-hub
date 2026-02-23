/**
 * weekUtils — helpers for ISO week boundaries (Monday start).
 */

/**
 * Returns the Monday (week start) for a given date.
 */
export function getWeekStart(date: Date): Date {
  const d = new Date(date)
  const day = d.getUTCDay()           // 0=Sun, 1=Mon...
  const diff = day === 0 ? -6 : 1 - day
  d.setUTCDate(d.getUTCDate() + diff)
  d.setUTCHours(0, 0, 0, 0)
  return d
}

/**
 * Returns the Sunday (week end) for a given date.
 */
export function getWeekEnd(date: Date): Date {
  const start = getWeekStart(date)
  const end = new Date(start)
  end.setUTCDate(start.getUTCDate() + 6)
  end.setUTCHours(23, 59, 59, 999)
  return end
}

/**
 * Returns the Monday of the current week as a YYYY-MM-DD string.
 */
export function currentWeekStart(): string {
  return toDateString(getWeekStart(new Date()))
}

/**
 * Formats two dates as a human-readable week range.
 * E.g. "Feb 17 – Feb 23" or "Feb 17 – Mar 2" across months.
 */
export function formatWeekRange(start: Date, end: Date): string {
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', timeZone: 'UTC' }
  return `${start.toLocaleDateString('en-US', opts)} – ${end.toLocaleDateString('en-US', opts)}`
}

/**
 * Formats a week range from a week_start date string.
 */
export function formatWeekRangeFromStart(weekStart: string): string {
  const start = new Date(weekStart + 'T00:00:00Z')
  const end = getWeekEnd(start)
  return formatWeekRange(start, end)
}

/**
 * Converts a Date to YYYY-MM-DD string (UTC).
 */
export function toDateString(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/**
 * Returns the ISO week number for a given date.
 */
export function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7))
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
}

/**
 * Returns last N week-start dates (Mondays) as YYYY-MM-DD strings,
 * most recent first.
 */
export function getLastNWeekStarts(n: number): string[] {
  const result: string[] = []
  const now = getWeekStart(new Date())
  for (let i = 0; i < n; i++) {
    const d = new Date(now)
    d.setUTCDate(d.getUTCDate() - i * 7)
    result.push(toDateString(d))
  }
  return result
}
