import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type React from 'react'
import type { MailVacation } from '../../mail-vacation-types'
import { createEmptyVacation } from '../../mail-vacation-utils'
import MailVacationSettingsForm from '../vacation-form-core'

// next-intl comes from the root __mocks__: t(key) returns the key.

type Props = React.ComponentProps<typeof MailVacationSettingsForm>

jest.mock('@/components/ui/dates/date-range-picker-form', () => ({
  DatePickerWithRangeForm: ({ name }: { name: string }) => (
    <div data-testid={`date-picker-${name}`} />
  ),
}))

jest.mock('../vacation-time-range-field', () => ({
  __esModule: true,
  default: () => <div data-testid="time-range-field" />,
}))

jest.mock('../vacation-weekday-toggle', () => ({
  __esModule: true,
  default: () => <div data-testid="weekday-toggle" />,
}))

const ENABLED: MailVacation = {
  ...createEmptyVacation(),
  enabled: true,
  autoReplyText: 'Away',
}

function mockUpdate(result: () => Promise<MailVacation>) {
  return jest.fn((_arg: unknown) => ({ unwrap: result }))
}

function renderForm(
  data: MailVacation,
  {
    update = mockUpdate(() => Promise.resolve(data)),
    vacationAllowResponseAlways = false,
  }: {
    update?: ReturnType<typeof mockUpdate>
    vacationAllowResponseAlways?: boolean
  } = {}
) {
  const result = render(
    <MailVacationSettingsForm
      data={data}
      accountId="0"
      timezone="Europe/Paris"
      vacationAllowResponseAlways={vacationAllowResponseAlways}
      update={update as unknown as Props['update']}
    />
  )
  return { update, ...result }
}

const masterSwitch = () =>
  screen.getByRole('switch', { name: 'auto_reply.enable.string' })
const messageInput = () => screen.getByLabelText('auto_reply.message.string')
const saveButton = () =>
  screen.queryByRole('button', { name: 'actions.save.string' })

describe('MailVacationSettingsForm (core)', () => {
  it('starts with the master switch and hides the other cards while off', () => {
    renderForm(createEmptyVacation())

    expect(masterSwitch()).toHaveAttribute('aria-checked', 'false')
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
    expect(
      screen.queryByLabelText('auto_reply.message.string')
    ).not.toBeInTheDocument()
  })

  it('shows the auto reply, schedule and options cards when on', () => {
    renderForm(ENABLED)

    expect(
      screen.getAllByRole('heading').map((heading) => heading.textContent)
    ).toEqual([
      'sections.auto_reply.string',
      'sections.schedule.string',
      'sections.options.string',
    ])
    expect(messageInput()).toHaveValue('Away')
  })

  it('shows each schedule control only when its switch is on', async () => {
    renderForm(ENABLED)
    expect(
      screen.queryByTestId('date-picker-constraints.dateRange')
    ).not.toBeInTheDocument()
    expect(screen.queryByTestId('time-range-field')).not.toBeInTheDocument()
    expect(screen.queryByTestId('weekday-toggle')).not.toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('switch', {
        name: 'auto_reply.constraints.enable.range.string',
      })
    )
    await userEvent.click(
      screen.getByRole('switch', {
        name: 'auto_reply.constraints.enable.hours.string',
      })
    )
    await userEvent.click(
      screen.getByRole('switch', {
        name: 'auto_reply.constraints.enable.days.string',
      })
    )

    expect(
      screen.getByTestId('date-picker-constraints.dateRange')
    ).toBeInTheDocument()
    expect(screen.getByTestId('time-range-field')).toBeInTheDocument()
    expect(screen.getByTestId('weekday-toggle')).toBeInTheDocument()
  })

  it('shows the always send switch only when the domain allows it', () => {
    const { rerender, update } = renderForm(ENABLED)
    expect(
      screen.queryByRole('switch', {
        name: 'auto_reply.response.send_always.label.string',
      })
    ).not.toBeInTheDocument()

    rerender(
      <MailVacationSettingsForm
        data={ENABLED}
        accountId="0"
        vacationAllowResponseAlways
        update={update as unknown as Props['update']}
      />
    )

    expect(
      screen.getByRole('switch', {
        name: 'auto_reply.response.send_always.label.string',
      })
    ).toBeInTheDocument()
  })

  it('requires a message when the auto reply is turned on', async () => {
    const { update } = renderForm(createEmptyVacation())

    await userEvent.click(masterSwitch())
    expect(screen.getByText('unsaved_changes.string')).toBeInTheDocument()
    await userEvent.click(saveButton()!)

    expect(
      await screen.findByText('errors.validation.message_required.string')
    ).toBeInTheDocument()
    expect(update).not.toHaveBeenCalled()
  })

  it('saves the changes, then hides the save bar', async () => {
    const { update } = renderForm(ENABLED)
    expect(saveButton()).not.toBeInTheDocument()

    await userEvent.type(messageInput(), ' until Monday')
    await userEvent.click(saveButton()!)

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update.mock.calls[0][0]).toMatchObject({
      accountId: '0',
      timezone: 'Europe/Paris',
      vacation: { enabled: true, autoReplyText: 'Away until Monday' },
    })
    await waitFor(() => expect(saveButton()).not.toBeInTheDocument())
  })

  it('keeps the changes and the save bar when the save fails', async () => {
    const { update } = renderForm(ENABLED, {
      update: mockUpdate(() => Promise.reject(new Error('500'))),
    })

    await userEvent.type(messageInput(), '!')
    await userEvent.click(saveButton()!)

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(saveButton()).toBeEnabled()
    expect(messageInput()).toHaveValue('Away!')
  })

  it('discards the changes', async () => {
    renderForm(createEmptyVacation())

    await userEvent.click(masterSwitch())
    await userEvent.click(
      screen.getByRole('button', { name: 'actions.discard.string' })
    )

    expect(masterSwitch()).toHaveAttribute('aria-checked', 'false')
    expect(saveButton()).not.toBeInTheDocument()
  })
})
