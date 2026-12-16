import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import VisualizationPage from '../page'

jest.mock('@/features/mails/store/mails-api', () => ({
  useGetMailQuery: jest.fn(() => ({
    data: undefined,
    isLoading: false,
    isError: false,
  })),
}))

jest.mock('@/features/mails/hooks/use-current-folder', () => ({
  useCurrentFolder: jest.fn(() => ({ folderType: 'INBOX' })),
}))

jest.mock('@/features/mails/hooks/use-mail-detail-folder-actions', () => ({
  useMailDetailFolderActions: jest.fn(() => ({
    folderSpecificActions: [],
    handleFolderSpecificAction: jest.fn(),
  })),
}))

const mockGoPrev = jest.fn()
const mockGoNext = jest.fn()
const mockPush = jest.fn()

jest.mock('@/features/mails/hooks/use-mail-detail-navigation', () => ({
  useMailDetailNavigation: jest.fn(() => ({
    returnToListUrl: null,
    canGoPrev: true,
    canGoNext: true,
    goPrev: mockGoPrev,
    goNext: mockGoNext,
  })),
}))

jest.mock('@/features/mails/hooks/use-print-mail', () => ({
  usePrintMail: jest.fn(() => ({
    handlePrint: jest.fn(),
    isPrintDisabled: false,
  })),
}))

jest.mock('@/features/mails/hooks/use-mail-reply-actions', () => ({
  useMailReplyActions: jest.fn(() => ({
    rightActions: [],
    handleMailAction: jest.fn(),
  })),
}))

jest.mock('@/features/mails/components/mail/mail-return-button', () => ({
  MailReturnButton: ({ folderPath }: { folderPath: string }) => (
    <button data-testid="mail-return-button">{folderPath}</button>
  ),
}))

jest.mock('@/features/mails/components/mail/mail-action-bar', () => ({
  __esModule: true,
  default: ({ actions, onAction }: any) => (
    <div data-testid="mail-actions-bar">
      {actions?.length ?? 0} actions
      {actions?.map((action: any, idx: number) => (
        <button
          key={action.id ?? idx}
          data-testid={`action-${action.id}`}
          disabled={action.disabled}
          onClick={() => onAction?.(idx, action)}
        />
      ))}
    </div>
  ),
}))

jest.mock('@/features/mails/components/mail/mail-detail-action-bar', () => ({
  __esModule: true,
  default: () => <div data-testid="mail-detail-action-bar" />,
}))

jest.mock('@/features/mails/components/mail/mail-subject', () => ({
  __esModule: true,
  default: ({ subject }: any) => <h1 data-testid="mail-subject">{subject}</h1>,
}))

jest.mock('@/features/mails/components/mail/mail-header', () => ({
  __esModule: true,
  default: () => <div data-testid="mail-header" />,
}))

jest.mock('@/features/mails/components/mail/mail-header-mobile', () => ({
  __esModule: true,
  default: () => <div data-testid="mail-header-mobile" />,
}))

jest.mock('@/features/mails/components/mail/mail-content', () => ({
  __esModule: true,
  default: () => <div data-testid="mail-content" />,
}))

jest.mock('@/features/mails/components/skeletons/mail-detail-skeleton', () => ({
  __esModule: true,
  default: () => <div data-testid="mail-detail-skeleton">Loading...</div>,
}))

jest.mock('@/features/mails/components/mail/mail-detail-error', () => ({
  MailDetailError: () => <div data-testid="mail-detail-error">Error</div>,
}))

jest.mock('@/hooks/use-mobile', () => ({
  useIsMobile: jest.fn(() => false),
}))

jest.mock('@/lib/i18n/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}))

jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useParams: jest.fn(() => ({
    account: '0',
    folder: 'INBOX',
    mail_id: '34',
  })),
}))

describe('VisualizationPage', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    const { useGetMailQuery } = require('@/features/mails/store/mails-api')
    const { useParams } = require('next/navigation')
    useParams.mockReturnValue({ account: '0', folder: 'INBOX', mail_id: '34' })
    const {
      useMailDetailNavigation,
    } = require('@/features/mails/hooks/use-mail-detail-navigation')
    useMailDetailNavigation.mockReturnValue({
      returnToListUrl: null,
      canGoPrev: true,
      canGoNext: true,
      goPrev: mockGoPrev,
      goNext: mockGoNext,
    })
    useGetMailQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
    })
  })

  describe('basic rendering', () => {
    it('returns null when mail_id is missing', () => {
      const { useParams } = require('next/navigation')
      useParams.mockReturnValue({
        account: '0',
        folder: 'INBOX',
        mail_id: undefined,
      })
      const { container } = render(<VisualizationPage />)
      expect(container.firstChild).toBeNull()
    })

    it('renders skeleton when loading', () => {
      const { useGetMailQuery } = require('@/features/mails/store/mails-api')
      useGetMailQuery.mockReturnValue({
        data: undefined,
        isLoading: true,
        isError: false,
      })
      render(<VisualizationPage />)
      expect(screen.getByTestId('mail-detail-skeleton')).toBeInTheDocument()
    })

    it('renders an error state when error or no data', () => {
      const { useGetMailQuery } = require('@/features/mails/store/mails-api')
      useGetMailQuery.mockReturnValue({
        data: undefined,
        isLoading: false,
        isError: true,
      })
      render(<VisualizationPage />)
      expect(screen.getByTestId('mail-detail-error')).toBeInTheDocument()
    })

    it('renders mail content when data is available', () => {
      const { useGetMailQuery } = require('@/features/mails/store/mails-api')
      useGetMailQuery.mockReturnValue({
        data: {
          from: { name: 'Sender', email: 'sender@example.com' },
          to: [{ name: 'To', email: 'to@example.com' }],
          cc: [],
          date: '2024-01-01',
          subject: 'Test Subject',
          body: '',
          attachments: [],
          isMailingList: false,
        },
        isLoading: false,
        isError: false,
      })
      render(<VisualizationPage />)
      expect(screen.getByTestId('mail-return-button')).toBeInTheDocument()
      expect(screen.getByTestId('mail-subject')).toHaveTextContent(
        'Test Subject'
      )
      expect(screen.getByTestId('mail-header')).toBeInTheDocument()
      expect(screen.getByTestId('mail-content')).toBeInTheDocument()
    })
  })

  describe('integration', () => {
    it('renders desktop actions bar when not mobile', () => {
      const { useGetMailQuery } = require('@/features/mails/store/mails-api')
      useGetMailQuery.mockReturnValue({
        data: {
          from: { name: 'Sender', email: 'sender@example.com' },
          to: [{ name: 'To', email: 'to@example.com' }],
          cc: [],
          date: '2024-01-01',
          subject: 'Test',
          body: '',
          attachments: [],
          isMailingList: false,
        },
        isLoading: false,
        isError: false,
      })
      render(<VisualizationPage />)
      const actionsBars = screen.getAllByTestId('mail-actions-bar')
      expect(actionsBars.length).toBeGreaterThan(0)
    })
  })

  describe('previous / next navigation (list order, not UID arithmetic)', () => {
    const mailData = {
      from: { name: 'Sender', email: 'sender@example.com' },
      to: [{ name: 'To', email: 'to@example.com' }],
      cc: [],
      date: '2024-01-01',
      subject: 'Test',
      body: '',
      attachments: [],
      isMailingList: false,
    }

    beforeEach(() => {
      const { useGetMailQuery } = require('@/features/mails/store/mails-api')
      useGetMailQuery.mockReturnValue({
        data: mailData,
        isLoading: false,
        isError: false,
      })
    })

    it('goes to the next mail of the list through the navigation hook', () => {
      render(<VisualizationPage />)
      fireEvent.click(screen.getByTestId('action-go-next'))
      expect(mockGoNext).toHaveBeenCalledTimes(1)
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('goes to the previous mail of the list through the navigation hook', () => {
      render(<VisualizationPage />)
      fireEvent.click(screen.getByTestId('action-go-back'))
      expect(mockGoPrev).toHaveBeenCalledTimes(1)
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('disables previous / next at the edges of the list', () => {
      const {
        useMailDetailNavigation,
      } = require('@/features/mails/hooks/use-mail-detail-navigation')
      useMailDetailNavigation.mockReturnValue({
        returnToListUrl: null,
        canGoPrev: false,
        canGoNext: false,
        goPrev: mockGoPrev,
        goNext: mockGoNext,
      })
      render(<VisualizationPage />)
      expect(screen.getByTestId('action-go-back')).toBeDisabled()
      expect(screen.getByTestId('action-go-next')).toBeDisabled()
    })
  })
})
