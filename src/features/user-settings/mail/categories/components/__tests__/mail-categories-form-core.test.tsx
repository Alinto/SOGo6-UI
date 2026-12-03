import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MailCategoriesForm from '../mail-categories-form-core'

// next-intl comes from the root __mocks__: t(key) returns the key.

// The API <-> form mapping has its own tests: use form values directly.
jest.mock('../../../store/mail-utils', () => ({
  mapApiToMailCategorySettings: jest.fn((data) => data),
  mapMailCategorySettingsToApi: jest.fn((data) => data),
}))

const mockData = {
  categories: [
    { name: '$label2', color: '#8b5cf6', isDefault: true },
    { name: 'Personal', color: '#3b82f6', isDefault: false },
  ],
}

const renderForm = (
  update = jest.fn().mockResolvedValue({}),
  data: unknown = mockData
) => render(<MailCategoriesForm data={data as any} update={update} />)

const saveButton = () =>
  screen.queryByRole('button', { name: 'actions.save.string' })
const rows = () => screen.getAllByRole('listitem')
const deleteButtons = () =>
  screen.getAllByRole('button', { name: 'accessibility.icon.delete.string' })

describe('MailCategoriesForm', () => {
  it('lists the labels in a titled card, without a page title', () => {
    renderForm()
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual([
      'list.title.string',
    ])
    expect(rows()).toHaveLength(2)
  })

  it('shows a built-in label translated, read-only and not deletable', () => {
    renderForm()
    const row = rows()[0]
    expect(within(row).getByRole('textbox')).toHaveValue('labels.$label2')
    expect(within(row).getByRole('textbox')).toHaveAttribute('readonly')
    expect(within(row).getByText('list.default.string')).toBeInTheDocument()
    expect(within(row).queryAllByRole('button', { name: /delete/ })).toEqual([])
    expect(deleteButtons()).toHaveLength(1)
  })

  it('uses a translated placeholder for the name of a custom label', () => {
    renderForm()
    expect(within(rows()[1]).getByRole('textbox')).toHaveAttribute(
      'placeholder',
      'list.name.string'
    )
  })

  it('deletes a label without saving, then shows the save bar', async () => {
    const update = jest.fn().mockResolvedValue({})
    renderForm(update)
    expect(saveButton()).not.toBeInTheDocument()

    await userEvent.click(deleteButtons()[0])

    expect(rows()).toHaveLength(1)
    expect(update).not.toHaveBeenCalled()
    expect(screen.getByText('unsaved_changes.string')).toBeInTheDocument()
    expect(saveButton()).toBeEnabled()
  })

  it('adds a label, focuses its name and saves it', async () => {
    const update = jest.fn().mockResolvedValue({})
    renderForm(update)

    await userEvent.click(screen.getByRole('button', { name: 'create.string' }))
    const input = within(rows()[2]).getByRole('textbox')
    expect(input).toHaveFocus()

    await userEvent.type(input, 'Urgent')
    await userEvent.click(saveButton()!)

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update.mock.calls[0][0].categories).toHaveLength(3)
    expect(update.mock.calls[0][0].categories[2]).toMatchObject({
      name: 'Urgent',
      isDefault: false,
    })
    await waitFor(() => expect(saveButton()).not.toBeInTheDocument())
    expect(rows()).toHaveLength(3)
  })

  it('does not save a label without a name', async () => {
    const update = jest.fn().mockResolvedValue({})
    renderForm(update)

    await userEvent.click(screen.getByRole('button', { name: 'create.string' }))
    await userEvent.click(saveButton()!)

    expect(
      await screen.findByText('labels.validation.label-name-required')
    ).toBeInTheDocument()
    expect(update).not.toHaveBeenCalled()
  })

  it('keeps the changes and the save bar when the save fails', async () => {
    const update = jest.fn().mockRejectedValue(new Error('500'))
    renderForm(update)

    await userEvent.click(deleteButtons()[0])
    await userEvent.click(saveButton()!)

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(saveButton()).toBeEnabled()
    expect(rows()).toHaveLength(1)
  })

  it('discards the changes', async () => {
    renderForm()

    await userEvent.click(deleteButtons()[0])
    await userEvent.click(
      screen.getByRole('button', { name: 'actions.discard.string' })
    )

    expect(rows()).toHaveLength(2)
    expect(saveButton()).not.toBeInTheDocument()
  })

  it('edits the display label of a migrated label, not its IMAP keyword', async () => {
    const update = jest.fn().mockResolvedValue({})
    renderForm(update, {
      categories: [
        {
          name: 'urgent_client',
          color: '#14b8a6',
          isDefault: false,
          label: 'Urgent client',
        },
      ],
    })

    const input = within(rows()[0]).getByRole('textbox')
    expect(input).toHaveValue('Urgent client')

    await userEvent.clear(input)
    await userEvent.type(input, 'Key client')
    await userEvent.click(saveButton()!)

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update.mock.calls[0][0].categories[0]).toMatchObject({
      name: 'urgent_client',
      label: 'Key client',
    })
  })

  it('shows an empty state when there is no label', () => {
    renderForm(undefined, { categories: [] })
    expect(screen.getByText('list.empty.string')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })
})
