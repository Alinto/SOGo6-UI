import { createEventFormSchema } from '../event-form'

const t = (key: string) => key

const validBase = {
  calendar_key: 'cal-1',
  title: 'Meeting',
  start: '2024-07-15T10:00',
  end: '2024-07-15T11:00',
  all_day: false,
  timezone: 'UTC',
  visibility: 'public' as const,
  show_as: 'busy' as const,
  status: 'confirmed' as const,
  url: '',
  categories: [],
  reminders: [],
  attendees: [],
  recurrence_rule: null,
}

describe('createEventFormSchema', () => {
  const schema = createEventFormSchema(t)

  it('accepts a timed end after the start', () => {
    expect(schema.safeParse(validBase).success).toBe(true)
  })

  it.each([
    ['before', '2024-07-15T09:00'],
    ['equal to', '2024-07-15T10:00'],
  ])('rejects a timed end %s the start', (_label, end) => {
    const result = schema.safeParse({ ...validBase, end })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(['end'])
      expect(result.error.issues[0]?.message).toBe(
        'eventForm.errors.end_after_start.string'
      )
    }
  })

  it('accepts a one-day all-day event (inclusive end equal to start)', () => {
    expect(
      schema.safeParse({
        ...validBase,
        all_day: true,
        start: '2024-07-15',
        end: '2024-07-15',
      }).success
    ).toBe(true)
  })

  it('requires a title that is not only spaces', () => {
    const result = schema.safeParse({ ...validBase, title: '   ' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(['title'])
      expect(result.error.issues[0]?.message).toBe(
        'eventForm.errors.title_required.string'
      )
    }
  })

  it('requires the end day of a repetition ending "on" a date', () => {
    const result = schema.safeParse({
      ...validBase,
      recurrence_rule: {
        frequency: 'weekly',
        interval: 1,
        until: '',
        week_start: 'MO',
      },
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(['recurrence_rule'])
    }
  })

  it('rejects end before start for all-day events', () => {
    const result = schema.safeParse({
      ...validBase,
      all_day: true,
      start: '2024-07-16',
      end: '2024-07-15',
    })
    expect(result.success).toBe(false)
  })
})
