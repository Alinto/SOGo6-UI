import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'

const mockDispatch = jest.fn()
let mockLabelFilter: string[] = []
let mockLabels: { name: string; color: string | null; is_default: boolean }[] =
  []
let mockIsLoaded = true

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: (
    selector: (state: { tasksUi: { labelFilter: string[] } }) => unknown
  ) => selector({ tasksUi: { labelFilter: mockLabelFilter } }),
}))

jest.mock('@/lib/i18n/navigation', () => ({
  Link: ({ children, ...props }: { children: ReactNode; href: string }) => (
    <a {...props}>{children}</a>
  ),
}))

jest.mock('@/features/calendars/hooks/use-calendar-label-options', () => ({
  useCalendarLabelOptions: () => ({
    labels: mockLabels,
    isLoaded: mockIsLoaded,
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
  retainLabelFilter,
  toggleLabelFilter,
} from '../../../store/tasks-ui-slice'
import TaskLabelsFilter from '../task-labels-filter'

describe('TaskLabelsFilter', () => {
  beforeEach(() => {
    mockDispatch.mockClear()
    mockLabelFilter = []
    mockIsLoaded = true
    mockLabels = [
      { name: 'CAL_MEETING', color: '#7367f0', is_default: true },
      { name: 'Perso', color: '#22c55e', is_default: false },
    ]
  })

  it('lists the calendar labels, links to their settings and toggles one', async () => {
    render(<TaskLabelsFilter />)
    expect(screen.getByText('sidebar.labels.title.string')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'sidebar.labels.manage.string' })
    ).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: 'labels.CAL_MEETING' })
    )
    expect(mockDispatch).toHaveBeenCalledWith(toggleLabelFilter('CAL_MEETING'))
  })

  it('clears the checked labels', async () => {
    mockLabelFilter = ['Perso']
    render(<TaskLabelsFilter />)
    expect(screen.getByRole('button', { name: 'Perso' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'sidebar.labels.clear.string' })
    )
    expect(mockDispatch).toHaveBeenCalledWith(clearLabelFilter())
  })

  it('drops removed labels from the filter once the preferences are loaded', () => {
    render(<TaskLabelsFilter />)
    expect(mockDispatch).toHaveBeenCalledWith(
      retainLabelFilter(['CAL_MEETING', 'Perso'])
    )
  })

  it('waits for the preferences before trimming the filter', () => {
    mockIsLoaded = false
    mockLabels = []
    render(<TaskLabelsFilter />)
    expect(mockDispatch).not.toHaveBeenCalled()
  })
})
