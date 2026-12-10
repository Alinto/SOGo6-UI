import { useProfile } from '@/features/user-profile/hooks/use-profile'
import { render, screen } from '@testing-library/react'
import ProfileSettings from '../index'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

jest.mock('@/features/user-profile/hooks/use-profile')
const mockUseProfile = useProfile as jest.MockedFunction<typeof useProfile>

jest.mock('../form/profile-form', () => ({
  __esModule: true,
  PROFILE_SKELETON_SECTIONS: [4, 1],
  default: () => <div data-testid="profile-form" />,
}))

const state = (overrides: Record<string, unknown>) =>
  mockUseProfile.mockReturnValue({
    isLoading: false,
    isError: false,
    error: undefined,
    ...overrides,
  } as any)

describe('ProfileSettings', () => {
  it('shows the form once the profile is loaded', () => {
    state({})
    render(<ProfileSettings />)
    expect(screen.getByTestId('profile-form')).toBeInTheDocument()
    expect(screen.getByText('description')).toBeInTheDocument()
  })

  it('shows a skeleton while loading', () => {
    state({ isLoading: true })
    const { container } = render(<ProfileSettings />)
    expect(screen.queryByTestId('profile-form')).not.toBeInTheDocument()
    expect(container.querySelector('[aria-hidden="true"]')).toBeInTheDocument()
  })

  it('shows an alert when the profile fails to load', () => {
    state({ isError: true, error: { status: 500 } })
    render(<ProfileSettings />)
    expect(screen.getByRole('alert')).toHaveTextContent(
      'api.load_failed.string'
    )
    expect(screen.queryByTestId('profile-form')).not.toBeInTheDocument()
  })
})
