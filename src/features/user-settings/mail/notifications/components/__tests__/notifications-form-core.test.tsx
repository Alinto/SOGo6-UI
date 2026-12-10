import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type React from 'react'
import type { MailNotification } from '../../mail-notifications-type'
import MailNotificationsSettingForm from '../notifications-form-core'

// next-intl comes from the root __mocks__: t(key) returns the key.

jest.mock('@/features/user-settings/components/tagged-email-input', () => ({
  __esModule: true,
  default: ({
    tags,
    handleAdd,
  }: {
    tags: { value: string }[]
    handleAdd: (value: string) => boolean
  }) => (
    <div data-testid="notifications-email-input">
      {tags.map((tag) => tag.value).join(',')}
      <button type="button" onClick={() => handleAdd('new@example.com')}>
        add-address
      </button>
    </div>
  ),
}))

type Props = React.ComponentProps<typeof MailNotificationsSettingForm>

const ENABLED: MailNotification = {
  enabled: true,
  addresses: ['first@example.com'],
  message: 'A filter matched',
}

const DISABLED: MailNotification = {
  enabled: false,
  addresses: [],
  message: '',
}

function mockUpdate(result: () => Promise<MailNotification>) {
  return jest.fn((_arg: unknown) => ({ unwrap: result }))
}

function renderForm(
  data: MailNotification,
  update = mockUpdate(() => Promise.resolve(data))
) {
  render(
    <MailNotificationsSettingForm
      data={data}
      accountId="acc-1"
      update={update as unknown as Props['update']}
    />
  )
  return update
}

const masterSwitch = () =>
  screen.getByRole('switch', { name: 'labels.enabled.string' })
const messageInput = () => screen.getByLabelText('labels.message.string')
const saveButton = () =>
  screen.queryByRole('button', { name: 'actions.save.string' })

describe('MailNotificationsSettingForm (core)', () => {
  it('starts with the master switch and hides the details while off', () => {
    renderForm(DISABLED)

    expect(masterSwitch()).toHaveAttribute('aria-checked', 'false')
    expect(
      screen.queryByTestId('notifications-email-input')
    ).not.toBeInTheDocument()
    expect(
      screen.queryByLabelText('labels.message.string')
    ).not.toBeInTheDocument()
  })

  it('shows the addresses and the message when on', () => {
    renderForm(ENABLED)

    expect(
      screen.getByRole('heading', { name: 'sections.details.string' })
    ).toBeInTheDocument()
    expect(screen.getByTestId('notifications-email-input')).toHaveTextContent(
      'first@example.com'
    )
    expect(messageInput()).toHaveValue('A filter matched')
  })

  it('shows the save bar only once a setting changes', async () => {
    renderForm(ENABLED)
    expect(saveButton()).not.toBeInTheDocument()

    await userEvent.type(messageInput(), '!')

    expect(screen.getByText('unsaved_changes.string')).toBeInTheDocument()
    expect(saveButton()).toBeEnabled()
  })

  it('requires addresses and a message when turned on', async () => {
    const update = renderForm(DISABLED)

    await userEvent.click(masterSwitch())
    await userEvent.click(saveButton()!)

    expect(
      await screen.findByText('errors.validation.addresses_required.string')
    ).toBeInTheDocument()
    expect(
      screen.getByText('errors.validation.message_required.string')
    ).toBeInTheDocument()
    expect(update).not.toHaveBeenCalled()
  })

  it('saves the changes, then hides the save bar', async () => {
    const update = renderForm(ENABLED)

    await userEvent.click(screen.getByRole('button', { name: 'add-address' }))
    await userEvent.click(saveButton()!)

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update.mock.calls[0]).toEqual([
      {
        accountId: 'acc-1',
        notification: expect.objectContaining({
          enabled: true,
          addresses: ['first@example.com', 'new@example.com'],
          message: 'A filter matched',
        }),
      },
    ])
    await waitFor(() => expect(saveButton()).not.toBeInTheDocument())
  })

  it('keeps the changes and the save bar when the save fails', async () => {
    const update = renderForm(
      ENABLED,
      mockUpdate(() => Promise.reject(new Error('500')))
    )

    await userEvent.type(messageInput(), '!')
    await userEvent.click(saveButton()!)

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(saveButton()).toBeEnabled()
    expect(messageInput()).toHaveValue('A filter matched!')
  })

  it('discards the changes', async () => {
    renderForm(DISABLED)

    await userEvent.click(masterSwitch())
    await userEvent.click(
      screen.getByRole('button', { name: 'actions.discard.string' })
    )

    expect(masterSwitch()).toHaveAttribute('aria-checked', 'false')
    expect(saveButton()).not.toBeInTheDocument()
  })
})
