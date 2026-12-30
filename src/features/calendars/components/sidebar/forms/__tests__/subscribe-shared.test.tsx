import type { SharedSubscribeUser } from '@/components/shared-subscribe/types'
import type { SharedCalendar } from '@/features/calendars/calendars-types'
import { DEFAULT_CALENDAR_COLOR } from '@/features/calendars/calendars-types'
import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import SubscribeSharedCalendar from '../subscribe-shared'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key} ${JSON.stringify(values)}` : key,
}))

const mockDirectoryUsers = jest.fn()
const mockOwnerCalendarsQuery = jest.fn()
const mockSubscribe = jest.fn()
const mockUnwrap = jest.fn()

jest.mock('@/features/calendars/store/calendars-api', () => ({
  useGetSharedCalendarsByOwnerQuery: (...args: unknown[]) =>
    mockOwnerCalendarsQuery(...args),
  useUpdateSharedCalendarSubscriptionMutation: () => [mockSubscribe],
}))

jest.mock('@/components/shared-subscribe/use-directory-users', () => ({
  useDirectoryUsers: (...args: unknown[]) => mockDirectoryUsers(...args),
}))

jest.mock('@/components/ui/sidebar', () => {
  const ReactActual = jest.requireActual<typeof import('react')>('react')
  return {
    SidebarGroupAction: ReactActual.forwardRef<
      HTMLButtonElement,
      React.ButtonHTMLAttributes<HTMLButtonElement>
    >(function MockSidebarGroupAction(props, ref) {
      return <button ref={ref} type="button" {...props} />
    }),
  }
})

const OWNER = 'sogo-tests1@example.org'

const USERS: SharedSubscribeUser[] = [
  { owner: OWNER, email: OWNER, name: 'Sogo test1' },
]

const CALENDARS: SharedCalendar[] = [
  {
    key: 'cal-1',
    name: 'Team',
    description: null,
    color: '#813d9c',
    owner: OWNER,
    subscribed: true,
  },
  // No key and no color: falls back to the id and the default color.
  {
    id: 'cal-2',
    name: 'Holidays',
    description: null,
    owner: OWNER,
    subscribed: false,
  },
]

const openDialog = async () => {
  const user = userEvent.setup()
  render(<SubscribeSharedCalendar />)
  await user.click(
    screen.getByRole('button', { name: 'shared_subscribe.add_title.string' })
  )
  await user.type(
    screen.getByLabelText('shared_subscribe.search_label.string'),
    'sogo'
  )
  await screen.findByText('Sogo test1')
  return user
}

describe('SubscribeSharedCalendar', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUnwrap.mockResolvedValue(undefined)
    mockSubscribe.mockReturnValue({ unwrap: mockUnwrap })
    mockDirectoryUsers.mockImplementation((search: string, skip: boolean) => ({
      users: !skip && search.length >= 2 ? USERS : [],
      isFetching: false,
      isError: false,
      minLength: 2,
    }))
    mockOwnerCalendarsQuery.mockReturnValue({
      data: CALENDARS,
      isError: false,
    })
  })

  it('searches the people of the directory with the calendar labels', async () => {
    await openDialog()

    expect(mockDirectoryUsers).toHaveBeenLastCalledWith('sogo', false)
    expect(
      screen.getByText('shared_subscribe.description.string')
    ).toBeInTheDocument()
    expect(screen.getByText('Sogo test1')).toBeInTheDocument()
  })

  it("shows the owner's calendars with their color", async () => {
    const user = await openDialog()
    await user.click(screen.getByRole('button', { name: /Sogo test1/ }))

    expect(mockOwnerCalendarsQuery).toHaveBeenCalledWith(OWNER)
    const colorDot = (name: string) =>
      screen.getByText(name).closest('li')?.querySelector('span[aria-hidden]')
    expect(colorDot('Team')).toHaveStyle({ backgroundColor: '#813d9c' })
    expect(colorDot('Holidays')).toHaveStyle({
      backgroundColor: DEFAULT_CALENDAR_COLOR,
    })
    expect(
      screen.getByRole('button', { name: 'shared_subscribe.subscribed.string' })
    ).toBeDisabled()
  })

  it('subscribes with the calendar key, or its id without one', async () => {
    const user = await openDialog()
    await user.click(screen.getByRole('button', { name: /Sogo test1/ }))
    await user.click(
      screen.getByRole('button', { name: 'shared_subscribe.subscribe.string' })
    )

    expect(mockSubscribe).toHaveBeenCalledWith({
      key: 'cal-2',
      subscribe: true,
    })
    expect(mockUnwrap).toHaveBeenCalled()
  })
})
