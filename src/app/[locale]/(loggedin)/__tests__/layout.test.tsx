import authReducer from '@/features/auth/components/store/auth.slice'
import { configureStore } from '@reduxjs/toolkit'
import '@testing-library/jest-dom'
import { act, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import Layout from '../layout'

// Mock all imported components and hooks
const mockRouterPush = jest.fn()

jest.mock('@/components/app-header', () => {
  return function MockAppHeader() {
    return <div data-testid="app-header">App Header</div>
  }
})

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockRouterPush,
  }),
  useParams: () => ({}),
}))

jest.mock('@/features/offline/components/offline-provider', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => children,
}))

jest.mock('@/features/offline/hooks/use-compose-deep-link', () => ({
  useComposeDeepLink: jest.fn(),
}))

jest.mock('@/features/offline/prefetch/use-inbox-prefetch', () => ({
  useInboxPrefetch: jest.fn(),
}))

jest.mock('@/features/offline/hooks/use-calendar-prefetch', () => ({
  useCalendarPrefetch: jest.fn(),
}))

jest.mock('@/features/user-profile', () => ({
  useGetUserProfileQuery: jest.fn(() => ({
    data: undefined,
    isLoading: false,
    isError: false,
  })),
  useProfile: jest.fn(() => ({
    mainAccount: undefined,
    identitiesEnabled: false,
  })),
}))

jest.mock(
  '@/features/user-profile/hooks/use-apply-language-preference',
  () => ({
    resetAppliedLanguagePreference: jest.fn(),
    useApplyLanguagePreference: jest.fn(),
  })
)

jest.mock('@/components/sidebar/app-rail', () => ({
  __esModule: true,
  default: () => <nav data-testid="app-rail">App Rail</nav>,
}))

jest.mock('@/components/sidebar/app-sidebar', () => ({
  AppSidebar: () => <div data-testid="app-sidebar">App Sidebar</div>,
}))

jest.mock('@/components/ui/sidebar', () => ({
  SidebarInset: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="sidebar-inset">{children}</div>
  ),
  SidebarProvider: ({
    children,
    name,
  }: {
    children: React.ReactNode
    name?: string
  }) => (
    <div data-name={name} data-testid={`sidebar-provider-${name}`}>
      {children}
    </div>
  ),
}))

jest.mock('@/components/mobile-create-fab', () => {
  return function MockMobileCreateFab() {
    return <div data-testid="mobile-create-fab">Mobile Create FAB</div>
  }
})

jest.mock(
  '@/features/mails/components/compose/floating-compose-container',
  () => {
    return function MockFloatingComposeContainer() {
      return (
        <div data-testid="floating-compose-container">
          Floating Compose Container
        </div>
      )
    }
  }
)

jest.mock('@/features/address_books/components/contact-form-host', () => {
  return function MockContactFormHost() {
    return <div data-testid="contact-form-host">Contact Form Host</div>
  }
})

jest.mock('@/features/calendars/components/event-create-host', () => {
  return function MockEventCreateHost() {
    return <div data-testid="event-create-host">Event Create Host</div>
  }
})

jest.mock('@/features/tasks/components/task-form-host', () => {
  return function MockTaskFormHost() {
    return <div data-testid="task-form-host">Task Form Host</div>
  }
})

jest.mock(
  '@/features/address_books/components/distribution-list-form-host',
  () => {
    return function MockDistributionListFormHost() {
      return (
        <div data-testid="distribution-list-form-host">
          Distribution List Form Host
        </div>
      )
    }
  }
)

jest.mock('@/features/address_books/hooks/use-address-book-drag-end', () => ({
  useAddressBookDragEnd: jest.fn(() => jest.fn()),
}))

jest.mock('@/features/mails/hooks/use-mail-drag-end', () => ({
  useMailDragEnd: jest.fn(() => jest.fn()),
}))

jest.mock('@/features/mails/components/mail-drag-overlay', () => ({
  __esModule: true,
  default: ({
    from,
    subject,
    count,
  }: {
    from: string
    subject: string
    count: number
  }) => (
    <div data-testid="mail-drag-overlay" data-count={String(count)}>
      {from} {subject}
    </div>
  ),
}))

jest.mock('@/features/mails/components/mail-drag-session', () => ({
  __esModule: true,
  default: () => null,
}))

jest.mock('@/features/calendars/components/reminder-poller', () => ({
  __esModule: true,
  default: () => null,
}))

jest.mock('@/features/notifications', () => ({
  NotificationProvider: () => (
    <div data-testid="notification-provider">Provider</div>
  ),
  NotificationToaster: () => (
    <div data-testid="notification-toaster">Toaster</div>
  ),
}))

jest.mock('@dnd-kit/core', () => {
  const callbacks: {
    onDragEnd?: (event: unknown) => void
    onDragStart?: (event: unknown) => void
    onDragCancel?: () => void
  } = {}
  return {
    __dndCallbacks: callbacks,
    DndContext: ({
      children,
      onDragEnd,
      onDragStart,
      onDragCancel,
    }: {
      children: React.ReactNode
      onDragEnd?: (event: unknown) => void
      onDragStart?: (event: unknown) => void
      onDragCancel?: () => void
    }) => {
      callbacks.onDragEnd = onDragEnd
      callbacks.onDragStart = onDragStart
      callbacks.onDragCancel = onDragCancel
      return <div data-testid="dnd-context">{children}</div>
    },
    DragOverlay: ({ children }: { children: React.ReactNode }) => (
      <div data-testid="drag-overlay">{children}</div>
    ),
    MouseSensor: jest.fn(),
    TouchSensor: jest.fn(),
    useSensor: jest.fn(() => ({})),
    useSensors: jest.fn((...sensors: unknown[]) => sensors),
    pointerWithin: jest.fn(() => []),
    rectIntersection: jest.fn(() => []),
  }
})

jest.mock('@dnd-kit/modifiers', () => ({
  snapCenterToCursor: jest.fn(),
}))

jest.mock('lucide-react', () => ({
  Contact2: ({ className }: { className: string }) => (
    <div data-testid="contact-icon" className={className}>
      Contact Icon
    </div>
  ),
}))

jest.mock('@/lib/env-service', () => ({
  fetchEnvVars: jest.fn().mockResolvedValue({
    REACT_APP_API_BASE_URL: '/fakeApi',
    SSE_ENABLED: true,
  }),
  isUsingFakeApi: jest.fn(() => false),
}))

jest.mock('@/lib/redux/sse', () => ({
  useConnectSSEMutation: () => [jest.fn(), { isLoading: false }],
  getSSEConfigForEnvironment: jest.fn().mockResolvedValue({
    url: '/fakeApi/sse',
    reconnectInterval: 3000,
  }),
}))

// Mock ReactDOM.createPortal
jest.mock('react-dom', () => ({
  ...jest.requireActual('react-dom'),
  createPortal: (children: React.ReactNode) => (
    <div data-testid="portal">{children}</div>
  ),
}))

describe('Layout Component', () => {
  const createMockStore = (preloadedState = {}) =>
    configureStore({
      reducer: {
        auth: authReducer,
        mailCompose: (
          state = {
            openDraftIds: [],
            drafts: {},
            activeDraftId: null,
          }
        ) => state,
      },
      preloadedState,
    })

  const renderWithProvider = (
    children: React.ReactNode,
    preloadedState = {}
  ) => {
    const store = createMockStore({
      auth: {
        token: 'mock-token',
        user: { uid: 'test-user', cn: 'Test User', email: 'test@test.com' },
        rememberMe: false,
      },
      ...preloadedState,
    })

    return render(
      <Provider store={store}>
        <Layout>{children}</Layout>
      </Provider>
    )
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('should render the layout structure', () => {
    const mockChildren = <div data-testid="children-content">Test Children</div>

    renderWithProvider(mockChildren)

    expect(screen.getByTestId('notification-toaster')).toBeInTheDocument()
    expect(screen.getByTestId('notification-provider')).toBeInTheDocument()
    expect(
      screen.getByTestId('sidebar-provider-left-global-sidebar')
    ).toBeInTheDocument()
    expect(screen.getByTestId('sidebar-inset')).toBeInTheDocument()
  })

  it('should render AppHeader component', () => {
    renderWithProvider(<div>Test</div>)

    expect(screen.getByTestId('app-header')).toBeInTheDocument()
    expect(screen.getByText('App Header')).toBeInTheDocument()
  })

  it('should render AppSidebar component', () => {
    renderWithProvider(<div>Test</div>)

    expect(screen.getByTestId('app-sidebar')).toBeInTheDocument()
    expect(screen.getByText('App Sidebar')).toBeInTheDocument()
  })

  it('should render FloatingComposeContainer component', () => {
    renderWithProvider(<div>Test</div>)

    expect(screen.getByTestId('floating-compose-container')).toBeInTheDocument()
    expect(screen.getByText('Floating Compose Container')).toBeInTheDocument()
    expect(screen.getByTestId('event-create-host')).toBeInTheDocument()
    expect(screen.getByTestId('task-form-host')).toBeInTheDocument()
  })

  it('should render children content', () => {
    const mockChildren = (
      <div data-testid="children-content">Test Children Content</div>
    )

    renderWithProvider(mockChildren)

    expect(screen.getByTestId('children-content')).toBeInTheDocument()
    expect(screen.getByText('Test Children Content')).toBeInTheDocument()
  })

  it('should have correct main container classes', () => {
    renderWithProvider(<div>Test</div>)

    const mainContainer = screen
      .getByTestId('sidebar-inset')
      .querySelector('main[class*="border-y"]')
    expect(mainContainer).toHaveClass('border-y')
    expect(mainContainer).toHaveClass('overflow-hidden')
  })

  it('should not focus the main container on click, which stops the keyboard scroll', () => {
    renderWithProvider(<div>Test</div>)

    expect(screen.getByRole('main')).not.toHaveAttribute('tabindex')
  })

  it('should wrap content in DndContext', () => {
    renderWithProvider(<div>Test</div>)

    expect(screen.getByTestId('dnd-context')).toBeInTheDocument()
  })

  it('should render an empty DragOverlay while idle', () => {
    renderWithProvider(<div>Test</div>)

    expect(screen.getByTestId('drag-overlay')).toBeInTheDocument()
    expect(screen.queryByTestId('contact-icon')).not.toBeInTheDocument()
    expect(screen.queryByTestId('mail-drag-overlay')).not.toBeInTheDocument()
  })

  it('should render portal for DragOverlay', () => {
    renderWithProvider(<div>Test</div>)

    expect(screen.getByTestId('portal')).toBeInTheDocument()
  })

  it('shows a mail overlay after a mail drag starts', () => {
    renderWithProvider(<div>Test</div>)
    const { __dndCallbacks } = require('@dnd-kit/core')

    act(() => {
      __dndCallbacks.onDragStart?.({
        active: {
          data: {
            current: {
              type: 'mail',
              mailId: '1',
              accountId: '0',
              folder: 'INBOX',
              subject: 'Hello',
              from: 'Ada',
              count: 1,
            },
          },
        },
      })
    })

    expect(screen.getByTestId('mail-drag-overlay')).toBeInTheDocument()
    expect(screen.getByText('Ada Hello')).toBeInTheDocument()
  })

  it('dispatches mail then address-book handlers on drag end', () => {
    const mockMailEnd = jest.fn()
    const mockAbEnd = jest.fn()
    const {
      useMailDragEnd,
    } = require('@/features/mails/hooks/use-mail-drag-end')
    const {
      useAddressBookDragEnd,
    } = require('@/features/address_books/hooks/use-address-book-drag-end')
    useMailDragEnd.mockReturnValue(mockMailEnd)
    useAddressBookDragEnd.mockReturnValue(mockAbEnd)

    renderWithProvider(<div>Test</div>)
    const { __dndCallbacks } = require('@dnd-kit/core')
    const event = {
      active: { data: { current: { type: 'mail' } } },
      over: null,
    }

    act(() => {
      __dndCallbacks.onDragEnd?.(event)
    })

    expect(mockMailEnd).toHaveBeenCalledWith(event)
    expect(mockAbEnd).toHaveBeenCalledWith(event)
  })

  it('should setup drag and drop sensors', () => {
    const { useSensor, useSensors } = require('@dnd-kit/core')

    renderWithProvider(<div>Test</div>)

    expect(useSensor).toHaveBeenCalled()
    expect(useSensors).toHaveBeenCalled()
  })

  it('should establish SSE connection on mount', async () => {
    renderWithProvider(<div>Test</div>)

    // The component should render without errors
    // The SSE connection happens in useEffect
    await waitFor(() => {
      expect(
        screen.getByTestId('sidebar-provider-left-global-sidebar')
      ).toBeInTheDocument()
    })
  })

  it('should use environment-based SSE configuration', async () => {
    const { getSSEConfigForEnvironment } = require('@/lib/redux/sse')

    renderWithProvider(<div>Test</div>)

    await waitFor(() => {
      expect(
        screen.getByTestId('sidebar-provider-left-global-sidebar')
      ).toBeInTheDocument()
    })

    await waitFor(() => {
      expect(getSSEConfigForEnvironment).toHaveBeenCalled()
    })
  })

  describe('Responsive Layout', () => {
    it('should have proper flex container structure', () => {
      renderWithProvider(<div>Test</div>)

      const provider = screen.getByTestId(
        'sidebar-provider-left-global-sidebar'
      )
      expect(provider).toBeInTheDocument()
    })

    it('should maintain proper height calculation for content area', () => {
      renderWithProvider(<div>Test</div>)

      const contentArea = screen
        .getByTestId('sidebar-inset')
        .querySelector('main[class*="border-y"]')
      expect(contentArea).toBeInTheDocument()
    })
  })

  describe('Component Hierarchy', () => {
    it('should render components in correct order', () => {
      const { container } = renderWithProvider(<div>Test</div>)

      const elements = container.querySelectorAll('[data-testid]')
      const testIds = Array.from(elements).map((el) =>
        el.getAttribute('data-testid')
      )

      expect(testIds).toContain('notification-toaster')
      expect(testIds).toContain('notification-provider')
      expect(testIds).toContain('sidebar-provider-left-global-sidebar')
      expect(testIds).toContain('app-header')
    })

    it('should render the module rail right before the sidebar', () => {
      renderWithProvider(<div>Test</div>)

      const rail = screen.getByTestId('app-rail')
      expect(rail.nextElementSibling).toBe(screen.getByTestId('app-sidebar'))
    })

    it('should wrap DragOverlay in portal', () => {
      renderWithProvider(<div>Test</div>)

      const portal = screen.getByTestId('portal')
      const dragOverlay = portal.querySelector('[data-testid="drag-overlay"]')

      expect(dragOverlay).toBeInTheDocument()
    })
  })

  describe('DragOverlay Styling', () => {
    it('shows the contact overlay for a non-mail drag', () => {
      renderWithProvider(<div>Test</div>)
      const { __dndCallbacks } = require('@dnd-kit/core')

      act(() => {
        __dndCallbacks.onDragStart?.({
          active: {
            data: { current: { type: 'contact', contactId: 'c1' } },
          },
        })
      })

      expect(screen.getByTestId('contact-icon')).toHaveClass(
        'h-7',
        'w-7',
        'text-muted-foreground'
      )
    })
  })

  describe('Children Rendering', () => {
    it('should render multiple children elements', () => {
      const children = (
        <>
          <div data-testid="child-1">Child 1</div>
          <div data-testid="child-2">Child 2</div>
        </>
      )

      renderWithProvider(children)

      expect(screen.getByTestId('child-1')).toBeInTheDocument()
      expect(screen.getByTestId('child-2')).toBeInTheDocument()
    })

    it('should handle fragment children', () => {
      const children = (
        <>
          <div>Fragment Child 1</div>
          <div>Fragment Child 2</div>
        </>
      )

      renderWithProvider(children)

      expect(screen.getByText('Fragment Child 1')).toBeInTheDocument()
      expect(screen.getByText('Fragment Child 2')).toBeInTheDocument()
    })
  })
})
