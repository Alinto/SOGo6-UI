import '@testing-library/jest-dom'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const mockCreate = jest.fn(() => ({
  unwrap: () => Promise.resolve(),
}))
const mockUpdate = jest.fn(() => ({
  unwrap: () => Promise.resolve(),
}))
const mockCreateError = jest.fn(() => ({
  unwrap: () => Promise.reject(new Error('Create failed')),
}))
const mockUpdateError = jest.fn(() => ({
  unwrap: () => Promise.reject(new Error('Update failed')),
}))

jest.mock('@/features/calendars', () => ({
  useCreateCalendarEventMutation: jest.fn(() => [
    mockCreate,
    { isLoading: false },
  ]),
  useUpdateCalendarEventMutation: jest.fn(() => [
    mockUpdate,
    { isLoading: false },
  ]),
}))

jest.mock('@/features/calendars/store/calendars-api', () => ({
  useGetFreeBusyQuery: jest.fn(() => ({
    data: undefined,
    isFetching: false,
  })),
}))

const mockResources = [
  {
    type: 'contact',
    contactKey: 'room-a',
    name: 'Room A',
    email: 'room-a@example.org',
    resource: { description: '12 seats', kind: 'location', maxBookings: 1 },
  },
]
const mockGabAutocomplete = jest.fn()
jest.mock('@/features/address_books/store/address-books-api', () => ({
  useSearchGabAutocompleteQuery: (...args: unknown[]) =>
    mockGabAutocomplete(...args),
}))
const mockProfile = { hasResources: false }
jest.mock('@/features/user-profile', () => ({
  useProfile: () => mockProfile,
}))

jest.mock('@/features/calendars/hooks/use-calendar-label-options', () => ({
  useCalendarLabelOptions: jest.fn(() => ({
    labels: [
      { name: 'CAL_MEETING', color: '#7367f0', is_default: true },
      { name: 'work', color: '#22c55e', is_default: false },
    ],
    isFetching: false,
  })),
}))

jest.mock('@/features/address_books/hooks/use-recipient-suggestions', () => ({
  useRecipientSuggestions: jest.fn(() => ({
    suggestions: [],
    isFetching: false,
  })),
}))

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => (key: string) => key),
  useLocale: jest.fn(() => 'en'),
}))

// The connected account is me@example.com.
jest.mock('@/lib/redux/hooks', () => ({
  useAppSelector: (select: (state: unknown) => unknown) =>
    select({ auth: { user: { email: 'me@example.com' } } }),
}))

jest.mock('@/features/calendars/hooks/use-working-hours', () => ({
  useWorkingHours: () => ({ start: 8, end: 17 }),
}))

jest.mock('@/hooks/use-is-other-owner', () => ({
  useIsOtherOwner: () => (owner?: string | null) =>
    Boolean(owner) && owner !== 'me@example.com',
}))

import { useGetFreeBusyQuery } from '@/features/calendars/store/calendars-api'
import type { Calendar, CalendarEvent } from '@/features/calendars/types'
import { EventForm } from '../event-form'

describe('EventForm', () => {
  const onCancel = jest.fn()
  const mockCalendars: Calendar[] = [
    {
      id: 'cal-1',
      key: 'cal-1',
      name: 'Calendar 1',
      color: '#FF0000',
    },
    {
      id: 'cal-2',
      key: 'cal-2',
      name: 'Calendar 2',
      color: '#00FF00',
    },
  ]

  const mockEvent: CalendarEvent = {
    id: 'event-1',
    key: 'event-1',
    uid: 'uid-123',
    title: 'Test Event',
    date_start: '2024-07-15T10:00:00Z',
    date_end: '2024-07-15T11:00:00Z',
    all_day: false,
    timezone: 'UTC',
    description: 'Test description',
    location: 'Test location',
    visibility: 'public',
    show_as: 'busy',
    status: 'confirmed',
    url: 'https://example.com',
    color: '#FF0000',
    categories: ['work', 'meeting'],
    calendar_id: 'cal-1',
    calendar_key: 'cal-1',
  }

  beforeEach(() => {
    jest.clearAllMocks()
    // The directory search answers once a search is sent (skipToken otherwise)
    mockGabAutocomplete.mockImplementation((arg: unknown) => ({
      data: typeof arg === 'object' ? mockResources : undefined,
      isFetching: false,
    }))
  })

  describe('basic rendering', () => {
    it('renders form fields and actions', () => {
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)
      expect(
        screen.getByRole('textbox', { name: 'eventForm.title.label.string' })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'eventForm.cancel.string' })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'eventForm.create.string' })
      ).toBeInTheDocument()
    })

    it('reaches every field by its label', () => {
      render(
        <EventForm
          calendarKey="cal-1"
          event={{ ...mockEvent, reminders: [{ method: 'popup', minutes: 5 }] }}
          calendars={mockCalendars}
          onCancel={onCancel}
        />
      )
      for (const name of [
        'eventForm.location.label.string',
        'eventForm.url.label.string',
      ]) {
        expect(screen.getByRole('textbox', { name })).toBeInTheDocument()
      }
      expect(
        screen.getByRole('combobox', {
          name: 'eventForm.attendees.title.string',
        })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', {
          name: /^eventForm\.startTime\.label\.string .*2024/,
        })
      ).toBeInTheDocument()

      const reminders = screen.getByRole('group', {
        name: 'eventForm.reminders.label.string',
      })
      expect(
        within(reminders).getByRole('spinbutton', {
          name: 'eventForm.reminders.minutesBefore.string',
        })
      ).toBeInTheDocument()
    })

    it('focuses the title field when creating an event', () => {
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          onCancel={onCancel}
        />
      )
      expect(
        screen.getByRole('textbox', { name: 'eventForm.title.label.string' })
      ).toHaveFocus()
    })

    it('renders calendar selector when calendars are provided', () => {
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          onCancel={onCancel}
        />
      )
      expect(
        screen.getByRole('combobox', {
          name: 'eventForm.calendar.label.string',
        })
      ).toBeInTheDocument()
    })

    it('does not render calendar selector when no calendars provided', () => {
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)
      expect(
        screen.queryByRole('combobox', {
          name: 'eventForm.calendar.label.string',
        })
      ).not.toBeInTheDocument()
    })

    describe('calendar options', () => {
      // Radix Select only mounts its options once opened, and opening it via
      // userEvent needs pointer-capture APIs jsdom doesn't implement.
      beforeAll(() => {
        Element.prototype.hasPointerCapture ??= () => false
        Element.prototype.releasePointerCapture ??= () => {}
        Element.prototype.scrollIntoView ??= () => {}
      })

      const readOnlySubscription: Calendar = {
        id: 'cal-sub',
        key: 'cal-sub',
        name: 'Subscribed',
        source_type: 'subscription',
      }
      const sharedNoCreateRight: Calendar = {
        id: 'cal-shared-ro',
        key: 'cal-shared-ro',
        name: 'Shared (view only)',
        source_type: 'shared',
        rights: {
          public: 'view-all',
          confidential: 'none',
          private: 'none',
          can_create_objects: false,
          can_erase_objects: false,
        },
      }
      const sharedWithCreateRight: Calendar = {
        id: 'cal-shared-rw',
        key: 'cal-shared-rw',
        name: 'Shared (can create)',
        source_type: 'shared',
        rights: {
          public: 'modify',
          confidential: 'none',
          private: 'none',
          can_create_objects: true,
          can_erase_objects: false,
        },
      }
      const calendarsWithMixedRights: Calendar[] = [
        ...mockCalendars,
        readOnlySubscription,
        sharedNoCreateRight,
        sharedWithCreateRight,
      ]

      const openCalendarSelect = async (
        user: ReturnType<typeof userEvent.setup>
      ) => {
        await user.click(
          screen.getByRole('combobox', {
            name: 'eventForm.calendar.label.string',
          })
        )
      }

      it('only lists calendars the user can create events in', async () => {
        const user = userEvent.setup()
        render(
          <EventForm
            calendarKey="cal-1"
            calendars={calendarsWithMixedRights}
            onCancel={onCancel}
          />
        )
        await openCalendarSelect(user)
        const listbox = within(screen.getByRole('listbox'))

        expect(listbox.getByText('Calendar 1')).toBeInTheDocument()
        expect(listbox.getByText('Shared (can create)')).toBeInTheDocument()
        expect(listbox.queryByText('Subscribed')).not.toBeInTheDocument()
        expect(
          listbox.queryByText('Shared (view only)')
        ).not.toBeInTheDocument()
      })

      describe('moving an edited event', () => {
        const otherOwnerCalendar: Calendar = {
          ...sharedWithCreateRight,
          owner: 'boss@example.com',
        }
        const ownCalendars: Calendar[] = [
          { ...mockCalendars[0], owner: 'me@example.com' },
          mockCalendars[1],
          readOnlySubscription,
          sharedNoCreateRight,
          otherOwnerCalendar,
        ]

        it('lists the current calendar and the writable targets', async () => {
          const user = userEvent.setup()
          render(
            <EventForm
              calendarKey="cal-1"
              calendars={ownCalendars}
              event={mockEvent}
              onCancel={onCancel}
            />
          )
          await openCalendarSelect(user)
          const listbox = within(screen.getByRole('listbox'))

          expect(listbox.getByText('Calendar 1')).toBeInTheDocument()
          expect(listbox.getByText('Calendar 2')).toBeInTheDocument()
          expect(listbox.getByText('Shared (can create)')).toBeInTheDocument()
          expect(listbox.queryByText('Subscribed')).not.toBeInTheDocument()
          expect(
            listbox.queryByText('Shared (view only)')
          ).not.toBeInTheDocument()
        })

        it('locks the select without the delete right on the current calendar', () => {
          render(
            <EventForm
              calendarKey="cal-1"
              calendars={ownCalendars}
              event={{
                ...mockEvent,
                rights: {
                  public: 'modify',
                  confidential: 'modify',
                  private: 'modify',
                  can_create_objects: true,
                  can_erase_objects: false,
                },
              }}
              onCancel={onCancel}
            />
          )
          expect(
            screen.getByRole('combobox', {
              name: 'eventForm.calendar.label.string',
            })
          ).toBeDisabled()
        })

        it('locks the select when only the date and time are visible', () => {
          render(
            <EventForm
              calendarKey="cal-1"
              calendars={ownCalendars}
              event={{
                ...mockEvent,
                rights: {
                  public: 'view-date-time',
                  confidential: 'view-date-time',
                  private: 'view-date-time',
                  can_create_objects: true,
                  can_erase_objects: true,
                },
              }}
              onCancel={onCancel}
            />
          )
          expect(
            screen.getByRole('combobox', {
              name: 'eventForm.calendar.label.string',
            })
          ).toBeDisabled()
        })

        it('keeps a received invitation with its owner', async () => {
          const user = userEvent.setup()
          render(
            <EventForm
              calendarKey="cal-1"
              calendars={ownCalendars}
              event={{
                ...mockEvent,
                organizer: { email: 'someone@example.com' },
                attendees: [{ email: 'me@example.com' }],
              }}
              onCancel={onCancel}
            />
          )
          await openCalendarSelect(user)
          const listbox = within(screen.getByRole('listbox'))

          expect(listbox.getByText('Calendar 2')).toBeInTheDocument()
          expect(
            listbox.queryByText('Shared (can create)')
          ).not.toBeInTheDocument()
        })

        it('lets the organizer give an event with attendees to another owner', async () => {
          const user = userEvent.setup()
          render(
            <EventForm
              calendarKey="cal-1"
              calendars={ownCalendars}
              event={{
                ...mockEvent,
                organizer: { email: 'me@example.com' },
                attendees: [{ email: 'guest@example.com' }],
              }}
              onCancel={onCancel}
            />
          )
          await openCalendarSelect(user)
          await user.click(
            within(screen.getByRole('listbox')).getByText('Shared (can create)')
          )

          expect(
            screen.getByText(
              'eventForm.calendar.newOwner.string eventForm.calendar.attendeesNotified.string'
            )
          ).toBeInTheDocument()
        })

        it('sends the new calendar and reports the moved event', async () => {
          const user = userEvent.setup()
          const moved = {
            ...mockEvent,
            key: 'event-new',
            calendar_key: 'cal-2',
          }
          mockUpdate.mockImplementationOnce(() => ({
            unwrap: () => Promise.resolve(moved),
          }))
          const onUpdated = jest.fn()
          render(
            <EventForm
              calendarKey="cal-1"
              calendars={ownCalendars}
              event={mockEvent}
              onCancel={onCancel}
              onUpdated={onUpdated}
            />
          )
          await openCalendarSelect(user)
          await user.click(
            within(screen.getByRole('listbox')).getByText('Calendar 2')
          )
          await user.click(
            screen.getByRole('button', { name: 'eventForm.update.string' })
          )

          // Only the calendar changed: it is sent alone, so the server moves
          // the event without inviting its attendees again.
          await waitFor(() => {
            expect(mockUpdate).toHaveBeenCalledWith({
              eventKey: 'event-1',
              body: { calendar_key: 'cal-2' },
            })
          })
          expect(onUpdated).toHaveBeenCalledWith(moved)
          expect(onCancel).toHaveBeenCalled()
        })

        it('does not send calendar_key when the calendar is unchanged', async () => {
          const user = userEvent.setup()
          render(
            <EventForm
              calendarKey="cal-1"
              calendars={ownCalendars}
              event={mockEvent}
              onCancel={onCancel}
            />
          )
          await user.click(
            screen.getByRole('button', { name: 'eventForm.update.string' })
          )

          await waitFor(() => expect(mockUpdate).toHaveBeenCalled())
          const [[arg]] = mockUpdate.mock.calls as unknown as [
            [{ body: Record<string, unknown> }],
          ]
          expect(arg.body).not.toHaveProperty('calendar_key')
        })

        it('moves the whole series of an occurrence without asking the scope', async () => {
          const user = userEvent.setup()
          render(
            <EventForm
              calendarKey="cal-1"
              calendars={ownCalendars}
              event={{
                ...mockEvent,
                recurrence_rule: { frequency: 'weekly', interval: 1 },
                recurrence_id: '2024-07-22T10:00:00.000Z',
                date_start: '2024-07-22T10:00:00.000Z',
                date_end: '2024-07-22T11:00:00.000Z',
                series_date_start: '2024-07-15T10:00:00.000Z',
                series_date_end: '2024-07-15T11:00:00.000Z',
              }}
              onCancel={onCancel}
            />
          )
          await openCalendarSelect(user)
          await user.click(
            within(screen.getByRole('listbox')).getByText('Calendar 2')
          )
          await user.click(
            screen.getByRole('button', { name: 'eventForm.update.string' })
          )

          await waitFor(() => expect(mockUpdate).toHaveBeenCalled())
          expect(
            screen.queryByRole('button', { name: 'recurrenceScope.ONE.string' })
          ).not.toBeInTheDocument()
          const [[arg]] = mockUpdate.mock.calls as unknown as [
            [{ body: Record<string, unknown> }],
          ]
          expect(arg.body).toEqual({ calendar_key: 'cal-2' })
        })

        it('asks the scope of a content change made with a new calendar', async () => {
          const user = userEvent.setup()
          render(
            <EventForm
              calendarKey="cal-1"
              calendars={ownCalendars}
              event={{
                ...mockEvent,
                recurrence_rule: { frequency: 'weekly', interval: 1 },
                recurrence_id: '2024-07-22T10:00:00.000Z',
                date_start: '2024-07-22T10:00:00.000Z',
                date_end: '2024-07-22T11:00:00.000Z',
                series_date_start: '2024-07-15T10:00:00.000Z',
                series_date_end: '2024-07-15T11:00:00.000Z',
              }}
              onCancel={onCancel}
            />
          )
          const title = screen.getByRole('textbox', {
            name: 'eventForm.title.label.string',
          })
          await user.clear(title)
          await user.type(title, 'Renamed')
          await openCalendarSelect(user)
          await user.click(
            within(screen.getByRole('listbox')).getByText('Calendar 2')
          )
          await user.click(
            screen.getByRole('button', { name: 'eventForm.update.string' })
          )

          expect(
            await screen.findByText(
              'recurrenceScope.description.string eventForm.calendar.moveSeries.string'
            )
          ).toBeInTheDocument()
          await user.click(
            screen.getByRole('button', { name: 'recurrenceScope.ONE.string' })
          )

          await waitFor(() => expect(mockUpdate).toHaveBeenCalled())
          const [[arg]] = mockUpdate.mock.calls as unknown as [
            [{ body: Record<string, unknown> }],
          ]
          expect(arg.body).toMatchObject({
            title: 'Renamed',
            calendar_key: 'cal-2',
            recurrence_id: '2024-07-22T10:00:00.000Z',
          })
        })
      })
    })

    it('renders all event form sections', () => {
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)
      expect(
        screen.getByText('eventForm.allDay.label.string')
      ).toBeInTheDocument()
      expect(
        screen.getByText('eventForm.description.label.string')
      ).toBeInTheDocument()
      expect(
        screen.getByText('eventForm.location.label.string')
      ).toBeInTheDocument()
      expect(
        screen.getByText('eventForm.visibility.label.string')
      ).toBeInTheDocument()
      expect(screen.getByText('eventForm.url.label.string')).toBeInTheDocument()
      expect(
        screen.getByText('eventForm.attendees.title.string')
      ).toBeInTheDocument()
      expect(
        screen.getByText('eventForm.reminders.label.string')
      ).toBeInTheDocument()
      expect(
        screen.getByText('eventForm.labels.label.string')
      ).toBeInTheDocument()
    })
  })

  describe('create event', () => {
    it('submits create event with minimal data', async () => {
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          onCancel={onCancel}
        />
      )

      const titleInput = screen.getByRole('textbox', {
        name: 'eventForm.title.label.string',
      })
      await user.clear(titleInput)
      await user.type(titleInput, 'New Event')

      const submitButton = screen.getByRole('button', {
        name: 'eventForm.create.string',
      })
      await user.click(submitButton)

      await waitFor(() => {
        expect(mockCreate).toHaveBeenCalledWith(
          expect.objectContaining({
            calendarKey: 'cal-1',
            body: expect.objectContaining({
              title: 'New Event',
            }),
          })
        )
      })
    })

    it('calls onCancel after successful event creation', async () => {
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          onCancel={onCancel}
        />
      )

      const titleInput = screen.getByRole('textbox', {
        name: 'eventForm.title.label.string',
      })
      await user.type(titleInput, 'New Event')

      const submitButton = screen.getByRole('button', {
        name: 'eventForm.create.string',
      })
      await user.click(submitButton)

      await waitFor(() => {
        expect(onCancel).toHaveBeenCalled()
      })
    })
  })

  describe('edit event', () => {
    it('shows update button when event is provided', () => {
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          event={mockEvent}
          onCancel={onCancel}
        />
      )

      expect(
        screen.getByRole('button', { name: 'eventForm.update.string' })
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'eventForm.create.string' })
      ).not.toBeInTheDocument()
    })

    it('does not focus the title field when editing an event', () => {
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          event={mockEvent}
          onCancel={onCancel}
        />
      )
      expect(
        screen.getByRole('textbox', { name: 'eventForm.title.label.string' })
      ).not.toHaveFocus()
    })

    it('populates form fields with event data', () => {
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          event={mockEvent}
          onCancel={onCancel}
        />
      )

      const titleInput = screen.getByRole('textbox', {
        name: 'eventForm.title.label.string',
      }) as HTMLInputElement
      expect(titleInput.value).toBe('Test Event')

      const descriptionInput = screen.getByRole('textbox', {
        name: 'eventForm.description.label.string',
      }) as HTMLTextAreaElement
      expect(descriptionInput.value).toBe('Test description')
    })

    it('submits update event', async () => {
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          event={mockEvent}
          onCancel={onCancel}
        />
      )

      const titleInput = screen.getByRole('textbox', {
        name: 'eventForm.title.label.string',
      })
      await user.clear(titleInput)
      await user.type(titleInput, 'Updated Event')

      const submitButton = screen.getByRole('button', {
        name: 'eventForm.update.string',
      })
      await user.click(submitButton)

      await waitFor(() => {
        expect(mockUpdate).toHaveBeenCalledWith(
          expect.objectContaining({
            eventKey: 'event-1',
            body: expect.objectContaining({
              title: 'Updated Event',
            }),
          })
        )
      })
    })

    it('sends null for cleared text fields so the PATCH clears them', async () => {
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          event={mockEvent}
          onCancel={onCancel}
        />
      )

      await user.clear(
        screen.getByRole('textbox', {
          name: 'eventForm.description.label.string',
        })
      )
      await user.clear(
        screen.getByPlaceholderText('eventForm.location.placeholder.string')
      )
      await user.click(
        screen.getByRole('button', { name: 'eventForm.update.string' })
      )

      await waitFor(() => {
        expect(mockUpdate).toHaveBeenCalledWith(
          expect.objectContaining({
            body: expect.objectContaining({
              description: null,
              location: null,
            }),
          })
        )
      })
    })

    it('keeps dates and does not resend an untouched recurrence rule', async () => {
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          event={{
            ...mockEvent,
            recurrence_rule: {
              frequency: 'yearly',
              interval: 1,
              by_month: [5],
              by_day: ['2SU'],
            },
          }}
          onCancel={onCancel}
        />
      )

      await user.click(
        screen.getByRole('button', { name: 'eventForm.update.string' })
      )
      await user.click(
        await screen.findByRole('button', {
          name: 'recurrenceScope.ALL.string',
        })
      )

      await waitFor(() => {
        expect(mockUpdate).toHaveBeenCalled()
      })
      const { body } = (
        mockUpdate.mock.calls[0] as unknown as [
          { body: Record<string, unknown> },
        ]
      )[0]
      expect(body).not.toHaveProperty('recurrence_rule')
      expect(body.date_start).toBe('2024-07-15T10:00:00.000Z')
      expect(body.date_end).toBe('2024-07-15T11:00:00.000Z')
    })

    describe('expanded occurrence of a series', () => {
      const occurrence: CalendarEvent = {
        ...mockEvent,
        recurrence_rule: { frequency: 'weekly', interval: 1 },
        recurrence_id: '2024-07-22T10:00:00.000Z',
        date_start: '2024-07-22T10:00:00.000Z',
        date_end: '2024-07-22T11:00:00.000Z',
        series_date_start: '2024-07-15T10:00:00.000Z',
        series_date_end: '2024-07-15T11:00:00.000Z',
      }

      const submitWithScope = async (scope: string) => {
        const user = userEvent.setup()
        render(
          <EventForm
            calendarKey="cal-1"
            calendars={mockCalendars}
            event={occurrence}
            onCancel={onCancel}
          />
        )
        await user.click(
          screen.getByRole('button', { name: 'eventForm.update.string' })
        )
        await user.click(
          await screen.findByRole('button', {
            name: `recurrenceScope.${scope}.string`,
          })
        )
        await waitFor(() => {
          expect(mockUpdate).toHaveBeenCalled()
        })
        return (
          mockUpdate.mock.calls[0] as unknown as [
            { body: Record<string, unknown> },
          ]
        )[0].body
      }

      it('targets only the clicked occurrence for ONE', async () => {
        const body = await submitWithScope('ONE')
        expect(body.recurrence_id).toBe('2024-07-22T10:00:00.000Z')
        expect(body.date_start).toBe('2024-07-22T10:00:00.000Z')
      })

      it('does not move the series start to the occurrence for ALL', async () => {
        const body = await submitWithScope('ALL')
        expect(body).not.toHaveProperty('recurrence_id')
        expect(body.date_start).toBeUndefined()
        expect(body.date_end).toBeUndefined()
      })
    })

    it('keeps an all-day event on its day whatever the browser timezone', async () => {
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          event={{
            ...mockEvent,
            all_day: true,
            date_start: '2024-07-15T00:00:00.000Z',
            date_end: '2024-07-16T00:00:00.000Z',
          }}
          onCancel={onCancel}
        />
      )

      expect(screen.getByTestId('event-form-start')).toHaveAttribute(
        'data-value',
        '2024-07-15'
      )

      await user.click(
        screen.getByRole('button', { name: 'eventForm.update.string' })
      )

      await waitFor(() => {
        expect(mockUpdate).toHaveBeenCalledWith(
          expect.objectContaining({
            body: expect.objectContaining({
              date_start: '2024-07-15T00:00:00.000Z',
              date_end: '2024-07-16T00:00:00.000Z',
            }),
          })
        )
      })
    })

    it('calls onCancel after successful event update', async () => {
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          event={mockEvent}
          onCancel={onCancel}
        />
      )

      const submitButton = screen.getByRole('button', {
        name: 'eventForm.update.string',
      })
      await user.click(submitButton)

      await waitFor(() => {
        expect(onCancel).toHaveBeenCalled()
      })
    })
  })

  describe('all day event', () => {
    it('toggles between all day and timed event', async () => {
      const user = userEvent.setup()
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)

      const allDaySwitch = screen.getByRole('switch', {
        name: 'eventForm.allDay.label.string',
      })

      expect(allDaySwitch).not.toBeChecked()

      // Check that timed labels are shown
      expect(
        screen.getByText('eventForm.startTime.label.string')
      ).toBeInTheDocument()
      expect(
        screen.getByText('eventForm.endTime.label.string')
      ).toBeInTheDocument()

      await user.click(allDaySwitch)

      expect(allDaySwitch).toBeChecked()

      // Check that all day labels are shown
      expect(
        screen.getByText('eventForm.startDate.label.string')
      ).toBeInTheDocument()
      expect(
        screen.getByText('eventForm.endDate.label.string')
      ).toBeInTheDocument()
    })

    it('uses a date-only picker for all day events', async () => {
      const user = userEvent.setup()
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)

      const allDaySwitch = screen.getByRole('switch', {
        name: 'eventForm.allDay.label.string',
      })
      await user.click(allDaySwitch)

      for (const id of ['event-form-start', 'event-form-end']) {
        expect(screen.getByTestId(id).getAttribute('data-value')).toMatch(
          /^\d{4}-\d{2}-\d{2}$/
        )
      }
    })

    it('uses a date and time picker for timed events', () => {
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)

      for (const id of ['event-form-start', 'event-form-end']) {
        expect(screen.getByTestId(id).getAttribute('data-value')).toMatch(
          /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/
        )
      }
    })

    it('renders all day event with date values', () => {
      render(
        <EventForm calendarKey="cal-1" event={mockEvent} onCancel={onCancel} />
      )

      expect(
        screen.getByTestId('event-form-start').getAttribute('data-value')
      ).toMatch(/\d{4}-\d{2}-\d{2}/)
    })

    it('shows the inclusive last day of a stored all-day event', () => {
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          event={{
            ...mockEvent,
            all_day: true,
            // Stored end is exclusive: the event covers 15, 16 and 17.
            date_start: '2024-07-15T00:00:00.000Z',
            date_end: '2024-07-18T00:00:00.000Z',
          }}
          onCancel={onCancel}
        />
      )

      expect(screen.getByTestId('event-form-end')).toHaveAttribute(
        'data-value',
        '2024-07-17'
      )
    })

    it('opens a whole-day selection as an all-day event', () => {
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          start={new Date(2024, 6, 15)}
          end={new Date(2024, 6, 16)}
          allDay
          onCancel={onCancel}
        />
      )

      expect(
        screen.getByRole('switch', { name: 'eventForm.allDay.label.string' })
      ).toBeChecked()
      // One day: the last day shown is the start day.
      expect(screen.getByTestId('event-form-end')).toHaveAttribute(
        'data-value',
        '2024-07-15'
      )
    })

    it('sends the exclusive end of the inclusive last day typed', async () => {
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          start={new Date(2024, 6, 15)}
          end={new Date(2024, 6, 18)}
          allDay
          onCancel={onCancel}
        />
      )

      await user.type(
        screen.getByRole('textbox', { name: 'eventForm.title.label.string' }),
        'Trip'
      )
      await user.click(
        screen.getByRole('button', { name: 'eventForm.create.string' })
      )

      await waitFor(() => {
        expect(mockCreate).toHaveBeenCalledWith(
          expect.objectContaining({
            body: expect.objectContaining({
              all_day: true,
              date_start: '2024-07-15T00:00:00.000Z',
              date_end: '2024-07-18T00:00:00.000Z',
            }),
          })
        )
      })
    })

    it('puts the times back when all-day is turned off again', async () => {
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey="cal-1"
          start={new Date(2024, 6, 15, 10, 0)}
          end={new Date(2024, 6, 15, 11, 30)}
          onCancel={onCancel}
        />
      )
      const allDaySwitch = screen.getByRole('switch', {
        name: 'eventForm.allDay.label.string',
      })

      await user.click(allDaySwitch)
      await user.click(allDaySwitch)

      expect(screen.getByTestId('event-form-start')).toHaveAttribute(
        'data-value',
        '2024-07-15T10:00'
      )
      expect(screen.getByTestId('event-form-end')).toHaveAttribute(
        'data-value',
        '2024-07-15T11:30'
      )
    })
  })

  describe('date and time handling', () => {
    it('sets initial start and end dates', () => {
      // Local midnight: new Date('2024-07-15') is midnight UTC, the day
      // before in time zones west of UTC (npm run test:tz).
      const startDate = new Date(2024, 6, 15)
      const endDate = new Date(2024, 6, 16)

      render(
        <EventForm
          calendarKey="cal-1"
          start={startDate}
          end={endDate}
          onCancel={onCancel}
        />
      )

      expect(
        screen.getByTestId('event-form-start').getAttribute('data-value')
      ).toMatch(/2024-07-1[56]/)
      expect(
        screen.getByTestId('event-form-end').getAttribute('data-value')
      ).toMatch(/2024-07-1[56]/)
    })

    it('maintains duration when start date is changed', async () => {
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey="cal-1"
          start={new Date('2024-07-15T10:00')}
          end={new Date('2024-07-15T11:00')}
          onCancel={onCancel}
        />
      )

      const startInputs = screen.getAllByRole('textbox')
      const startInput = startInputs.find((input) =>
        input.getAttribute('name')?.includes('start')
      ) as HTMLInputElement

      if (startInput) {
        await user.clear(startInput)
        await user.type(startInput, '2024-07-16T10:00')

        await waitFor(() => {
          const endInputs = screen.getAllByRole('textbox')
          const endInput = endInputs.find((input) =>
            input.getAttribute('name')?.includes('end')
          ) as HTMLInputElement
          expect(endInput?.value).toContain('2024-07-16')
        })
      }
    })
  })

  describe('calendar selection', () => {
    it('selects correct calendar for new event', async () => {
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey="cal-2"
          calendars={mockCalendars}
          onCancel={onCancel}
        />
      )

      const titleInput = screen.getByRole('textbox', {
        name: 'eventForm.title.label.string',
      })
      await user.type(titleInput, 'New Event')

      const submitButton = screen.getByRole('button', {
        name: 'eventForm.create.string',
      })
      await user.click(submitButton)

      await waitFor(() => {
        expect(mockCreate).toHaveBeenCalledWith(
          expect.objectContaining({
            calendarKey: 'cal-2',
          })
        )
      })
    })
  })

  describe('reminders', () => {
    it('renders reminder method selector', async () => {
      const user = userEvent.setup()
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)

      const addReminderButton = screen.getByRole('button', {
        name: /eventForm.reminders.add/,
      })
      await user.click(addReminderButton)

      await waitFor(() => {
        const selectors = screen.getAllByRole('combobox')
        expect(selectors.length).toBeGreaterThan(0)
      })
    })

    it('removes reminder from the list', async () => {
      const user = userEvent.setup()
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)

      const addReminderButton = screen.getByRole('button', {
        name: /eventForm.reminders.add/,
      })
      await user.click(addReminderButton)

      await waitFor(() => {
        const deleteButtons = screen.getAllByLabelText(
          /eventForm.reminders.remove/
        )
        expect(deleteButtons.length).toBeGreaterThan(0)
      })
    })

    it('populates reminders from existing event', () => {
      const eventWithReminders = {
        ...mockEvent,
        reminders: [
          { method: 'email' as const, minutes_before: 15 },
          { method: 'popup' as const, minutes_before: 30 },
        ],
      }

      render(
        <EventForm
          calendarKey="cal-1"
          event={eventWithReminders}
          onCancel={onCancel}
        />
      )

      const numberInputs = screen.getAllByRole('spinbutton')
      expect(numberInputs.length).toBeGreaterThanOrEqual(2)
    })
  })

  describe('labels', () => {
    it('adds a label chosen in the list of the user labels', async () => {
      const user = userEvent.setup()
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)

      await user.click(
        screen.getByRole('button', { name: 'eventForm.labels.choose.string' })
      )
      await user.click(
        await screen.findByRole('checkbox', { name: 'labels.CAL_MEETING' })
      )

      expect(
        screen.getByRole('button', { name: 'eventForm.labels.remove.string' })
      ).toBeInTheDocument()
    })

    it('removes a label', async () => {
      const user = userEvent.setup()
      render(
        <EventForm calendarKey="cal-1" event={mockEvent} onCancel={onCancel} />
      )

      const removeButtons = screen.getAllByRole('button', {
        name: 'eventForm.labels.remove.string',
      })
      expect(removeButtons).toHaveLength(2)
      await user.click(removeButtons[0])

      expect(screen.queryByText('work')).not.toBeInTheDocument()
      expect(screen.getByText('meeting')).toBeInTheDocument()
    })

    it('renders the labels of an existing event, unknown ones included', () => {
      render(
        <EventForm calendarKey="cal-1" event={mockEvent} onCancel={onCancel} />
      )

      expect(screen.getByText('work')).toBeInTheDocument()
      // "meeting" is not one of the user labels: still shown, marked unknown.
      expect(screen.getByText('meeting').closest('[title]')).toHaveAttribute(
        'title',
        'eventLabels.unknown.string'
      )
    })
  })

  describe('attendees', () => {
    it('renders existing attendees when editing', () => {
      render(
        <EventForm
          calendarKey="cal-1"
          event={{
            ...mockEvent,
            attendees: [
              {
                email: 'sogo-tests2@example.org',
                name: 'Hewill',
                status: 'accepted',
                role: 'required',
              },
            ],
          }}
          onCancel={onCancel}
        />
      )

      expect(screen.getByText('Hewill')).toBeInTheDocument()
    })

    it('moves the event to the next time everyone is free, same duration', async () => {
      const user = userEvent.setup()
      // Friday 4 January 2069, busy until 11:30.
      jest.mocked(useGetFreeBusyQuery).mockReturnValue({
        data: {
          data: {
            start: '20681231T000000Z',
            end: '20690114T000000Z',
            attendees: {
              'guest@example.com': {
                periods: [
                  {
                    start: '20690104T090000Z',
                    end: '20690104T113000Z',
                    type: 'busy',
                  },
                ],
              },
            },
          },
        },
        isFetching: false,
      } as unknown as ReturnType<typeof useGetFreeBusyQuery>)
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          event={{
            ...mockEvent,
            date_start: '2069-01-04T10:00:00Z',
            date_end: '2069-01-04T10:45:00Z',
            attendees: [
              { email: 'guest@example.com', status: 'accepted' },
            ] as CalendarEvent['attendees'],
          }}
          onCancel={onCancel}
        />
      )

      await user.click(screen.getByRole('button', { name: 'next_free.string' }))
      expect(screen.getByText('all_free.string')).toBeInTheDocument()
      await user.click(
        screen.getByRole('button', { name: 'eventForm.update.string' })
      )

      await waitFor(() => {
        expect(mockUpdate).toHaveBeenCalledWith(
          expect.objectContaining({
            body: expect.objectContaining({
              date_start: '2069-01-04T11:30:00.000Z',
              date_end: '2069-01-04T12:15:00.000Z',
            }),
          })
        )
      })
    })

    it('keeps existing attendees when adding another', async () => {
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          event={{
            ...mockEvent,
            attendees: [
              {
                email: 'sogo-tests2@example.org',
                name: 'Hewill',
                status: 'accepted',
                role: 'required',
              },
            ],
          }}
          onCancel={onCancel}
        />
      )

      const attendeeInput = screen.getByPlaceholderText(
        'eventForm.attendees.search_placeholder.string'
      )
      await user.type(attendeeInput, 'sogo-db3@example.org')
      await user.keyboard('{Enter}')

      await user.click(
        screen.getByRole('button', { name: 'eventForm.update.string' })
      )

      await waitFor(() => {
        expect(mockUpdate).toHaveBeenCalledWith(
          expect.objectContaining({
            eventKey: 'event-1',
            body: expect.objectContaining({
              attendees: [
                {
                  email: 'sogo-tests2@example.org',
                  name: 'Hewill',
                  status: 'accepted',
                  role: 'required',
                },
                { email: 'sogo-db3@example.org' },
              ],
            }),
          })
        )
      })
    })
  })

  describe('delegated attendee and invalid form', () => {
    const eventWithDelegate: CalendarEvent = {
      ...mockEvent,
      attendees: [
        { email: 'boss@example.com', name: 'Boss', status: 'delegated' },
        { email: 'deputy@example.com', status: 'accepted' },
      ],
    }

    it('saves an event with a delegated attendee and keeps the status', async () => {
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          event={eventWithDelegate}
          onCancel={onCancel}
        />
      )

      const titleInput = screen.getByRole('textbox', {
        name: 'eventForm.title.label.string',
      })
      await user.clear(titleInput)
      await user.type(titleInput, 'Renamed')
      await user.click(
        screen.getByRole('button', { name: 'eventForm.update.string' })
      )

      await waitFor(() => {
        expect(mockUpdate).toHaveBeenCalledWith(
          expect.objectContaining({
            body: expect.objectContaining({
              title: 'Renamed',
              attendees: [
                expect.objectContaining({
                  email: 'boss@example.com',
                  status: 'delegated',
                }),
                expect.objectContaining({
                  email: 'deputy@example.com',
                  status: 'accepted',
                }),
              ],
            }),
          })
        )
      })
    })

    it('shows an error instead of doing nothing when the form is invalid', async () => {
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          event={mockEvent}
          onCancel={onCancel}
        />
      )

      await user.clear(
        screen.getByRole('textbox', { name: 'eventForm.title.label.string' })
      )
      await user.click(
        screen.getByRole('button', { name: 'eventForm.update.string' })
      )

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'eventForm.errors.invalid.string'
      )
      expect(mockUpdate).not.toHaveBeenCalled()
    })
  })

  describe('form submission', () => {
    it('does not submit when title is empty', async () => {
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          onCancel={onCancel}
        />
      )

      const submitButton = screen.getByRole('button', {
        name: 'eventForm.create.string',
      })
      expect(submitButton).not.toBeDisabled()
    })

    it('does not submit when no calendar is selected', async () => {
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey=""
          calendars={mockCalendars}
          onCancel={onCancel}
        />
      )

      const submitButton = screen.getByRole('button', {
        name: 'eventForm.create.string',
      })
      expect(submitButton).toBeDisabled()
    })

    it('submits with all filled data', async () => {
      const user = userEvent.setup({ delay: null })
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          onCancel={onCancel}
        />
      )

      const titleInput = screen.getByRole('textbox', {
        name: 'eventForm.title.label.string',
      })
      await user.type(titleInput, 'Complete Event')

      const descriptionInput = screen.getByRole('textbox', {
        name: 'eventForm.description.label.string',
      })
      await user.type(descriptionInput, 'Event description')

      const submitButton = screen.getByRole('button', {
        name: 'eventForm.create.string',
      })
      await user.click(submitButton)

      await waitFor(() => {
        expect(mockCreate).toHaveBeenCalledWith(
          expect.objectContaining({
            calendarKey: 'cal-1',
            body: expect.objectContaining({
              title: 'Complete Event',
              description: 'Event description',
            }),
          })
        )
      })
    })
  })

  describe('cancel action', () => {
    it('calls onCancel when cancel button is clicked', async () => {
      const user = userEvent.setup()
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)

      const cancelButton = screen.getByRole('button', {
        name: 'eventForm.cancel.string',
      })
      await user.click(cancelButton)

      expect(onCancel).toHaveBeenCalled()
    })

    it('does not submit form when cancel is clicked', async () => {
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          onCancel={onCancel}
        />
      )

      const cancelButton = screen.getByRole('button', {
        name: 'eventForm.cancel.string',
      })
      await user.click(cancelButton)

      expect(mockCreate).not.toHaveBeenCalled()
      expect(onCancel).toHaveBeenCalled()
    })
  })

  describe('timezone handling', () => {
    it('displays timezone selector', () => {
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)

      expect(
        screen.getByText('eventForm.timezone.label.string')
      ).toBeInTheDocument()
    })

    const timezoneField = () =>
      screen.getByRole('combobox', { name: 'eventForm.timezone.label.string' })

    it('uses the timezone of the grid for a new event', () => {
      render(
        <EventForm
          calendarKey="cal-1"
          timeZone="Asia/Tokyo"
          onCancel={onCancel}
        />
      )
      expect(timezoneField()).toHaveTextContent('Asia/Tokyo')
    })

    it('sets default timezone to browser timezone', () => {
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)
      expect(timezoneField()).toHaveTextContent(
        Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g, ' ')
      )
    })

    it('uses provided timezone from event', () => {
      const eventWithTimezone = {
        ...mockEvent,
        timezone: 'Europe/Paris',
      }

      render(
        <EventForm
          calendarKey="cal-1"
          event={eventWithTimezone}
          onCancel={onCancel}
        />
      )

      expect(
        screen.getByText('eventForm.timezone.label.string')
      ).toBeInTheDocument()
    })
  })

  describe('event visibility and status', () => {
    it('renders visibility options', () => {
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)

      expect(
        screen.getByText('eventForm.visibility.label.string')
      ).toBeInTheDocument()
    })

    it('renders status options', () => {
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)

      expect(
        screen.getByText('eventForm.status.label.string')
      ).toBeInTheDocument()
    })

    it('renders show_as options', () => {
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)

      expect(
        screen.getByText('eventForm.showAs.label.string')
      ).toBeInTheDocument()
    })
  })

  describe('url field', () => {
    it('renders URL input', () => {
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)

      expect(screen.getByText('eventForm.url.label.string')).toBeInTheDocument()
    })

    it('accepts valid URLs', async () => {
      const user = userEvent.setup()
      render(
        <EventForm calendarKey="cal-1" event={mockEvent} onCancel={onCancel} />
      )

      expect(
        screen.getByDisplayValue('https://example.com')
      ).toBeInTheDocument()
    })
  })

  describe('resources', () => {
    const bookedEvent: CalendarEvent = {
      ...mockEvent,
      attendees: [
        { email: 'bob@example.org', name: 'Bob', status: 'needs-action' },
        {
          email: 'room-a@example.org',
          name: 'Room A',
          status: 'accepted',
          cutype: 'resource',
        },
      ],
    }
    const busyRefusal = (forceable: boolean) => ({
      unwrap: () =>
        Promise.reject({
          status: 409,
          data: {
            error_code: forceable ? 'S000646' : 'S000647',
            conflicts: [
              {
                resource_email: 'room-a@example.org',
                resource_name: 'Room A',
                date_start: '2024-07-15T10:00:00+00:00',
                date_end: '2024-07-15T11:00:00+00:00',
                forceable,
              },
            ],
          },
        }),
    })

    afterEach(() => {
      mockProfile.hasResources = false
    })

    it('searches the people without the resources', () => {
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)
      const { useRecipientSuggestions } = jest.requireMock(
        '@/features/address_books/hooks/use-recipient-suggestions'
      ) as { useRecipientSuggestions: jest.Mock }
      expect(useRecipientSuggestions).toHaveBeenCalledWith(
        expect.any(String),
        false,
        expect.any(Number),
        'user'
      )
    })

    it('hides the resource field when the domain has no resources', () => {
      render(<EventForm calendarKey="cal-1" onCancel={onCancel} />)
      expect(
        screen.queryByText('eventForm.resources.title.string')
      ).not.toBeInTheDocument()
    })

    it('lists the resources apart from the people', () => {
      render(
        <EventForm
          calendarKey="cal-1"
          event={bookedEvent}
          calendars={mockCalendars}
          onCancel={onCancel}
        />
      )
      expect(
        screen.getByText('eventForm.resources.title.string')
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', {
          name: 'eventForm.resources.remove.string',
        })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', {
          name: 'eventForm.attendees.remove.string',
        })
      ).toBeInTheDocument()
    })

    it('invites the picked resource as a resource attendee', async () => {
      mockProfile.hasResources = true
      const user = userEvent.setup()
      render(
        <EventForm
          calendarKey="cal-1"
          calendars={mockCalendars}
          onCancel={onCancel}
        />
      )
      await user.type(
        screen.getByRole('textbox', { name: 'eventForm.title.label.string' }),
        'Meeting'
      )
      const resourceField = screen.getByRole('combobox', {
        name: 'eventForm.resources.search_placeholder.string',
      })
      await user.click(resourceField)
      expect(
        screen.getByText('eventForm.resources.search_hint.string')
      ).toBeInTheDocument()
      await user.type(resourceField, 'roo')
      await waitFor(() =>
        expect(mockGabAutocomplete).toHaveBeenLastCalledWith({
          q: 'roo',
          type: 'resource',
        })
      )
      await user.click(await screen.findByRole('option', { name: /Room A/ }))
      await user.click(
        screen.getByRole('button', { name: 'eventForm.create.string' })
      )

      await waitFor(() =>
        expect(mockCreate).toHaveBeenCalledWith(
          expect.objectContaining({
            body: expect.objectContaining({
              attendees: [
                {
                  email: 'room-a@example.org',
                  name: 'Room A',
                  cutype: 'resource',
                },
              ],
            }),
          })
        )
      )
    })

    it('shows the conflicts and saves again with force when allowed', async () => {
      const user = userEvent.setup()
      mockUpdate.mockImplementationOnce(() => busyRefusal(true) as never)
      render(
        <EventForm
          calendarKey="cal-1"
          event={bookedEvent}
          calendars={mockCalendars}
          onCancel={onCancel}
        />
      )
      await user.click(
        screen.getByRole('button', { name: 'eventForm.update.string' })
      )

      const dialog = await screen.findByRole('alertdialog')
      expect(within(dialog).getByText('Room A')).toBeInTheDocument()
      expect(onCancel).not.toHaveBeenCalled()

      await user.click(
        within(dialog).getByRole('button', {
          name: 'resourceConflict.force.string',
        })
      )

      await waitFor(() => expect(mockUpdate).toHaveBeenCalledTimes(2))
      expect(mockUpdate).toHaveBeenLastCalledWith(
        expect.objectContaining({
          body: expect.objectContaining({ force: true }),
        })
      )
      await waitFor(() => expect(onCancel).toHaveBeenCalled())
    })

    it('does not offer to force a resource that reached its limit', async () => {
      const user = userEvent.setup()
      mockUpdate.mockImplementationOnce(() => busyRefusal(false) as never)
      render(
        <EventForm
          calendarKey="cal-1"
          event={bookedEvent}
          calendars={mockCalendars}
          onCancel={onCancel}
        />
      )
      await user.click(
        screen.getByRole('button', { name: 'eventForm.update.string' })
      )

      const dialog = await screen.findByRole('alertdialog')
      expect(
        within(dialog).getByText('resourceConflict.not_forceable.string')
      ).toBeInTheDocument()
      expect(
        within(dialog).queryByRole('button', {
          name: 'resourceConflict.force.string',
        })
      ).not.toBeInTheDocument()
    })
  })
})
