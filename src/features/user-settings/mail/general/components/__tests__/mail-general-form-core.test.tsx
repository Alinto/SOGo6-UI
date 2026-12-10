import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MailGeneralSettingsForm from '../mail-general-form-core'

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

// The API <-> form mapping has its own tests: use form values directly.
jest.mock('../../../store/mail-utils', () => ({
  mapApiToMailGeneralSettings: jest.fn((data) => data),
  mapMailGeneralSettingsToApi: jest.fn((data) => data),
}))

const mockData = {
  composeMailWindow: 'popup',
  collectUnknownAddresses: false,
  collectUnknownAddressbookName: 'Collected',
  countAllUnseen: false,
  sortByThreads: false,
  hideInlineAttachments: false,
  autoMarkAsReadDelay: 5,
  forwardMessages: 'inline',
  startReply: 'above',
  placeSignature: 'below',
  signOnNew: true,
  signOnReply: false,
  signOnForward: false,
  composeIn: 'html',
  attachmentPosition: 'below',
  mailAllowReceipt: false,
  mailfolderSubscribe: false,
}

const renderForm = (update = jest.fn().mockResolvedValue({}), data = {}) =>
  render(
    <MailGeneralSettingsForm
      data={{ ...mockData, ...data } as any}
      update={update}
    />
  )

const sortSwitch = () =>
  screen.getByRole('switch', { name: 'sort_messages_by_threads.string' })

describe('MailGeneralSettingsForm', () => {
  it('groups the settings in four titled sections', () => {
    renderForm()
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    ).toEqual([
      'sections.reading.string',
      'sections.composing.string',
      'sections.replies.string',
      'sections.signature.string',
    ])
  })

  it('uses labelled switches that reflect the saved values', () => {
    renderForm()
    expect(sortSwitch()).toHaveAttribute('aria-checked', 'false')
    expect(
      screen.getByRole('switch', { name: 'sign_on.new.string' })
    ).toHaveAttribute('aria-checked', 'true')
    expect(screen.getAllByRole('switch')).toHaveLength(9)
  })

  it('shows the save bar only once a setting changes', async () => {
    renderForm()
    expect(
      screen.queryByRole('button', { name: 'actions.save.string' })
    ).not.toBeInTheDocument()

    await userEvent.click(sortSwitch())

    expect(screen.getByText('unsaved_changes.string')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'actions.save.string' })
    ).toBeEnabled()
  })

  it('saves the changed values, then hides the save bar', async () => {
    const update = jest.fn().mockResolvedValue({})
    renderForm(update)

    await userEvent.click(sortSwitch())
    await userEvent.click(
      screen.getByRole('button', { name: 'actions.save.string' })
    )

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update.mock.calls[0][0]).toMatchObject({ sortByThreads: true })
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'actions.save.string' })
      ).not.toBeInTheDocument()
    )
    expect(sortSwitch()).toHaveAttribute('aria-checked', 'true')
  })

  it('keeps the changes and the save bar when the save fails', async () => {
    const update = jest.fn().mockRejectedValue(new Error('500'))
    renderForm(update)

    await userEvent.click(sortSwitch())
    await userEvent.click(
      screen.getByRole('button', { name: 'actions.save.string' })
    )

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(
      screen.getByRole('button', { name: 'actions.save.string' })
    ).toBeEnabled()
    expect(sortSwitch()).toHaveAttribute('aria-checked', 'true')
  })

  it('discards the changes', async () => {
    renderForm()

    await userEvent.click(sortSwitch())
    await userEvent.click(
      screen.getByRole('button', { name: 'actions.discard.string' })
    )

    expect(sortSwitch()).toHaveAttribute('aria-checked', 'false')
    expect(
      screen.queryByRole('button', { name: 'actions.save.string' })
    ).not.toBeInTheDocument()
  })

  it('asks for the address book name only when new recipients are saved', async () => {
    renderForm()
    expect(
      screen.queryByLabelText('collect_unknown_addressbook_name.string')
    ).not.toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('switch', { name: 'collect_unknown_addresses.string' })
    )

    expect(
      screen.getByLabelText('collect_unknown_addressbook_name.string')
    ).toHaveValue('Collected')
  })

  it('offers only forward formats the schema (and server) accept', () => {
    const { schema } = jest.requireActual('../mail-general-schema')
    renderForm()

    const select = screen
      .getAllByTestId('select')
      .find((el) => el.textContent?.includes('forward_messages.as_attachment'))
    const values = Array.from(select!.querySelectorAll('option')).map(
      (option) => option.value
    )

    expect(values).toEqual(['inline', 'attachment'])
    for (const value of values) {
      expect(schema.shape.forwardMessages.safeParse(value).success).toBe(true)
    }
  })
})
