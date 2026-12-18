import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'

jest.mock('next-intl', () => ({
  useTranslations:
    () => (key: string, values?: Record<string, string | number>) =>
      values ? `${key} ${JSON.stringify(values)}` : key,
}))

import { UNKNOWN_LABEL_COLOR } from '../../../utils/calendar-labels'
import { CalendarLabelsProvider } from '../calendar-labels-context'
import EventLabelBars from '../event-label-bars'

const LABELS = [
  { name: 'CAL_MEETING', color: '#7367f0', is_default: true },
  { name: 'Perso', color: '#22c55e', is_default: false },
]

function renderBars(categories?: string[]) {
  return render(
    <CalendarLabelsProvider labels={LABELS}>
      <EventLabelBars categories={categories} />
    </CalendarLabelsProvider>
  )
}

function barColors(): string[] {
  return Array.from(
    screen.getByTestId('event-label-bars').querySelectorAll('span[style]')
  ).map((bar) => (bar as HTMLElement).style.backgroundColor)
}

describe('EventLabelBars', () => {
  it('renders nothing for an event without labels', () => {
    renderBars([])
    expect(screen.queryByTestId('event-label-bars')).not.toBeInTheDocument()
  })

  it('draws one bar per label in its color, unknown ones in grey', () => {
    renderBars(['CAL_MEETING', 'Affaire'])
    expect(barColors()).toEqual(['rgb(115, 103, 240)', UNKNOWN_LABEL_COLOR])
  })

  it('names the labels, built-in ones translated', () => {
    renderBars(['CAL_MEETING', 'Perso'])
    expect(screen.getByTestId('event-label-bars')).toHaveAttribute(
      'title',
      'labels.CAL_MEETING, Perso'
    )
    expect(
      screen.getByRole('img', { name: /eventLabels\.list\.string/ })
    ).toBeInTheDocument()
  })

  it('draws at most three bars, then counts the others', () => {
    renderBars(['CAL_MEETING', 'Perso', 'A', 'B', 'C'])
    expect(barColors()).toHaveLength(3)
    expect(
      screen.getByText('eventLabels.more.string {"count":2}')
    ).toBeInTheDocument()
  })

  it('draws the labels in grey without a provider', () => {
    render(<EventLabelBars categories={['CAL_MEETING']} />)
    expect(barColors()).toEqual([UNKNOWN_LABEL_COLOR])
  })
})
