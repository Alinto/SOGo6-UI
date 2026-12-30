import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'

jest.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations:
    () => (key: string, values?: Record<string, string | number>) =>
      values ? `${key} ${JSON.stringify(values)}` : key,
}))

jest.mock('@/lib/redux/hooks', () => ({
  useAppSelector: (select: (state: unknown) => unknown) =>
    select({ auth: { user: { email: 'me@example.com' } } }),
}))

import EventRow from '../../event-row'
import { MonthEventContent, TimeGridEventContent } from '../../grid-event'
import { CalendarLabelsProvider } from '../calendar-labels-context'

const LABELS = [
  { name: 'CAL_MEETING', color: '#7367f0', is_default: true },
  { name: 'Perso', color: '#22c55e', is_default: false },
]

function eventOf(minutes: number, categories?: string[], allDay = false) {
  const start = new Date(2026, 11, 29, 9)
  const end = new Date(start.getTime() + minutes * 60_000)
  return {
    id: 'e1',
    calendar_id: 'c1',
    title: 'Review',
    start,
    end,
    allDay,
    all_day: allDay,
    date_start: start.toISOString(),
    date_end: end.toISOString(),
    created_at: '',
    updated_at: '',
    categories,
  }
}

const renderWithLabels = (children: ReactNode) =>
  render(
    <CalendarLabelsProvider labels={LABELS}>{children}</CalendarLabelsProvider>
  )

describe('labels of an event in the views', () => {
  it.each([
    ['a short event', 30, false],
    ['a long event', 120, false],
    ['an all-day event', 1440, true],
  ])('shows the label colors of %s in the time grid', (_, minutes, allDay) => {
    renderWithLabels(
      <TimeGridEventContent
        event={eventOf(minutes, ['CAL_MEETING', 'Perso'], allDay)}
      />
    )
    expect(screen.getByText('Review')).toBeInTheDocument()
    expect(screen.getByTestId('event-label-bars')).toHaveAttribute(
      'title',
      'labels.CAL_MEETING, Perso'
    )
  })

  it('shows the label colors in a month cell', () => {
    renderWithLabels(<MonthEventContent event={eventOf(60, ['Perso'])} />)
    expect(screen.getByTestId('event-label-bars')).toBeInTheDocument()
  })

  it('draws no bar for an event without labels', () => {
    renderWithLabels(<TimeGridEventContent event={eventOf(60)} />)
    expect(screen.queryByTestId('event-label-bars')).not.toBeInTheDocument()
  })

  it('names the labels in a list, then counts the others', () => {
    renderWithLabels(
      <EventRow
        event={eventOf(60, ['CAL_MEETING', 'Perso', 'A', 'B'])}
        color="#000"
        timeLabel="9:00"
      />
    )
    expect(screen.getByText('labels.CAL_MEETING')).toBeInTheDocument()
    expect(screen.getByText('Perso')).toBeInTheDocument()
    expect(screen.queryByText('B')).not.toBeInTheDocument()
    expect(
      screen.getByText('eventLabels.more.string {"count":1}')
    ).toBeInTheDocument()
  })
})
