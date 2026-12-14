import { formatDate, formatFullDate } from '../list-item-utils'

describe('list-item-utils', () => {
  describe('formatDate', () => {
    const now = new Date()

    it.each([
      ['missing Date header', ''],
      ['unparsable Date header', 'not a date'],
    ])('should return an empty string for a %s', (_label, date) => {
      expect(formatDate(date)).toBe('')
      expect(formatDate(date, 'en-US', (count) => `${count} min`)).toBe('')
    })

    it('should format date as "Xm" for times less than 1 hour ago today when no translator', () => {
      const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000)
      const result = formatDate(fiveMinutesAgo.toISOString())
      expect(result).toMatch(/^\d+m$/)
    })

    it("should format today's time in a time format", () => {
      const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000)
      const result = formatDate(twoHoursAgo.toISOString(), 'en-US')
      expect(result).toMatch(/^\d{1,2}:\d{2}\s(AM|PM)$/)
    })

    it('should format dates from the last 6 days as day name', () => {
      const dateFromThisWeek = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 3,
        12
      )
      const result = formatDate(dateFromThisWeek.toISOString(), 'en-US')
      const weekdays = [
        'Sunday',
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
      ]
      expect(weekdays).toContain(result)
    })

    it('should format dates from previous years as "MMM D, YYYY"', () => {
      const lastYear = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)
      const result = formatDate(lastYear.toISOString(), 'en-US')
      // Should contain month, day, and year separated by spaces and comma
      expect(result).toMatch(/^[A-Z][a-z]{2}\s\d{1,2},\s\d{4}$/)
    })

    it('should format dates from this year as "MMM D"', () => {
      const mockNow = new Date(2025, 10, 8) // November 8, 2025
      const realDateConstructor = Date
      jest.spyOn(global, 'Date').mockImplementation((...args: any[]) => {
        if (args.length === 0) {
          return mockNow as any
        }
        return new realDateConstructor(...args) as any
      })

      // January 8, 2025 — same year, clearly outside current week
      const sameYear = new Date(2025, 0, 8)
      const result = formatDate(sameYear.toISOString(), 'en-US')
      expect(result).toMatch(/^[A-Z][a-z]{2}\s\d{1,2}$/)
      jest.restoreAllMocks()
    })

    it('should show "Yesterday" when a translator is given', () => {
      const yesterday = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 1,
        12
      )
      expect(
        formatDate(yesterday.toISOString(), 'en-US', undefined, () => 'Hier')
      ).toBe('Hier')
      // Without translator: the weekday
      expect(formatDate(yesterday.toISOString(), 'en-US')).toBe(
        yesterday.toLocaleDateString('en-US', { weekday: 'long' })
      )
    })

    it('should use the given locale, not the browser one', () => {
      const threeDaysAgo = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 3,
        12
      )
      expect(formatDate(threeDaysAgo.toISOString(), 'fr-FR')).toBe(
        threeDaysAgo.toLocaleDateString('fr-FR', { weekday: 'long' })
      )
    })

    it('should not use a weekday beyond 6 days', () => {
      const tenDaysAgo = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 10,
        12
      )
      const result = formatDate(tenDaysAgo.toISOString(), 'en-US')
      expect(result).toMatch(/\d/)
    })

    it('should handle leap year dates correctly', () => {
      const leapYearDate = new Date(2024, 1, 29) // Feb 29, 2024
      expect(() => formatDate(leapYearDate.toISOString())).not.toThrow()
    })

    it('should handle edge case of exactly 1 hour ago', () => {
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000)
      const result = formatDate(oneHourAgo.toISOString(), 'en-US')
      // Should be formatted as time, not as "60 min ago"
      expect(result).toMatch(/^\d{1,2}:\d{2}/)
    })

    it('should handle future dates gracefully', () => {
      const futureDate = new Date(now.getTime() + 24 * 60 * 60 * 1000)
      expect(() => formatDate(futureDate.toISOString())).not.toThrow()
    })
  })

  describe('formatFullDate', () => {
    it('should return an empty string for an invalid date', () => {
      expect(formatFullDate('')).toBe('')
    })

    it('should include the year and the time', () => {
      const result = formatFullDate('2025-03-04T10:30:00Z', 'en-US')
      expect(result).toContain('2025')
      expect(result).toMatch(/\d{1,2}:\d{2}/)
    })
  })
})
