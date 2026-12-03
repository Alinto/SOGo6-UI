import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CalendarCategoriesForm from '../calendar-categories-form-core'

// next-intl comes from the root __mocks__: t(key) returns the key.

// The API <-> form mapping has its own tests: use form values directly.
jest.mock('../../../store/calendar-utils', () => ({
  mapApiToCalendarCategorySettings: jest.fn((data) => data),
  mapCalendarCategorySettingsToApi: jest.fn((data) => data),
}))

const mockData = {
  categories: [
    { name: 'CAL_BUSINESS', color: '#8b5cf6', isDefault: true },
    { name: 'Personal', color: '#3b82f6', isDefault: false },
  ],
}

const renderForm = (
  update = jest.fn().mockResolvedValue({}),
  data: unknown = mockData
) => render(<CalendarCategoriesForm data={data as any} update={update} />)

const saveButton = () =>
  screen.queryByRole('button', { name: 'actions.save.string' })
const rows = () => screen.getAllByRole('listitem')
const deleteButtons = () =>
  screen.getAllByRole('button', {
    name: 'labels.accessibility.icon.delete.string',
  })

describe('CalendarCategoriesForm', () => {
  it('lists the labels in a titled card, without a page title', () => {
    renderForm()
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual([
      'labels.list.title.string',
    ])
    expect(rows()).toHaveLength(2)
  })

  it('shows a built-in label translated, read-only and not deletable', () => {
    renderForm()
    const row = rows()[0]
    expect(within(row).getByRole('textbox')).toHaveValue('labels.CAL_BUSINESS')
    expect(within(row).getByRole('textbox')).toHaveAttribute('readonly')
    expect(
      within(row).getByText('labels.list.default.string')
    ).toBeInTheDocument()
    expect(within(row).queryAllByRole('button', { name: /delete/ })).toEqual([])
    expect(deleteButtons()).toHaveLength(1)
  })

  it('uses a translated placeholder for the name of a custom label', () => {
    renderForm()
    expect(within(rows()[1]).getByRole('textbox')).toHaveAttribute(
      'placeholder',
      'labels.list.name.string'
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

    await userEvent.click(
      screen.getByRole('button', { name: 'labels.create.string' })
    )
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

    await userEvent.click(
      screen.getByRole('button', { name: 'labels.create.string' })
    )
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

  it('shows an empty state when there is no label', () => {
    renderForm(undefined, { categories: [] })
    expect(screen.getByText('labels.list.empty.string')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })
})
