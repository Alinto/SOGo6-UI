/** True when the locale writes times on a 12-hour clock (en: 2 PM). */
export function usesTwelveHourClock(locale: string): boolean {
  const hourCycle = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
  }).resolvedOptions().hourCycle
  return hourCycle === 'h11' || hourCycle === 'h12'
}

/** Hour label of a time axis: `2 PM` in en, `14:00` in fr. */
export function formatHourLabel(hour: number, locale: string): string {
  const date = new Date(2000, 0, 1, hour)
  return new Intl.DateTimeFormat(
    locale,
    usesTwelveHourClock(locale)
      ? { hour: 'numeric' }
      : { hour: '2-digit', minute: '2-digit' }
  ).format(date)
}
