import { SidebarProvider } from '@/components/ui/sidebar'
import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import LabelsFilterGroup from '../labels-filter-group'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: { count: number }) =>
    values ? `${key} ${values.count}` : key,
}))

jest.mock('@/lib/i18n/navigation', () => ({
  Link: ({ children, ...props }: { children: ReactNode; href: string }) => (
    <a {...props}>{children}</a>
  ),
}))

const labels = Array.from({ length: 9 }, (_, index) => ({
  name: `Label ${index + 1}`,
  color: '#ff0000',
  is_default: false,
}))

const renderGroup = (selected: string[] = []) =>
  render(
    <SidebarProvider>
      <LabelsFilterGroup
        labels={labels}
        selected={selected}
        onToggle={jest.fn()}
        onClear={jest.fn()}
        displayName={(label) => label.name}
        texts={{ title: 'Labels', clear: 'Clear', manage: 'Manage' }}
        manageHref="/settings"
      />
    </SidebarProvider>
  )

const shownLabels = () => screen.getAllByRole('button', { name: /^Label \d/ })

describe('LabelsFilterGroup', () => {
  it('folds a long list behind a button', async () => {
    renderGroup()
    expect(shownLabels()).toHaveLength(5)

    const more = screen.getByRole('button', {
      name: 'sidebar.labels.show_more.string 4',
    })
    expect(more).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(more)
    expect(shownLabels()).toHaveLength(9)

    const less = screen.getByRole('button', {
      name: 'sidebar.labels.show_less.string',
    })
    expect(less).toHaveAttribute('aria-expanded', 'true')
    expect(less).toHaveFocus()
    await userEvent.click(less)
    expect(shownLabels()).toHaveLength(5)
  })

  it('keeps a checked label shown when the list is folded', () => {
    renderGroup(['label 9'])
    expect(shownLabels()).toHaveLength(6)
    expect(screen.getByRole('button', { name: 'Label 9' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
  })
})
