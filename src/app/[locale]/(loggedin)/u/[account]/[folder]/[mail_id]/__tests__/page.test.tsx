import authReducer from '@/features/auth/components/store/auth.slice'
import mailNavigationReducer from '@/features/mails/store/mail-navigation-slice'
import mailSearchReducer from '@/features/mails/store/mail-search-slice'
import { apiSlice } from '@/lib/redux/api/api-slice'
import { configureStore } from '@reduxjs/toolkit'
import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import MailPage from '../page'

const createTestStore = (preloadedState: Record<string, unknown> = {}) =>
  configureStore({
    reducer: {
      auth: authReducer,
      mailNavigation: mailNavigationReducer,
      mailSearch: mailSearchReducer,
      [apiSlice.reducerPath]: apiSlice.reducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(apiSlice.middleware),
    preloadedState: {
      auth: {
        token: null,
        user: {
          uid: 'test',
          cn: 'Test User',
          email: 'test@example.com',
        },
        rememberMe: false,
      },
      ...preloadedState,
    },
  })

// Mock des hooks Next.js
jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useParams: jest.fn(() => ({
    account: 'test@example.com',
    folder: 'inbox',
    mail_id: '123',
  })),
}))

const mockPush = jest.fn()
jest.mock('@/lib/i18n/navigation', () => ({
  usePathname: jest.fn(),
  useRouter: jest.fn(() => ({
    push: mockPush,
  })),
}))

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => (key: string) => key),
  useLocale: () => 'en',
}))

// Mock du hook useIsMobile
jest.mock('@/hooks/use-mobile', () => ({
  useIsMobile: jest.fn(() => false),
}))

// Mock de l'API mails
jest.mock('@/features/mails/store/mails-api', () => ({
  useGetMailQuery: jest.fn(),
}))

// Mock du hook des actions de réponse/transfert
jest.mock('@/features/mails/hooks/use-mail-reply-actions', () => ({
  useMailReplyActions: jest.fn(() => ({
    rightActions: [],
    handleMailAction: jest.fn(),
  })),
}))

jest.mock('@/features/mails/hooks/use-mail-invitation', () => ({
  useMailInvitation: jest.fn(() => ({ kind: 'none' })),
}))

jest.mock('@/features/mails/components/mail/mail-invitation-widget', () =>
  jest.fn(() => <div data-testid="mail-invitation-widget">Invitation</div>)
)

// Mock des composants
jest.mock('@/features/mails/components/mail/mail-action-bar', () =>
  jest.fn(() => <div data-testid="mail-actions-bar">Mail Actions Bar</div>)
)

jest.mock('@/features/mails/components/mail/mail-detail-action-bar', () =>
  jest.fn(() => (
    <div data-testid="mail-detail-action-bar">Mail Detail Actions</div>
  ))
)

jest.mock('@/features/mails/components/mail/mail-content', () =>
  jest.fn(() => <div data-testid="mail-content">Mail Content</div>)
)

jest.mock('@/features/mails/components/mail/mail-header', () =>
  jest.fn(() => <div data-testid="mail-header">Mail Header</div>)
)

jest.mock('@/features/mails/components/mail/mail-header-mobile', () =>
  jest.fn(() => <div data-testid="mail-header-mobile">Mail Header Mobile</div>)
)

jest.mock('@/features/mails/components/mail/mail-return-button', () => ({
  MailReturnButton: jest.fn(() => (
    <div data-testid="mail-return-button">Return Button</div>
  )),
}))

jest.mock('@/features/mails/components/mail/mail-subject', () =>
  jest.fn(() => <div data-testid="mail-subject">Mail Subject</div>)
)

jest.mock('@/features/mails/components/skeletons/mail-detail-skeleton', () =>
  jest.fn(() => <div data-testid="mail-skeleton">Loading...</div>)
)

const mockUseOfflineMailBody = jest.fn()
const mockForgetMail = jest.fn(async () => undefined)

jest.mock('@/features/offline/hooks/use-offline-mail-body', () => ({
  useOfflineMailBody: (args: unknown) => mockUseOfflineMailBody(args),
}))

jest.mock('@/features/offline/hooks/use-mail-cache', () => ({
  useMailCache: () => ({
    cacheBody: jest.fn(async () => undefined),
    forgetMail: mockForgetMail,
  }),
}))

jest.mock('@/features/offline/components/cached-data-indicator', () =>
  jest.fn(() => <div data-testid="cached-indicator" />)
)

jest.mock('@/features/mails/components/mail/mail-detail-error', () => ({
  MailDetailError: jest.fn(() => (
    <div data-testid="mail-detail-error">Error</div>
  )),
}))

describe('MailPage', () => {
  const mockMailData = {
    id: '123',
    from: 'sender@example.com',
    to: ['recipient@example.com'],
    cc: ['cc@example.com'],
    subject: 'Test Subject',
    body: '<p>Test Body</p>',
    date: new Date().toISOString(),
    isMailingList: false,
    attachments: [],
    seen: true,
    flags: [],
  }

  beforeEach(() => {
    jest.clearAllMocks()
    mockUseOfflineMailBody.mockImplementation(({ active }) =>
      active
        ? { data: cachedMail, isLoading: false, cachedAt: 1_000 }
        : { data: null, isLoading: false, cachedAt: null }
    )
  })

  const cachedMail = {
    id: '123',
    from: 'sender@example.com',
    to: ['recipient@example.com'],
    cc: [],
    subject: 'Cached Subject',
    body: '<p>Cached</p>',
    date: new Date().toISOString(),
    isMailingList: false,
    attachments: [],
    seen: true,
    flags: [],
  }

  it.each([404, 403])(
    'does not show the cached copy when the server answers %s',
    (status) => {
      const { useGetMailQuery } = require('@/features/mails/store/mails-api')
      useGetMailQuery.mockReturnValue({
        data: undefined,
        isLoading: false,
        isError: true,
        error: { status },
      })

      render(
        <Provider store={createTestStore()}>
          <MailPage />
        </Provider>
      )
      expect(screen.getByTestId('mail-detail-error')).toBeInTheDocument()
      expect(screen.queryByTestId('cached-indicator')).not.toBeInTheDocument()
      if (status === 404) {
        expect(mockForgetMail).toHaveBeenCalled()
      } else {
        expect(mockForgetMail).not.toHaveBeenCalled()
      }
    }
  )

  it('shows the cached copy with its indicator on a network error', () => {
    const { useGetMailQuery } = require('@/features/mails/store/mails-api')
    useGetMailQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { status: 'FETCH_ERROR' },
    })

    render(
      <Provider store={createTestStore()}>
        <MailPage />
      </Provider>
    )
    expect(screen.getByTestId('cached-indicator')).toBeInTheDocument()
    expect(screen.queryByTestId('mail-detail-error')).not.toBeInTheDocument()
  })

  it('should render skeleton when loading', () => {
    const { useGetMailQuery } = require('@/features/mails/store/mails-api')
    useGetMailQuery.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
    })

    render(
      <Provider store={createTestStore()}>
        <MailPage />
      </Provider>
    )
    expect(screen.getByTestId('mail-skeleton')).toBeInTheDocument()
  })

  it('should render an error state when error occurs', () => {
    const { useGetMailQuery } = require('@/features/mails/store/mails-api')
    useGetMailQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
    })

    render(
      <Provider store={createTestStore()}>
        <MailPage />
      </Provider>
    )
    expect(screen.getByTestId('mail-detail-error')).toBeInTheDocument()
  })

  it('should render mail content when data is loaded (desktop)', () => {
    const { useGetMailQuery } = require('@/features/mails/store/mails-api')
    const { useIsMobile } = require('@/hooks/use-mobile')

    useGetMailQuery.mockReturnValue({
      data: mockMailData,
      isLoading: false,
      isError: false,
    })
    useIsMobile.mockReturnValue(false)

    render(
      <Provider store={createTestStore()}>
        <MailPage />
      </Provider>
    )

    expect(screen.getByTestId('mail-return-button')).toBeInTheDocument()
    expect(screen.getByTestId('mail-subject')).toBeInTheDocument()
    expect(screen.getByTestId('mail-header')).toBeInTheDocument()
    expect(screen.getByTestId('mail-content')).toBeInTheDocument()
  })

  it('passes the opened mail (and its rights) to the action bar', () => {
    const { useGetMailQuery } = require('@/features/mails/store/mails-api')
    const MailDetailActionBar = require('@/features/mails/components/mail/mail-detail-action-bar')

    useGetMailQuery.mockReturnValue({
      data: mockMailData,
      isLoading: false,
      isError: false,
    })

    render(
      <Provider store={createTestStore()}>
        <MailPage />
      </Provider>
    )

    expect(MailDetailActionBar).toHaveBeenCalledWith(
      expect.objectContaining({ mail: mockMailData }),
      undefined
    )
  })

  it('should render mobile header when on mobile', () => {
    const { useGetMailQuery } = require('@/features/mails/store/mails-api')
    const { useIsMobile } = require('@/hooks/use-mobile')

    useGetMailQuery.mockReturnValue({
      data: mockMailData,
      isLoading: false,
      isError: false,
    })
    useIsMobile.mockReturnValue(true)

    render(
      <Provider store={createTestStore()}>
        <MailPage />
      </Provider>
    )

    expect(screen.getByTestId('mail-header-mobile')).toBeInTheDocument()
    expect(screen.queryByTestId('mail-header')).not.toBeInTheDocument()
  })

  it('should render an error state when data is null', () => {
    const { useGetMailQuery } = require('@/features/mails/store/mails-api')
    useGetMailQuery.mockReturnValue({
      data: null,
      isLoading: false,
      isError: false,
    })

    render(
      <Provider store={createTestStore()}>
        <MailPage />
      </Provider>
    )
    expect(screen.getByTestId('mail-detail-error')).toBeInTheDocument()
  })

  it('should parse email contacts correctly', () => {
    const { useGetMailQuery } = require('@/features/mails/store/mails-api')
    useGetMailQuery.mockReturnValue({
      data: mockMailData,
      isLoading: false,
      isError: false,
    })

    render(
      <Provider store={createTestStore()}>
        <MailPage />
      </Provider>
    )
    expect(screen.getByTestId('mail-content')).toBeInTheDocument()
  })

  it('should render invitation widget when mail has calendar event', () => {
    const { useGetMailQuery } = require('@/features/mails/store/mails-api')
    const {
      useMailInvitation,
    } = require('@/features/mails/hooks/use-mail-invitation')

    useGetMailQuery.mockReturnValue({
      data: { ...mockMailData, mail_type: ['event'] },
      isLoading: false,
      isError: false,
    })
    useMailInvitation.mockReturnValue({
      kind: 'invitation',
      parsed: {
        method: 'REQUEST',
        uid: 'uid@test.org',
        summary: 'Demo',
        dtStart: '2026-07-15T10:00:00.000Z',
        allDay: false,
      },
      eventKey: 'evt-1',
      canRsvp: true,
      event: {
        id: 'evt-1',
        calendar_id: 'cal-1',
        title: 'Demo',
        all_day: false,
      },
    })

    render(
      <Provider store={createTestStore()}>
        <MailPage />
      </Provider>
    )
    expect(screen.getByTestId('mail-invitation-widget')).toBeInTheDocument()
  })
})
