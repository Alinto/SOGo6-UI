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
    selector: (state: { addressBooksUi: { labelFilter: string[] } }) => unknown
  ) => selector({ addressBooksUi: { labelFilter: mockLabelFilter } }),
}))

jest.mock('@/lib/i18n/navigation', () => ({
  Link: ({ children, ...props }: { children: ReactNode; href: string }) => (
    <a {...props}>{children}</a>
  ),
}))

jest.mock('../../../hooks/use-contact-label-options', () => ({
  useContactLabelOptions: () => ({ labels: mockLabels, isFetching: false }),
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
} from '../../../store/address-books-ui-slice'
import ContactLabelsFilter from '../labels-filter'

describe('ContactLabelsFilter', () => {
  beforeEach(() => {
    mockDispatch.mockClear()
    mockLabelFilter = []
    mockLabels = [
      { name: 'CONTACT_FRIEND', color: '#eab308', is_default: true },
      { name: 'Perso', color: null, is_default: false },
    ]
  })

  it('is hidden when the user has no contact label', () => {
    mockLabels = []
    const { container } = render(<ContactLabelsFilter />)
    expect(container).toBeEmptyDOMElement()
  })

  it('lists the labels, built-in ones translated, with their colors', () => {
    render(<ContactLabelsFilter />)
    expect(screen.getByText('labels.title.string')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'labels.CONTACT_FRIEND' })
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Perso' })).toBeInTheDocument()
    expect(screen.getAllByTestId('contact-label-filter-dot')).toHaveLength(2)
  })

  it('checks a label', async () => {
    render(<ContactLabelsFilter />)
    await userEvent.click(screen.getByRole('button', { name: 'Perso' }))
    expect(mockDispatch).toHaveBeenCalledWith(toggleLabelFilter('Perso'))
  })

  it('marks the checked labels and clears them', async () => {
    mockLabelFilter = ['Perso']
    render(<ContactLabelsFilter />)
    expect(screen.getByRole('button', { name: 'Perso' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'labels.clear.string' })
    )
    expect(mockDispatch).toHaveBeenCalledWith(clearLabelFilter())
  })

  it('links to the contact label settings when nothing is checked', () => {
    render(<ContactLabelsFilter />)
    expect(
      screen.getByRole('link', { name: 'labels.manage.string' })
    ).toHaveAttribute('href', expect.stringContaining('#address-books'))
  })
})
