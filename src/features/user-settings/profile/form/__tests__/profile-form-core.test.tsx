import { useProfile } from '@/features/user-profile/hooks/use-profile'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useSyncExternalStore } from 'react'
import {
  PP_GRAVATAR,
  PP_LIBRAVATAR,
} from '../../../store/user-preferences-api-types'
import ProfileFormCore from '../profile-form-core'

// ── Mocks ─────────────────────────────────────────────────────────────────────

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

const mockUpdateMailboxProfile = jest.fn()
const mockUpdatePreferences = jest.fn()

jest.mock(
  '@/features/user-settings/mail/external-accounts/store/mailboxes-api',
  () => ({
    useUpdateUserMailboxProfileMutation: () => [
      mockUpdateMailboxProfile,
      { isLoading: false },
    ],
  })
)

jest.mock('@/features/user-settings/store/user-preferences-api', () => ({
  useUpdateUserPreferencesProfileMutation: () => [
    mockUpdatePreferences,
    { isLoading: false },
  ],
}))

jest.mock('../../form/profile-schema', () => {
  const z = require('zod')
  const minimalSchema = z.object({
    uid: z.string().optional(),
    mail: z.string().optional(),
    cn: z.string().optional(),
    profilePictureSource: z.string(),
    company: z.string().optional(),
    team: z.string().optional(),
    aliases: z.array(z.string()).default([]),
    identities: z.array(z.any()).default([]),
  })

  return {
    createProfileSchema: () => minimalSchema,
    ProfileFormData: {},
  }
})
jest.mock('@/features/user-profile/hooks/use-profile')
const mockUseProfile = useProfile as jest.MockedFunction<typeof useProfile>

// The cards have their own tests: keep a way to change a value.
jest.mock('../../components/basic-info-tab', () => ({
  BasicInfoTab: ({ form }: any) => (
    <div data-testid="basic-info-tab">
      <span data-testid="picture-source">
        {form.watch('profilePictureSource')}
      </span>
      <button
        type="button"
        onClick={() =>
          form.setValue('profilePictureSource', 'libravatar-value', {
            shouldDirty: true,
          })
        }
      >
        change picture
      </button>
    </div>
  ),
}))

jest.mock('../../components/identities-tab', () => ({
  IdentitiesTab: () => <div data-testid="identities-tab" />,
}))

// ── Fixtures ──────────────────────────────────────────────────────────────────

const LOADED_PROFILE = {
  profile: { company: 'Acme', team: 'Engineering', aliases: [] },
  user: { uid: 'jdoe', email: 'john@example.com', cn: 'John Doe' },
  isLoading: false,
  isError: false,
  mainAccount: {
    identities: [
      {
        mail: 'john@example.com',
        name: 'John Doe',
        replyTo: 'john@example.com',
        isDefault: true,
        signatures: {},
      },
    ],
  },
  uiSettings: {},
  preferences: {
    USER_GENERAL: { SOGO_U_PROFILE_PICTURE: PP_GRAVATAR },
  },
}

// Make useProfile behave like a store: a change re-renders the form
function mockProfileStore() {
  let state: unknown = LOADED_PROFILE
  const listeners = new Set<() => void>()
  mockUseProfile.mockImplementation(
    () =>
      useSyncExternalStore(
        (listener) => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        () => state
      ) as ReturnType<typeof useProfile>
  )
  return (next: unknown) =>
    act(() => {
      state = next
      listeners.forEach((listener) => listener())
    })
}

const saveButton = () =>
  screen.queryByRole('button', { name: 'actions.save.string' })

async function changeAndSave() {
  await userEvent.click(screen.getByRole('button', { name: 'change picture' }))
  await userEvent.click(saveButton()!)
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('ProfileFormCore', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseProfile.mockReturnValue(LOADED_PROFILE as any)
    mockUpdateMailboxProfile.mockReturnValue({
      unwrap: () => Promise.resolve(),
    })
    mockUpdatePreferences.mockReturnValue({ unwrap: () => Promise.resolve() })
  })

  it('renders the two cards', () => {
    render(<ProfileFormCore />)
    expect(screen.getByTestId('basic-info-tab')).toBeInTheDocument()
    expect(screen.getByTestId('identities-tab')).toBeInTheDocument()
  })

  it('uses the saved picture source, or the default one', () => {
    const { unmount } = render(<ProfileFormCore />)
    expect(screen.getByTestId('picture-source')).toHaveTextContent(PP_GRAVATAR)
    unmount()

    mockUseProfile.mockReturnValue({
      ...LOADED_PROFILE,
      preferences: { USER_GENERAL: {} },
    } as any)
    render(<ProfileFormCore />)
    expect(screen.getByTestId('picture-source')).not.toHaveTextContent(
      PP_GRAVATAR
    )
  })

  it('handles a missing main account', () => {
    mockUseProfile.mockReturnValue({
      ...LOADED_PROFILE,
      mainAccount: undefined,
    } as any)
    render(<ProfileFormCore />)
    expect(screen.getByTestId('identities-tab')).toBeInTheDocument()
  })

  it('shows the save bar only once a value changes', async () => {
    render(<ProfileFormCore />)
    expect(saveButton()).not.toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', { name: 'change picture' })
    )

    expect(screen.getByText('unsaved_changes.string')).toBeInTheDocument()
    expect(saveButton()).toBeEnabled()
  })

  it('saves the identities then the picture, then hides the save bar', async () => {
    render(<ProfileFormCore />)
    await changeAndSave()

    await waitFor(() => expect(mockUpdatePreferences).toHaveBeenCalledTimes(1))
    expect(mockUpdateMailboxProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        id: '0',
        _skipNotification: true,
        identities: LOADED_PROFILE.mainAccount.identities,
      })
    )
    expect(mockUpdatePreferences).toHaveBeenCalledWith({
      SOGO_U_PROFILE_PICTURE: 'libravatar-value',
    })
    expect(mockUpdateMailboxProfile.mock.invocationCallOrder[0]).toBeLessThan(
      mockUpdatePreferences.mock.invocationCallOrder[0]
    )
    await waitFor(() => expect(saveButton()).not.toBeInTheDocument())
    expect(screen.getByTestId('picture-source')).toHaveTextContent(
      'libravatar-value'
    )
  })

  it('keeps the changes and the save bar when the identities fail to save', async () => {
    mockUpdateMailboxProfile.mockReturnValue({
      unwrap: () => Promise.reject(new Error('500')),
    })
    render(<ProfileFormCore />)
    await changeAndSave()

    await waitFor(() =>
      expect(mockUpdateMailboxProfile).toHaveBeenCalledTimes(1)
    )
    expect(mockUpdatePreferences).not.toHaveBeenCalled()
    await waitFor(() => expect(saveButton()).toBeEnabled())
    expect(screen.getByTestId('picture-source')).toHaveTextContent(
      'libravatar-value'
    )
  })

  it('keeps the changes when the picture fails to save', async () => {
    mockUpdatePreferences.mockReturnValue({
      unwrap: () => Promise.reject(new Error('500')),
    })
    render(<ProfileFormCore />)
    await changeAndSave()

    await waitFor(() => expect(mockUpdatePreferences).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(saveButton()).toBeEnabled())
  })

  it('discards the changes', async () => {
    render(<ProfileFormCore />)
    await userEvent.click(
      screen.getByRole('button', { name: 'change picture' })
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'actions.discard.string' })
    )

    expect(saveButton()).not.toBeInTheDocument()
    expect(screen.getByTestId('picture-source')).toHaveTextContent(PP_GRAVATAR)
  })

  it('resets the form when the saved data changes', async () => {
    const setProfile = mockProfileStore()
    render(<ProfileFormCore />)
    setProfile({
      ...LOADED_PROFILE,
      profile: { company: 'NewCorp', team: 'Design', aliases: [] },
      preferences: { USER_GENERAL: { SOGO_U_PROFILE_PICTURE: PP_LIBRAVATAR } },
    })
    await waitFor(() =>
      expect(screen.getByTestId('picture-source')).toHaveTextContent(
        PP_LIBRAVATAR
      )
    )
  })

  it('does not reset the changes on a re-render with the same data', async () => {
    const setProfile = mockProfileStore()
    render(<ProfileFormCore />)
    await userEvent.click(
      screen.getByRole('button', { name: 'change picture' })
    )
    // useProfile returns a new `user` object on every render
    setProfile({
      ...LOADED_PROFILE,
      user: { ...LOADED_PROFILE.user },
    })
    expect(screen.getByTestId('picture-source')).toHaveTextContent(
      'libravatar-value'
    )
  })
})
