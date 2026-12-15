import '@testing-library/jest-dom'
import { render as rtlRender, screen } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'

import { Dialog } from '@/components/ui/dialog'

import type { CalendarEvent } from '../../../calendars-types'
import Visualization from '../index'

jest.mock('@/lib/redux/hooks', () => ({
  useAppSelector: (
    selector: (state: { auth: { user: { email: string } | null } }) => unknown
  ) => selector({ auth: { user: null } }),
}))

jest.mock('../../../store/calendars-api', () => ({
  usePostEventAttendanceMutation: () => [jest.fn(), { isLoading: false }],
}))

const baseEvent: CalendarEvent = {
  id: 'e1',
  calendar_id: 'c1',
  title: 'Plan review',
  all_day: false,
  date_start: '2024-06-15T10:00:00.000Z',
  date_end: '2024-06-15T11:00:00.000Z',
  created_at: '2024-01-01T00:00:00.000Z',
  updated_at: '2024-01-01T00:00:00.000Z',
}

// The title is the dialog title: render inside a dialog, as on the page.
const render = (ui: ReactElement) =>
  rtlRender(ui, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <Dialog open>{children}</Dialog>
    ),
  })

describe('Visualization', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('basic rendering', () => {
    it('renders event title', () => {
      render(<Visualization data={baseEvent} />)
      expect(
        screen.getByRole('heading', { level: 2, name: 'Plan review' })
      ).toBeInTheDocument()
    })
  })

  describe('content sections', () => {
    it('renders location when set', () => {
      const data: CalendarEvent = {
        ...baseEvent,
        location: 'Room A',
      }
      render(<Visualization data={data} />)
      expect(
        screen.getByText('visualization.location.string')
      ).toBeInTheDocument()
      expect(screen.getByText('Room A')).toBeInTheDocument()
    })
  })

  describe('permissions', () => {
    const restricted = {
      level: 'view-date-time' as const,
      canViewDetails: false,
      canModify: false,
      canDelete: false,
    }

    it('hides title and details when only date/time is viewable', () => {
      const data: CalendarEvent = {
        ...baseEvent,
        location: 'Room A',
        description: 'Secret agenda',
      }
      render(<Visualization data={data} permissions={restricted} />)
      expect(screen.queryByText('Plan review')).not.toBeInTheDocument()
      expect(screen.queryByText('Room A')).not.toBeInTheDocument()
      expect(screen.queryByText('Secret agenda')).not.toBeInTheDocument()
      expect(
        screen.getByText('visualization.restricted.title.string')
      ).toBeInTheDocument()
    })

    it('shows details when permissions allow viewing them', () => {
      const data: CalendarEvent = { ...baseEvent, location: 'Room A' }
      render(
        <Visualization
          data={data}
          permissions={{
            ...restricted,
            level: 'view-all',
            canViewDetails: true,
          }}
        />
      )
      expect(screen.getByText('Room A')).toBeInTheDocument()
      expect(
        screen.queryByText('visualization.restricted.title.string')
      ).not.toBeInTheDocument()
    })
  })

  describe('accessibility', () => {
    it('uses a semantic heading for the event title', () => {
      render(<Visualization data={baseEvent} />)
      const heading = screen.getByRole('heading', { level: 2 })
      expect(heading).toHaveTextContent('Plan review')
    })
  })
})
