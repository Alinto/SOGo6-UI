import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { SlotInfo } from 'react-big-calendar'
import SlotCreate from '../slot-create'

const mockCreate = jest.fn((_arg: unknown) => ({
  unwrap: () => Promise.resolve({}),
}))

jest.mock('@/features/calendars', () => ({
  useCreateCalendarEventMutation: () => [mockCreate, { isLoading: false }],
}))

jest.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: () => (key: string) => key,
}))

jest.mock('@/hooks/useMediaQuery', () => ({ useIsMobile: () => false }))

jest.mock('../event-form-lazy', () => ({
  LazyEventForm: ({ initialTitle }: { initialTitle?: string }) => (
    <div data-testid="full-form">{initialTitle}</div>
  ),
}))

const slot = {
  start: new Date(2026, 11, 23, 12),
  end: new Date(2026, 11, 23, 13),
  slots: [],
  action: 'click',
  box: { x: 1, y: 1, clientX: 10, clientY: 10 },
} as unknown as SlotInfo

const setup = () => {
  const onClose = jest.fn()
  render(
    <SlotCreate
      selectedSlot={slot}
      calendarKey="p"
      calendars={[{ key: 'p', name: 'Personal', description: null }]}
      // America/New_York is UTC-5 in December.
      timeZone="America/New_York"
      onSlotChange={jest.fn()}
      onClose={onClose}
    />
  )
  return { onClose, user: userEvent.setup() }
}

const titleField = () =>
  screen.getByRole('textbox', { name: 'eventForm.title.label.string' })

describe('SlotCreate', () => {
  beforeEach(() => jest.clearAllMocks())

  it('creates the event in the timezone of the grid', async () => {
    const { user, onClose } = setup()
    await user.type(titleField(), 'Lunch{Enter}')

    expect(mockCreate).toHaveBeenCalledWith({
      calendarKey: 'p',
      body: expect.objectContaining({
        title: 'Lunch',
        date_start: '2026-12-23T17:00:00.000Z',
        date_end: '2026-12-23T18:00:00.000Z',
        timezone: 'America/New_York',
      }),
    })
    await waitFor(() => expect(onClose).toHaveBeenCalled())
  })

  it('asks for a title instead of saving without one', async () => {
    const { user } = setup()
    await user.click(
      screen.getByRole('button', { name: 'quickCreate.save.string' })
    )

    expect(mockCreate).not.toHaveBeenCalled()
    expect(titleField()).toHaveAccessibleDescription(
      'eventForm.errors.title_required.string'
    )
  })

  it('closes at once when nothing was typed', async () => {
    const { user, onClose } = setup()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })

  it('asks before losing a typed title', async () => {
    const { user, onClose } = setup()
    await user.type(titleField(), 'Lunch')
    await user.keyboard('{Escape}')

    expect(onClose).not.toHaveBeenCalled()
    await user.click(
      screen.getByRole('button', { name: 'discard.confirm.string' })
    )
    expect(onClose).toHaveBeenCalled()
  })

  it('keeps the title when opening the full form', async () => {
    const { user } = setup()
    await user.type(titleField(), 'Lunch')
    await user.click(
      screen.getByRole('button', { name: 'quickCreate.moreOptions.string' })
    )
    expect(await screen.findByTestId('full-form')).toHaveTextContent('Lunch')
  })
})
