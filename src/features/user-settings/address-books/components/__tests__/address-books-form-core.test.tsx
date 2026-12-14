import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AddressBooksForm from '../address-books-form-core'

// next-intl comes from the root __mocks__: t(key) returns the key.

// The API <-> form mapping has its own tests: use form values directly.
jest.mock('../../store/address-books-utils', () => ({
  mapApiToContactGeneralSettings: jest.fn((data) => data),
  mapContactsSettingsToApi: jest.fn((data) => data),
}))

const mockData = {
  creationNotification: false,
  categories: [
    { name: 'CONTACT_COLLEAGUE', color: '#8b5cf6', isDefault: true },
    { name: 'Personal', color: '#3b82f6', isDefault: false },
  ],
}

const renderForm = (
  update = jest.fn().mockResolvedValue({}),
  data: unknown = mockData
) => render(<AddressBooksForm data={data as any} update={update} />)

const saveButton = () =>
  screen.queryByRole('button', { name: 'actions.save.string' })
const notificationSwitch = () =>
  screen.getByRole('switch', { name: 'creation_notification.string' })
const rows = () => screen.getAllByRole('listitem')
const deleteButtons = () =>
  screen.getAllByRole('button', { name: 'accessibility.icon.delete.string' })

describe('AddressBooksForm', () => {
  it('shows a notifications card and a contact labels card', () => {
    renderForm()
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual([
      'sections.notifications.string',
      'list.title.string',
    ])
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(notificationSwitch()).toHaveAttribute('aria-checked', 'false')
    expect(rows()).toHaveLength(2)
  })

  it('shows a built-in label translated, as text and not deletable', () => {
    renderForm()
    const row = rows()[0]
    expect(
      within(row).getByText('labels.CONTACT_COLLEAGUE')
    ).toBeInTheDocument()
    expect(within(row).queryByRole('textbox')).not.toBeInTheDocument()
    expect(within(row).getByText('list.default.string')).toBeInTheDocument()
    expect(deleteButtons()).toHaveLength(1)
    expect(within(rows()[1]).getByRole('textbox')).toHaveAttribute(
      'placeholder',
      'list.name.string'
    )
  })

  it('saves the creation notification, then hides the save bar', async () => {
    const update = jest.fn().mockResolvedValue({})
    renderForm(update)
    expect(saveButton()).not.toBeInTheDocument()

    await userEvent.click(notificationSwitch())
    expect(screen.getByText('unsaved_changes.string')).toBeInTheDocument()
    await userEvent.click(saveButton()!)

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update.mock.calls[0][0]).toMatchObject({
      creationNotification: true,
    })
    await waitFor(() => expect(saveButton()).not.toBeInTheDocument())
    expect(notificationSwitch()).toHaveAttribute('aria-checked', 'true')
  })

  it('deletes a label without saving the form', async () => {
    const update = jest.fn().mockResolvedValue({})
    renderForm(update)

    await userEvent.click(deleteButtons()[0])

    expect(rows()).toHaveLength(1)
    expect(update).not.toHaveBeenCalled()
    expect(saveButton()).toBeEnabled()
  })

  it('adds a label, focuses its name and saves it', async () => {
    const update = jest.fn().mockResolvedValue({})
    renderForm(update)

    await userEvent.click(screen.getByRole('button', { name: 'create.string' }))
    const input = within(rows()[2]).getByRole('textbox')
    expect(input).toHaveFocus()

    await userEvent.type(input, 'Clients')
    await userEvent.click(saveButton()!)

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update.mock.calls[0][0].categories[2]).toMatchObject({
      name: 'Clients',
      isDefault: false,
    })
  })

  it('does not save a label without a name', async () => {
    const update = jest.fn().mockResolvedValue({})
    renderForm(update)

    await userEvent.click(screen.getByRole('button', { name: 'create.string' }))
    await userEvent.click(saveButton()!)

    expect(
      await screen.findByText('validation.label-name-required')
    ).toBeInTheDocument()
    expect(update).not.toHaveBeenCalled()
  })

  it('keeps the changes and the save bar when the save fails', async () => {
    const update = jest.fn().mockRejectedValue(new Error('500'))
    renderForm(update)

    await userEvent.click(notificationSwitch())
    await userEvent.click(saveButton()!)

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(saveButton()).toBeEnabled()
    expect(notificationSwitch()).toHaveAttribute('aria-checked', 'true')
  })

  it('discards the changes', async () => {
    renderForm()

    await userEvent.click(notificationSwitch())
    await userEvent.click(deleteButtons()[0])
    await userEvent.click(
      screen.getByRole('button', { name: 'actions.discard.string' })
    )

    expect(notificationSwitch()).toHaveAttribute('aria-checked', 'false')
    expect(rows()).toHaveLength(2)
    expect(saveButton()).not.toBeInTheDocument()
  })

  it('shows an empty state when there is no label', () => {
    renderForm(undefined, { creationNotification: true, categories: [] })
    expect(screen.getByText('list.empty.string')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })
})
