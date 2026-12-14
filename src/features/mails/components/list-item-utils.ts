const DAY_MS = 24 * 60 * 60 * 1000

/** Number of calendar days between the two dates (0 = same day). */
function calendarDaysBetween(earlier: Date, later: Date): number {
  const a = new Date(
    earlier.getFullYear(),
    earlier.getMonth(),
    earlier.getDate()
  )
  const b = new Date(later.getFullYear(), later.getMonth(), later.getDate())
  return Math.round((b.getTime() - a.getTime()) / DAY_MS)
}

/**
 * Short date of a mail list row: minutes ago, time today, "Yesterday", the
 * weekday within the last 6 days, then the short date (with the year when it
 * is not the current year). Pass the app locale: without it the browser
 * locale is used, which may differ from the UI language.
 */
export function formatDate(
  dateString: string,
  forceLocale?: string,
  tMinutesAgo?: (count: number) => string,
  tYesterday?: () => string
): string {
  const date = new Date(dateString)
  // A mail without a Date header comes with date "": show no date at all.
  if (Number.isNaN(date.getTime())) return ''
  const locale = forceLocale || []
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMinutes = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const daysAgo = calendarDaysBetween(date, now)

  if (daysAgo === 0 && diffMs >= 0 && diffHours < 1) {
    return tMinutesAgo ? tMinutesAgo(diffMinutes) : `${diffMinutes}m`
  }
  if (daysAgo === 0) {
    return date.toLocaleTimeString(locale, {
      hour: 'numeric',
      minute: '2-digit',
    })
  }
  if (daysAgo === 1 && tYesterday) {
    return tYesterday()
  }
  if (daysAgo >= 1 && daysAgo <= 6) {
    return date.toLocaleDateString(locale, { weekday: 'long' }) // e.g., "Monday"
  }
  if (date.getFullYear() !== now.getFullYear()) {
    return date.toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }
  return date.toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
  })
}

/** Full date and time, for the tooltip of the short date. */
export function formatFullDate(dateString: string, locale?: string): string {
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(locale || [], {
    dateStyle: 'full',
    timeStyle: 'short',
  })
}
