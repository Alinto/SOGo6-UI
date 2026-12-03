import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CalendarGeneralSettingsForm, {
  buildCalendarDefaultOptions,
  orderWeekdays,
  parseTime,
} from '../calendar-general-form-core'

// next-intl comes from the root __mocks__: t(key) returns the key.

jest.mock('@/components/ui/forms/select-form', () => {
  return function MockSelectForm({ value, onValueChange, options }: any) {
    return (
      <select
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        data-testid="select"
      >
        {options?.map((opt: any) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    )
  }
})

jest.mock('@/components/ui/time-picker', () => ({
  TimePicker: ({ value }: any) => (
    <span data-testid="time-picker">
      {value ? `${value.hours}:${value.minutes}` : 'default'}
    </span>
  ),
}))

jest.mock('@/components/ui/emails-tag-input', () => ({
  EmailsTagInput: ({ value }: any) => (
    <input data-testid="emails-tag-input" readOnly value={value.join(',')} />
  ),
}))

jest.mock('@/features/calendars/store/calendars-api', () => ({
  useGetCalendarsQuery: () => ({
    data: [
      { key: 'personal', name: 'Personal' },
      { key: 'work', name: 'Work' },
    ],
  }),
}))

// The API <-> form mapping has its own tests: use form values directly.
jest.mock('../../../store/calendar-utils', () => ({
  apiToCalendarGeneral: jest.fn((data) => data),
  calendarGeneralToApi: jest.fn((data) => data),
}))

const mockData = {
  calendarViewFirstDay: 1,
  calendarCreationNotif: false,
  workdayStartTime: '09:00',
  workdayEndTime: '17:30',
  busyOffHours: false,
  calendarDaysShowed: [1, 2, 3, 4, 5],
  calendarFirstWeekContainsDate: 4,
  calendarDefault: 'personal',
  eventDefaultClass: 'PUBLIC',
  taskDefaultClass: 'PUBLIC',
  journalDefaultClass: 'PUBLIC',
  eventDefaultReminder: '5',
  taskDefaultReminder: '-1',
  journalDefaultReminder: '-1',
  noInvitation: false,
  noInvitationWhitelist: ['boss@example.org'],
  doNotSendInvitFromDav: false,
  davForceSyncFromClient: false,
}

const renderForm = (update = jest.fn().mockResolvedValue({}), data = {}) =>
  render(
    <CalendarGeneralSettingsForm
      data={{ ...mockData, ...data } as any}
      update={update}
    />
  )

const busySwitch = () =>
  screen.getByRole('switch', { name: 'busyOffHours.string' })

const dayToggles = () =>
  within(
    screen.getByRole('group', { name: 'calendarDaysShowed.string' })
  ).getAllByRole('button')

describe('CalendarGeneralSettingsForm', () => {
  it('groups the settings in five titled cards', () => {
    renderForm()
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    ).toEqual([
      'general_sections.week.string',
      'general_sections.new_items.string',
      'general_sections.reminders.string',
      'general_sections.invitations.string',
      'general_sections.caldav.string',
    ])
  })

  it('uses labelled switches for on/off settings, no checkboxes', () => {
    renderForm()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.getAllByRole('switch')).toHaveLength(5)
    for (const name of [
      'busyOffHours.string',
      'noInvitation.string',
      'calendarCreationNotif.string',
      'doNotSendInvitFromDav.string',
      'davForceSyncFromClient.string',
    ]) {
      expect(screen.getByRole('switch', { name })).toHaveAttribute(
        'aria-checked',
        'false'
      )
    }
  })

  it('shows the working hours in one row, start and end labelled', () => {
    renderForm()
    expect(
      within(
        screen.getByRole('group', { name: 'workdayStartTime.string' })
      ).getByTestId('time-picker')
    ).toHaveTextContent('9:0')
    expect(
      within(
        screen.getByRole('group', { name: 'workdayEndTime.string' })
      ).getByTestId('time-picker')
    ).toHaveTextContent('17:30')
  })

  it('shows one toggle per day, from the first day of the week', () => {
    renderForm()
    const toggles = dayToggles()
    expect(toggles.map((b) => b.getAttribute('aria-label'))).toEqual([
      'calendarDaysShowed.1',
      'calendarDaysShowed.2',
      'calendarDaysShowed.3',
      'calendarDaysShowed.4',
      'calendarDaysShowed.5',
      'calendarDaysShowed.6',
      'calendarDaysShowed.0',
    ])
    expect(
      toggles.map((b) => b.getAttribute('aria-pressed') === 'true')
    ).toEqual([true, true, true, true, true, false, false])
  })

  it('saves the shown days as sorted numbers', async () => {
    const update = jest.fn().mockResolvedValue({})
    renderForm(update)

    await userEvent.click(
      screen.getByRole('button', { name: 'calendarDaysShowed.0' })
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'actions.save.string' })
    )

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update.mock.calls[0][0].calendarDaysShowed).toEqual([
      0, 1, 2, 3, 4, 5,
    ])
  })

  it('saves the first day of the week as a number', async () => {
    const update = jest.fn().mockResolvedValue({})
    renderForm(update)

    const select = screen
      .getAllByTestId('select')
      .find((el) => el.textContent?.includes('calendarViewFirstDay.0'))!
    await userEvent.selectOptions(select, '0')
    await userEvent.click(
      screen.getByRole('button', { name: 'actions.save.string' })
    )

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update.mock.calls[0][0].calendarViewFirstDay).toBe(0)
  })

  it('lists calendars from the API in the default calendar selector', () => {
    renderForm()
    expect(screen.getByRole('option', { name: 'Personal' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Work' })).toBeInTheDocument()
  })

  it('shows the save bar only once a setting changes', async () => {
    renderForm()
    expect(
      screen.queryByRole('button', { name: 'actions.save.string' })
    ).not.toBeInTheDocument()

    await userEvent.click(busySwitch())

    expect(screen.getByText('unsaved_changes.string')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'actions.save.string' })
    ).toBeEnabled()
  })

  it('saves the changed values, then hides the save bar', async () => {
    const update = jest.fn().mockResolvedValue({})
    renderForm(update)

    await userEvent.click(busySwitch())
    await userEvent.click(
      screen.getByRole('button', { name: 'actions.save.string' })
    )

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update.mock.calls[0][0]).toMatchObject({ busyOffHours: true })
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'actions.save.string' })
      ).not.toBeInTheDocument()
    )
    expect(busySwitch()).toHaveAttribute('aria-checked', 'true')
  })

  it('keeps the changes and the save bar when the save fails', async () => {
    const update = jest.fn().mockRejectedValue(new Error('500'))
    renderForm(update)

    await userEvent.click(busySwitch())
    await userEvent.click(
      screen.getByRole('button', { name: 'actions.save.string' })
    )

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(
      screen.getByRole('button', { name: 'actions.save.string' })
    ).toBeEnabled()
    expect(busySwitch()).toHaveAttribute('aria-checked', 'true')
  })

  it('discards the changes', async () => {
    renderForm()

    await userEvent.click(busySwitch())
    await userEvent.click(
      screen.getByRole('button', { name: 'actions.discard.string' })
    )

    expect(busySwitch()).toHaveAttribute('aria-checked', 'false')
    expect(
      screen.queryByRole('button', { name: 'actions.save.string' })
    ).not.toBeInTheDocument()
  })

  it('shows the allowed organizers only while invitations are blocked', async () => {
    const update = jest.fn().mockResolvedValue({})
    renderForm(update)
    expect(screen.queryByTestId('emails-tag-input')).not.toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('switch', { name: 'noInvitation.string' })
    )

    expect(screen.getByText('noInvitationWhitelist.string')).toBeInTheDocument()
    expect(screen.getByTestId('emails-tag-input')).toHaveValue(
      'boss@example.org'
    )

    // Hiding the list does not drop the saved addresses
    await userEvent.click(
      screen.getByRole('switch', { name: 'noInvitation.string' })
    )
    expect(screen.queryByTestId('emails-tag-input')).not.toBeInTheDocument()
  })
})

describe('buildCalendarDefaultOptions', () => {
  it('keeps a stored default that is not in the calendar list', () => {
    const options = buildCalendarDefaultOptions(
      'SOGO_DEFAULT_CALENDAR',
      [{ key: 'personal', name: 'Personal' }],
      (key) =>
        key === 'calendarDefault.SOGO_DEFAULT_CALENDAR'
          ? 'Default calendar'
          : key
    )
    expect(options[0]).toEqual({
      value: 'SOGO_DEFAULT_CALENDAR',
      label: 'Default calendar',
    })
    expect(options).toContainEqual({ value: 'personal', label: 'Personal' })
  })
})

describe('orderWeekdays', () => {
  it('starts the week at the given day', () => {
    expect(orderWeekdays([0, 1, 2, 3, 4, 5, 6], 1)).toEqual([
      1, 2, 3, 4, 5, 6, 0,
    ])
    expect(orderWeekdays([0, 1, 2, 3, 4, 5, 6], 6)).toEqual([
      6, 0, 1, 2, 3, 4, 5,
    ])
  })

  it('falls back to Sunday for an invalid day', () => {
    expect(orderWeekdays([0, 1, 2], Number.NaN)).toEqual([0, 1, 2])
  })
})

describe('parseTime', () => {
  it('parses HH:MM and leaves invalid values to the picker default', () => {
    expect(parseTime('08:45')).toEqual({ hours: 8, minutes: 45 })
    expect(parseTime(undefined)).toBeUndefined()
    expect(parseTime('nope')).toBeUndefined()
  })
})
