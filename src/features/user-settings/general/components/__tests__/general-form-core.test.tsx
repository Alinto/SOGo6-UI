import type { UserPreferences } from '@/features/user-settings/store/user-preferences-api-types'
import { getLocales } from '@/lib/i18n/config'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import GeneralSettingsForm from '../general-form-core'

// next-intl comes from the root __mocks__: t(key) returns the key.

jest.mock('@/lib/i18n/config', () => ({
  getLocales: jest.fn(() => ['en']),
}))

jest.mock('@/components/ui/forms/select-form', () => {
  const { FormControl } = jest.requireActual('@/components/ui/form')
  return function MockSelectForm({ value, onValueChange, options }: any) {
    return (
      <FormControl>
        <select value={value} onChange={(e) => onValueChange(e.target.value)}>
          {options?.map((opt: any) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </FormControl>
    )
  }
})

jest.mock('@/components/ui/dates/timezones', () => ({
  TimezoneSelect: ({ value }: { value?: string }) => (
    <span data-testid="timezone-select">{value}</span>
  ),
}))

const mockData = {
  USER_GENERAL: {
    SOGO_U_LANGUAGE: 'en',
    SOGO_U_TIME_FORMAT: 'HH:mm',
    SOGO_U_FIRST_MODULE: 'mail',
    SOGO_U_BROWSER_NOTIF: false,
    SOGO_U_EXT_AVATAR_ENABLED: true,
    SOGO_U_LONG_DATE: 'MMM DD, YYYY',
    SOGO_U_SHORT_DATE: 'DD-MMM-YY',
    SOGO_U_TIMEZONE: 'Europe/London',
    SOGO_U_PROFILE_PICTURE: 'default',
  },
} as unknown as UserPreferences

const renderForm = (update = jest.fn().mockResolvedValue({})) =>
  render(<GeneralSettingsForm data={mockData} update={update} />)

const notificationsSwitch = () =>
  screen.getByRole('switch', { name: 'labels.enable_notifications.string' })
const saveButton = () =>
  screen.queryByRole('button', { name: 'actions.save.string' })

describe('GeneralSettingsForm', () => {
  afterEach(() => {
    jest.useRealTimers()
  })

  it('groups the settings in three titled cards', () => {
    renderForm()
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    ).toEqual([
      'sections.language_region.string',
      'sections.date_time.string',
      'sections.interface.string',
    ])
  })

  it('shows the saved values', () => {
    renderForm()
    expect(screen.getByLabelText('labels.language.string')).toHaveValue('en')
    expect(screen.getByTestId('timezone-select')).toHaveTextContent(
      'Europe/London'
    )
    expect(screen.getByLabelText('labels.time_style.string')).toHaveValue(
      'HH:mm'
    )
    expect(screen.getByLabelText('labels.default_view.string')).toHaveValue(
      'mail'
    )
    expect(notificationsSwitch()).toHaveAttribute('aria-checked', 'false')
    expect(
      screen.getByRole('switch', {
        name: 'labels.enable_external_avatar.string',
      })
    ).toHaveAttribute('aria-checked', 'true')
  })

  it('writes today in each date format', () => {
    jest.useFakeTimers({ now: new Date(2025, 1, 25) })
    renderForm()

    const options = (label: string) =>
      within(screen.getByLabelText(label))
        .getAllByRole('option')
        .map((o) => o.textContent)

    expect(options('labels.short_date_style.string')).toEqual([
      '25-Feb-25',
      '02/25/25',
      '25/02/25',
    ])
    expect(options('labels.long_date_style.string')).toEqual([
      'Tuesday, February 25, 2025',
      'Tuesday, 25 February 2025',
      'Feb 25, 2025',
    ])
  })

  it('shows the save bar only once a setting changes', async () => {
    renderForm()
    expect(saveButton()).not.toBeInTheDocument()

    await userEvent.click(notificationsSwitch())

    expect(screen.getByText('unsaved_changes.string')).toBeInTheDocument()
    expect(saveButton()).toBeEnabled()
  })

  it('saves the "Contacts" start module with the value the server accepts', async () => {
    const update = jest.fn().mockResolvedValue({})
    renderForm(update)

    await userEvent.selectOptions(
      screen.getByLabelText('labels.default_view.string'),
      'contact'
    )
    await userEvent.click(saveButton()!)

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update.mock.calls[0][0]).toMatchObject({
      SOGO_U_FIRST_MODULE: 'contact',
      SOGO_U_LANGUAGE: 'en',
      SOGO_U_TIMEZONE: 'Europe/London',
    })
    await waitFor(() => expect(saveButton()).not.toBeInTheDocument())
    expect(screen.getByLabelText('labels.default_view.string')).toHaveValue(
      'contact'
    )
  })

  it('keeps the changes and the save bar when the save fails', async () => {
    const update = jest.fn().mockRejectedValue(new Error('500'))
    renderForm(update)

    await userEvent.click(notificationsSwitch())
    await userEvent.click(saveButton()!)

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(saveButton()).toBeEnabled()
    expect(notificationsSwitch()).toHaveAttribute('aria-checked', 'true')
  })

  it('discards the changes', async () => {
    renderForm()

    await userEvent.click(notificationsSwitch())
    await userEvent.click(
      screen.getByRole('button', { name: 'actions.discard.string' })
    )

    expect(notificationsSwitch()).toHaveAttribute('aria-checked', 'false')
    expect(saveButton()).not.toBeInTheDocument()
  })

  it('shows the language on screen when none is saved', () => {
    render(
      <GeneralSettingsForm
        data={
          {
            USER_GENERAL: { ...mockData.USER_GENERAL, SOGO_U_LANGUAGE: '' },
          } as unknown as UserPreferences
        }
        update={jest.fn()}
      />
    )
    expect(screen.getByLabelText('labels.language.string')).toHaveValue('en')
  })

  it.each([
    [['en'], false],
    [['en', 'fr'], true],
  ])('only offers the served languages (%j)', (locales, hasFrench) => {
    ;(getLocales as jest.Mock).mockReturnValue(locales)
    renderForm()
    expect(screen.getByText('English')).toBeInTheDocument()
    expect(screen.queryByText('Français') !== null).toBe(hasFrench)
  })
})
