import { CalendarLabelsProvider } from '@/features/calendars/components/labels/calendar-labels-context'
import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

import TaskLabelBadges from '../task-label-badges'

const LABELS = [{ name: 'CAL_MEETING', color: '#7367f0', is_default: true }]

function renderBadges(categories: string[] | undefined, max?: number) {
  return render(
    <CalendarLabelsProvider labels={LABELS}>
      <TaskLabelBadges categories={categories} max={max} />
    </CalendarLabelsProvider>
  )
}

describe('TaskLabelBadges', () => {
  it('renders nothing without labels', () => {
    const { container } = renderBadges(undefined)
    expect(container).toBeEmptyDOMElement()
  })

  it('colors a known label, translated, and marks an unknown one', () => {
    renderBadges(['CAL_MEETING', 'Old'])
    const known = screen.getByText('labels.CAL_MEETING')
    expect(known).not.toHaveAttribute('title')
    expect(known.querySelector('span')).toHaveStyle({
      backgroundColor: '#7367f0',
    })
    expect(screen.getByText('Old')).toHaveAttribute(
      'title',
      'labels.unknown.string'
    )
  })

  it('counts the labels past the maximum', () => {
    renderBadges(['CAL_MEETING', 'A', 'B'], 1)
    expect(screen.queryByText('A')).not.toBeInTheDocument()
    expect(screen.getByText('labels.more.string')).toBeInTheDocument()
  })
})
