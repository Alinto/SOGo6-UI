import '@testing-library/jest-dom'
import { act, fireEvent, render, screen } from '@testing-library/react'

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => (key: string) => key),
}))

jest.mock('@/lib/i18n/navigation', () => ({
  Link: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

const mockScrollToSection = jest.fn((..._args: unknown[]) => true)

jest.mock('../settings-scroll', () => {
  const actual = jest.requireActual('../settings-scroll')
  return {
    ...actual,
    scrollToSettingsSection: (...args: unknown[]) =>
      mockScrollToSection(...args),
  }
})

import {
  clearActiveSettingsSection,
  setActiveSettingsSection,
} from '../settings-scroll'
import type { SettingsNavLink } from '../../sidebar/content'
import SettingsSectionNav from '../settings-section-nav'

const PAGE = '/user_settings/account'
const ITEMS = [
  {
    id: 'profile',
    title: 'profile',
    url: `${PAGE}#profile`,
    icon: () => null,
  },
  {
    id: 'preferences',
    title: 'preferences',
    url: `${PAGE}#preferences`,
    icon: () => null,
  },
] as unknown as SettingsNavLink[]

const renderNav = () =>
  render(<SettingsSectionNav page={PAGE} label="Account" items={ITEMS} />)

const link = (name: string) => screen.getByRole('link', { name })

describe('SettingsSectionNav', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    act(() => clearActiveSettingsSection())
  })

  it('is a navigation landmark named after the group', () => {
    renderNav()
    expect(
      screen.getByRole('navigation', { name: 'Account' })
    ).toBeInTheDocument()
  })

  it('links each section to its anchor', () => {
    renderNav()
    expect(link('preferences')).toHaveAttribute(
      'href',
      '/user_settings/account#preferences'
    )
  })

  it('highlights the first section by default', () => {
    renderNav()
    expect(link('profile')).toHaveAttribute('data-active', 'true')
    expect(link('profile')).toHaveAttribute('aria-current', 'location')
    expect(link('preferences')).toHaveAttribute('data-active', 'false')
  })

  it('follows the section reported by the page while scrolling', () => {
    renderNav()
    act(() => setActiveSettingsSection(PAGE, 'preferences'))
    expect(link('preferences')).toHaveAttribute('data-active', 'true')
    expect(link('profile')).not.toHaveAttribute('aria-current')
  })

  it('ignores the section of another page', () => {
    renderNav()
    act(() => setActiveSettingsSection('/user_settings/mail', 'preferences'))
    expect(link('profile')).toHaveAttribute('data-active', 'true')
  })

  it('scrolls to the section instead of navigating', () => {
    renderNav()
    const event = fireEvent.click(link('preferences'))
    expect(mockScrollToSection).toHaveBeenCalledWith(PAGE, 'preferences')
    // fireEvent returns false when the default action was prevented
    expect(event).toBe(false)
  })

  it('lets a ctrl click open a new tab', () => {
    renderNav()
    const event = fireEvent.click(link('preferences'), { ctrlKey: true })
    expect(mockScrollToSection).not.toHaveBeenCalled()
    expect(event).toBe(true)
  })

  it('renders nothing without sections', () => {
    const { container } = render(
      <SettingsSectionNav page={PAGE} label="Account" items={[]} />
    )
    expect(container).toBeEmptyDOMElement()
  })
})
