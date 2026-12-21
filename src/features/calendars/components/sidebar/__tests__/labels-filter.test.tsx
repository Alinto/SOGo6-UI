import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'

const mockDispatch = jest.fn()
let mockLabelFilter: string[] = []
let mockLabels: { name: string; color: string | null; is_default: boolean }[] =
  []

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: (
    selector: (state: { calendarUi: { labelFilter: string[] } }) => unknown
  ) => selector({ calendarUi: { labelFilter: mockLabelFilter } }),
}))

jest.mock('@/lib/i18n/navigation', () => ({
  Link: ({ children, ...props }: { children: ReactNode; href: string }) => (
    <a {...props}>{children}</a>
  ),
}))

jest.mock('@/features/calendars/hooks/use-calendar-label-options', () => ({
  useCalendarLabelOptions: () => ({
    labels: mockLabels,
    isFetching: false,
  }),
}))

jest.mock('@/components/ui/sidebar', () => ({
  SidebarGroup: ({ children }: { children: ReactNode }) => (
    <section>{children}</section>
  ),
  SidebarGroupLabel: ({ children }: { children: ReactNode }) => (
    <h2>{children}</h2>
  ),
  SidebarGroupAction: ({
    children,
    asChild,
    ...props
  }: {
    children: ReactNode
    asChild?: boolean
  }) => (asChild ? <>{children}</> : <button {...props}>{children}</button>),
  SidebarMenu: ({ children }: { children: ReactNode }) => <ul>{children}</ul>,
  SidebarMenuItem: ({ children }: { children: ReactNode }) => (
    <li>{children}</li>
  ),
  SidebarMenuButton: ({
    children,
    isActive: _isActive,
    ...props
  }: {
    children: ReactNode
    isActive?: boolean
  }) => <button {...props}>{children}</button>,
}))

import {
  clearLabelFilter,
  toggleLabelFilter,
} from '../../../store/calendar-ui-slice'
import LabelsFilter from '../labels-filter'

describe('LabelsFilter', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockLabelFilter = []
    mockLabels = [
      { name: 'CAL_MEETING', color: '#7367f0', is_default: true },
      { name: 'Affaire', color: null, is_default: false },
    ]
  })

  it('renders nothing without labels', () => {
    mockLabels = []
    const { container } = render(<LabelsFilter />)
    expect(container).toBeEmptyDOMElement()
  })

  it('lists the labels, built-in ones translated', () => {
    render(<LabelsFilter />)
    expect(
      screen.getByRole('button', { name: 'labels.CAL_MEETING' })
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Affaire' })).toBeInTheDocument()
  })

  it('toggles a label of the filter by its stored name', async () => {
    render(<LabelsFilter />)
    await userEvent.click(
      screen.getByRole('button', { name: 'labels.CAL_MEETING' })
    )
    expect(mockDispatch).toHaveBeenCalledWith(toggleLabelFilter('CAL_MEETING'))
  })

  it('marks the filtered labels and offers to clear the filter', async () => {
    mockLabelFilter = ['affaire']
    render(<LabelsFilter />)
    expect(screen.getByRole('button', { name: 'Affaire' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    expect(
      screen.getByRole('button', { name: 'labels.CAL_MEETING' })
    ).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(
      screen.getByRole('button', { name: 'sidebar.labels.clear.string' })
    )
    expect(mockDispatch).toHaveBeenCalledWith(clearLabelFilter())
  })

  it('links to the label settings when nothing is filtered', () => {
    render(<LabelsFilter />)
    expect(
      screen.getByRole('link', { name: 'sidebar.labels.manage.string' })
    ).toHaveAttribute('href', expect.stringContaining('labels'))
  })
})
