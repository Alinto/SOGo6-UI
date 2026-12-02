import { fireEvent, render, screen } from '@testing-library/react'
import ComposeHeader from '../compose-header'

// --- Mocks ---

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => (key: string) => key),
}))

jest.mock('@/components/ui/button', () => ({
  Button: ({ children, onClick, disabled }: any) => (
    <button onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
}))

jest.mock('@/components/ui/input', () => ({
  Input: ({ placeholder, value, readOnly }: any) => (
    <input placeholder={placeholder} defaultValue={value} readOnly={readOnly} />
  ),
}))

jest.mock('@/components/ui/select', () => ({
  Select: ({ children, value, onValueChange, disabled }: any) => (
    <div data-testid="select" data-value={value} data-disabled={disabled}>
      {children}
    </div>
  ),
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => (
    <div data-value={value}>{children}</div>
  ),
}))

// The menu content is always rendered, an item is a plain button
jest.mock('@/components/ui/dropdown-menu', () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: any) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: any) => <div>{children}</div>,
  DropdownMenuGroup: ({ children }: any) => <div>{children}</div>,
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuItem: ({ children, onSelect }: any) => (
    <button onClick={onSelect}>{children}</button>
  ),
}))

const mockNavigateApp = jest.fn()
let mockIsMobile = false

jest.mock('@/hooks/use-mobile', () => ({
  useIsMobile: () => mockIsMobile,
}))

jest.mock('@/features/offline/offline-nav-context', () => ({
  useOfflineNav: () => ({ navigateApp: mockNavigateApp }),
}))

jest.mock('lucide-react/dynamic', () => ({
  DynamicIcon: ({ name }: { name: string }) => <span>{name}</span>,
  iconNames: [],
}))

jest.mock('@/components/ui/inputs/input-with-tags', () => ({
  __esModule: true,
  default: ({ name, placeholder }: { name: string; placeholder: string }) => (
    <input data-testid={name} placeholder={placeholder} />
  ),
}))

jest.mock('@/features/address_books/hooks/use-recipient-suggestions', () => ({
  useRecipientSuggestions: jest.fn(() => ({
    suggestions: [],
    isFetching: false,
  })),
}))

jest.mock('@/features/address_books/hooks/use-recipient-photos', () => ({
  useRecipientPhotos: jest.fn(() => new Map()),
}))

jest.mock('@/features/address_books/hooks/use-share-user-suggestions', () => ({
  useShareUserSuggestions: jest.fn(() => ({
    suggestions: [],
    isFetching: false,
  })),
}))

jest.mock(
  '@/features/address_books/hooks/use-save-recipient-as-contact',
  () => ({
    useSaveRecipientAsContact: () => ({
      saveAsContact: jest.fn(),
      canSaveAsContact: true,
    }),
  })
)

jest.mock('@/features/mails/store/mail-compose-selectors', () => ({
  selectDraftData: jest.fn(() => () => ({
    toRecipients: [],
    ccRecipients: [],
    bccRecipients: [],
  })),
}))

const mockDraft: Record<string, unknown> = { subject: '' }

jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: jest.fn(() => jest.fn()),
  useAppSelector: jest.fn((selector) =>
    selector({
      mailCompose: {
        drafts: {
          'draft-1': mockDraft,
        },
      },
    })
  ),
}))

jest.mock('@/features/mails/store/mail-compose-slice', () => ({
  setPendingInsert: jest.fn(),
  updateRecipients: jest.fn(),
  updateSubject: jest.fn(),
  updateIdentity: jest.fn(),
  updateSelectedSignatureKey: jest.fn(),
}))

jest.mock('@/features/user-profile', () => ({
  useProfile: jest.fn(),
}))

jest.mock('@/features/offline/hooks/use-offline-identities', () => ({
  useOfflineIdentities: () => null,
}))

// SOGO_U_USE_SIGNATURE of the user, undefined while the preferences load
let mockUseSignatureOn: string[] | undefined = ['new', 'reply', 'forward']
let mockPreferencesLoaded = true

jest.mock('@/features/user-settings/store/user-preferences-api', () => ({
  useGetUserPreferencesQuery: () => ({
    data: mockPreferencesLoaded
      ? {
          data: {
            USER_MAIL_GENERAL_SETTINGS: {
              SOGO_U_USE_SIGNATURE: mockUseSignatureOn,
            },
          },
        }
      : undefined,
    isError: false,
  }),
}))

// --- Imports après les mocks ---

import { updateSelectedSignatureKey } from '@/features/mails/store/mail-compose-slice'
import { useProfile } from '@/features/user-profile'

// --- Helper ---

const mockProfile = (overrides = {}) => {
  ;(useProfile as jest.Mock).mockReturnValue({
    mainAccount: {
      identities: [{ mail: 'jdoe@sogo.nu', name: 'John Doe' }],
    },
    externalAccounts: [],
    defaultIdentity: { mail: 'jdoe@sogo.nu' },
    identitiesEnabled: false,
    customFromEnabled: false,
    user: { email: 'jdoe@sogo.nu' },
    jitsiLinkEnabled: false,
    jitsiBaseUrl: null,
    mailMaxRecipient: 0,
    ...overrides,
  })
}

// --- Tests ---

const renderHeader = () => render(<ComposeHeader draftId="draft-1" />)

describe('ComposeHeader', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    Object.keys(mockDraft).forEach((key) => {
      delete mockDraft[key]
    })
    mockDraft.subject = ''
    mockUseSignatureOn = ['new', 'reply', 'forward']
    mockPreferencesLoaded = true
    mockIsMobile = false
  })

  describe('Render de base', () => {
    it('should render without crashing', () => {
      mockProfile()
      renderHeader()
    })

    it('should render To field', () => {
      mockProfile()
      renderHeader()
      expect(screen.getByPlaceholderText('to.string')).toBeInTheDocument()
    })

    it('should render Subject field', () => {
      mockProfile()
      renderHeader()
      expect(screen.getByPlaceholderText('subject.string')).toBeInTheDocument()
    })

    it('should render CC and BCC buttons', () => {
      mockProfile()
      renderHeader()
      expect(screen.getByText('cc.string')).toBeInTheDocument()
      expect(screen.getByText('bcc.string')).toBeInTheDocument()
    })

    it('should not render close button when onClose is not provided', () => {
      mockProfile()
      renderHeader()
      expect(screen.queryByText('close.string')).not.toBeInTheDocument()
    })
  })

  describe('Champ From', () => {
    it('should render readonly input when identitiesEnabled is false', () => {
      mockProfile({ identitiesEnabled: false })
      renderHeader()
      const input = screen.getByDisplayValue('jdoe@sogo.nu')
      expect(input).toBeInTheDocument()
      expect(input).toHaveAttribute('readonly')
    })

    it('should render disabled select when identitiesEnabled true but customFromEnabled false', () => {
      mockProfile({
        identitiesEnabled: true,
        customFromEnabled: false,
        mainAccount: {
          identities: [
            { mail: 'jdoe@sogo.nu', name: 'John' },
            { mail: 'alias@sogo.nu', name: 'Alias' },
          ],
        },
      })
      renderHeader()
      const select = screen.getByTestId('select')
      expect(select).toHaveAttribute('data-disabled', 'true')
    })

    it('should render active select when identitiesEnabled and customFromEnabled are true', () => {
      mockProfile({
        identitiesEnabled: true,
        customFromEnabled: true,
        mainAccount: {
          identities: [
            { mail: 'jdoe@sogo.nu', name: 'John' },
            { mail: 'alias@sogo.nu', name: 'Alias' },
          ],
        },
      })
      renderHeader()
      const select = screen.getByTestId('select')
      expect(select).not.toHaveAttribute('data-disabled')
    })

    it('should fallback to user email when no defaultIdentity', () => {
      mockProfile({
        defaultIdentity: null,
        user: { email: 'fallback@sogo.nu' },
      })
      renderHeader()
      expect(screen.getByDisplayValue('fallback@sogo.nu')).toBeInTheDocument()
    })

    it('keeps the restored outbox From instead of the default identity', () => {
      mockDraft.selectedIdentity = { mail: 'alias@sogo.nu' }
      mockDraft.sourceOutboxId = 'ob-1'
      mockDraft.selectedSignatureKey = 'work'
      mockProfile({
        identitiesEnabled: false,
        defaultIdentity: { mail: 'jdoe@sogo.nu' },
      })
      renderHeader()
      expect(screen.getByDisplayValue('alias@sogo.nu')).toBeInTheDocument()
    })

    it('does not reset a restored outbox signature on first identity bind', () => {
      mockDraft.selectedIdentity = { mail: 'jdoe@sogo.nu' }
      mockDraft.sourceOutboxId = 'ob-1'
      mockDraft.selectedSignatureKey = 'work'
      mockProfile({
        identitiesEnabled: true,
        customFromEnabled: true,
        defaultIdentity: { mail: 'jdoe@sogo.nu' },
        mainAccount: {
          identities: [
            {
              mail: 'jdoe@sogo.nu',
              name: 'John',
              signatures: [
                { name: 'work', content: '<p>Work</p>', isDefault: false },
                { name: 'home', content: '<p>Home</p>', isDefault: true },
              ],
            },
            { mail: 'alias@sogo.nu', name: 'Alias', signatures: [] },
          ],
        },
      })
      renderHeader()
      expect(updateSelectedSignatureKey).not.toHaveBeenCalled()
    })
  })

  describe('Default signature', () => {
    const mockProfileWithSignatures = (
      signatures: Array<{ name: string; content: string; isDefault: boolean }>
    ) =>
      mockProfile({
        mainAccount: {
          identities: [{ mail: 'jdoe@sogo.nu', name: 'John', signatures }],
        },
      })

    const SIGNATURES = [
      { name: 'work', content: '<p>Work</p>', isDefault: false },
      { name: 'home', content: '<p>Home</p>', isDefault: true },
    ]

    it('selects the default signature of the identity for a new message', () => {
      mockProfileWithSignatures(SIGNATURES)
      renderHeader()
      expect(updateSelectedSignatureKey).toHaveBeenCalledWith({
        draftId: 'draft-1',
        key: 'home',
      })
    })

    it('selects no signature when the identity has no default one', () => {
      mockProfileWithSignatures(
        SIGNATURES.map((signature) => ({ ...signature, isDefault: false }))
      )
      renderHeader()
      expect(updateSelectedSignatureKey).toHaveBeenCalledWith({
        draftId: 'draft-1',
        key: null,
      })
    })

    it('selects no signature when the user does not sign new messages', () => {
      mockUseSignatureOn = ['reply', 'forward']
      mockProfileWithSignatures(SIGNATURES)
      renderHeader()
      expect(updateSelectedSignatureKey).toHaveBeenCalledWith({
        draftId: 'draft-1',
        key: null,
      })
    })

    it('follows the reply preference for a reply', () => {
      mockDraft.inReplyTo = 'mail-1'
      mockUseSignatureOn = ['new']
      mockProfileWithSignatures(SIGNATURES)
      renderHeader()
      expect(updateSelectedSignatureKey).toHaveBeenCalledWith({
        draftId: 'draft-1',
        key: null,
      })
    })

    it('follows the forward preference for a forward', () => {
      mockDraft.forwardOf = 'mail-1'
      mockUseSignatureOn = ['forward']
      mockProfileWithSignatures(SIGNATURES)
      renderHeader()
      expect(updateSelectedSignatureKey).toHaveBeenCalledWith({
        draftId: 'draft-1',
        key: 'home',
      })
    })

    it('waits for the preferences before choosing the signature', () => {
      mockPreferencesLoaded = false
      mockProfileWithSignatures(SIGNATURES)
      renderHeader()
      expect(updateSelectedSignatureKey).not.toHaveBeenCalled()
    })

    it('reads signatures still stored in the legacy { name: content } format', () => {
      mockProfile({
        mainAccount: {
          identities: [
            { mail: 'jdoe@sogo.nu', name: 'John', signatures: { work: 'a' } },
          ],
        },
      })
      renderHeader()
      expect(updateSelectedSignatureKey).toHaveBeenCalledWith({
        draftId: 'draft-1',
        key: null,
      })
    })
  })

  describe('Edit signatures', () => {
    it('opens the profile settings for an identity of the main account', () => {
      mockProfile({
        mainAccount: {
          identities: [
            {
              mail: 'jdoe@sogo.nu',
              name: 'John',
              signatures: [
                { name: 'work', content: '<p>Work</p>', isDefault: true },
              ],
            },
          ],
        },
      })
      renderHeader()
      fireEvent.click(screen.getByText('edit_signatures.string'))
      expect(mockNavigateApp).toHaveBeenCalledWith('/user_settings/profile')
    })

    it('opens the external accounts settings for an external identity', () => {
      mockProfile({
        defaultIdentity: { mail: 'gustave@ext.org' },
        user: { email: 'gustave@ext.org' },
        mainAccount: { identities: [{ mail: 'jdoe@sogo.nu', name: 'John' }] },
        externalAccounts: [
          {
            identities: [
              { mail: 'gustave@ext.org', name: 'Gustave', signatures: [] },
            ],
          },
        ],
      })
      renderHeader()
      fireEvent.click(screen.getByText('edit_signatures.string'))
      expect(mockNavigateApp).toHaveBeenCalledWith(
        '/user_settings/mail/external_accounts'
      )
    })

    it('is offered when the identity has no signature yet', () => {
      mockProfile({
        mainAccount: {
          identities: [{ mail: 'jdoe@sogo.nu', name: 'John', signatures: [] }],
        },
      })
      renderHeader()
      expect(screen.getByText('edit_signatures.string')).toBeInTheDocument()
    })

    it('is not offered on mobile, where compose covers the settings page', () => {
      mockIsMobile = true
      mockProfile({
        mainAccount: {
          identities: [
            {
              mail: 'jdoe@sogo.nu',
              name: 'John',
              signatures: [
                { name: 'work', content: '<p>Work</p>', isDefault: true },
              ],
            },
          ],
        },
      })
      renderHeader()
      expect(screen.getByText('work')).toBeInTheDocument()
      expect(
        screen.queryByText('edit_signatures.string')
      ).not.toBeInTheDocument()
    })

    it('hides the signature menu on mobile when the identity has no signature', () => {
      mockIsMobile = true
      mockProfile({
        mainAccount: {
          identities: [{ mail: 'jdoe@sogo.nu', name: 'John', signatures: [] }],
        },
      })
      renderHeader()
      expect(screen.queryByText('no_signature.string')).not.toBeInTheDocument()
    })
  })

  describe('Toggle CC / BCC', () => {
    it('should not show CC input by default', () => {
      mockProfile()
      renderHeader()
      // 2 inputs visibles : To + Subject
      expect(screen.getAllByRole('textbox')).toHaveLength(3) // from + to + subject
    })

    it('should show CC input when CC button is clicked', () => {
      mockProfile()
      renderHeader()
      fireEvent.click(screen.getByText('cc.string'))
      expect(screen.getAllByRole('textbox').length).toBeGreaterThan(3)
    })

    it('should hide CC input when CC button is clicked again', () => {
      mockProfile()
      renderHeader()
      fireEvent.click(screen.getByText('cc.string'))
      fireEvent.click(screen.getByText('cc.string'))
      expect(screen.getAllByRole('textbox')).toHaveLength(3)
    })

    it('should show BCC input when BCC button is clicked', () => {
      mockProfile()
      renderHeader()
      fireEvent.click(screen.getByText('bcc.string'))
      expect(screen.getAllByRole('textbox').length).toBeGreaterThan(3)
    })

    it('should show both CC and BCC inputs simultaneously', () => {
      mockProfile()
      renderHeader()
      fireEvent.click(screen.getByText('cc.string'))
      fireEvent.click(screen.getByText('bcc.string'))
      expect(screen.getAllByRole('textbox').length).toBeGreaterThan(4)
    })
  })
})
