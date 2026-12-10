import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type React from 'react'
import type { MailForward } from '../../mail-forward-types'
import MailForwardSettingsForm from '../forward-form-core'

// next-intl comes from the root __mocks__: t(key) returns the key.

jest.mock('../forward-email-input', () => ({
  __esModule: true,
  default: ({ tags }: { tags: { value: string }[] }) => (
    <div data-testid="forward-email-input">
      {tags.map((tag) => tag.value).join(',')}
    </div>
  ),
}))

type Props = React.ComponentProps<typeof MailForwardSettingsForm>

const ENABLED: MailForward = {
  enabled: true,
  addresses: ['first@example.com'],
  alwaysSend: false,
  keepCopy: true,
}

const DISABLED: MailForward = {
  enabled: false,
  addresses: [],
  alwaysSend: false,
  keepCopy: false,
}

function mockUpdate(result: () => Promise<MailForward>) {
  return jest.fn((_arg: unknown) => ({ unwrap: result }))
}

function renderForm(
  data: MailForward,
  update = mockUpdate(() => Promise.resolve(data))
) {
  render(
    <MailForwardSettingsForm
      data={data}
      accountId="acc-1"
      update={update as unknown as Props['update']}
    />
  )
  return update
}

const masterSwitch = () =>
  screen.getByRole('switch', { name: 'labels.transfer_incoming.string' })
const saveButton = () =>
  screen.queryByRole('button', { name: 'actions.save.string' })

describe('MailForwardSettingsForm (core)', () => {
  it('starts with the master switch and hides the addresses while off', () => {
    renderForm(DISABLED)

    expect(masterSwitch()).toHaveAttribute('aria-checked', 'false')
    expect(screen.queryByTestId('forward-email-input')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'sections.addresses.string' })
    ).not.toBeInTheDocument()
    expect(screen.getAllByRole('switch')).toHaveLength(1)
  })

  it('shows the addresses and the options as switches when on', () => {
    renderForm(ENABLED)

    expect(
      screen.getByRole('heading', { name: 'sections.addresses.string' })
    ).toBeInTheDocument()
    expect(screen.getByTestId('forward-email-input')).toHaveTextContent(
      'first@example.com'
    )
    expect(
      screen.getByRole('switch', { name: 'labels.always_forward.string' })
    ).toHaveAttribute('aria-checked', 'false')
    expect(
      screen.getByRole('switch', { name: 'labels.keep_copy.string' })
    ).toHaveAttribute('aria-checked', 'true')
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  })

  it('shows the save bar only once a setting changes', async () => {
    renderForm(DISABLED)
    expect(saveButton()).not.toBeInTheDocument()

    await userEvent.click(masterSwitch())

    expect(screen.getByTestId('forward-email-input')).toBeInTheDocument()
    expect(screen.getByText('unsaved_changes.string')).toBeInTheDocument()
    expect(saveButton()).toBeEnabled()
  })

  it('requires an address when forwarding is turned on', async () => {
    const update = renderForm(DISABLED)

    await userEvent.click(masterSwitch())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await userEvent.click(saveButton()!)

    expect(
      await screen.findByText('errors.validation.addresses_required.string')
    ).toBeInTheDocument()
    expect(update).not.toHaveBeenCalled()
  })

  it('saves the changes, then hides the save bar', async () => {
    const update = renderForm(ENABLED)

    await userEvent.click(
      screen.getByRole('switch', { name: 'labels.always_forward.string' })
    )
    await userEvent.click(saveButton()!)

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update.mock.calls[0]).toEqual([
      {
        accountId: 'acc-1',
        forward: expect.objectContaining({
          enabled: true,
          addresses: ['first@example.com'],
          alwaysSend: true,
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

    await userEvent.click(
      screen.getByRole('switch', { name: 'labels.keep_copy.string' })
    )
    await userEvent.click(saveButton()!)

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(saveButton()).toBeEnabled()
    expect(
      screen.getByRole('switch', { name: 'labels.keep_copy.string' })
    ).toHaveAttribute('aria-checked', 'false')
  })

  it('discards the changes', async () => {
    renderForm(DISABLED)

    await userEvent.click(masterSwitch())
    await userEvent.click(
      screen.getByRole('button', { name: 'actions.discard.string' })
    )

    expect(masterSwitch()).toHaveAttribute('aria-checked', 'false')
    expect(screen.queryByTestId('forward-email-input')).not.toBeInTheDocument()
    expect(saveButton()).not.toBeInTheDocument()
  })
})
