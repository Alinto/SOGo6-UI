import '@testing-library/jest-dom'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { MailFilter } from '../../mail-filters-types'
import { createEmptyFilter } from '../../mail-filters-utils'
import MailFiltersSettingsForm from '../filters-form-core'

// next-intl comes from the root __mocks__: t(key) returns the key.

jest.mock('@/components/dnd/sortable-container', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="sortable-container">{children}</div>
  ),
}))

jest.mock('@dnd-kit/sortable', () => ({
  useSortable: () => ({
    attributes: {},
    listeners: {},
    setNodeRef: jest.fn(),
    transform: null,
    transition: undefined,
    isDragging: false,
  }),
}))

jest.mock('../filter-line-form', () => ({
  __esModule: true,
  default: ({
    onEdit,
    onDelete,
  }: {
    onEdit: () => void
    onDelete: () => void
  }) => (
    <div data-testid="filter-line">
      <button type="button" onClick={onEdit}>
        Edit
      </button>
      <button type="button" onClick={onDelete}>
        Delete
      </button>
    </div>
  ),
}))

jest.mock('../filter-form', () => ({
  __esModule: true,
  default: ({
    open,
    onSave,
  }: {
    open: boolean
    onSave: (filter: MailFilter) => void
  }) =>
    open ? (
      <button
        type="button"
        data-testid="dialog-save"
        onClick={() =>
          onSave({
            ...createEmptyFilter(),
            id: 'f2',
            name: 'New filter',
            rules: [
              { id: 'r2', field: 'subject', condition: 'CONTAINS', value: 'x' },
            ],
            actions: [{ id: 'a2', action: 'keep', value: '' }],
          })
        }
      >
        Save dialog
      </button>
    ) : null,
}))

const sampleFilters: MailFilter[] = [
  {
    ...createEmptyFilter(),
    id: 'f1',
    name: 'Filter 1',
    rules: [
      {
        id: 'r1',
        field: 'from',
        condition: 'CONTAINS',
        value: 'test@example.com',
      },
    ],
    actions: [{ id: 'a1', action: 'keep', value: '' }],
  },
]

function mockUpdate(result: () => Promise<MailFilter[]>) {
  return jest.fn((_arg: unknown) => ({ unwrap: result }))
}

function renderForm(
  data: MailFilter[],
  update = mockUpdate(() => Promise.resolve(data))
) {
  render(
    <MailFiltersSettingsForm
      data={data}
      accountId="0"
      update={
        update as unknown as React.ComponentProps<
          typeof MailFiltersSettingsForm
        >['update']
      }
    />
  )
  return update
}

const addButton = () =>
  screen.getByRole('button', { name: 'list.add_filter.string' })
const saveButton = () =>
  screen.queryByRole('button', { name: 'actions.save.string' })

describe('MailFiltersSettingsForm', () => {
  it('shows an empty state inside the card when there are no filters', () => {
    renderForm([])

    expect(
      screen.getByRole('heading', { name: 'list.section_title.string' })
    ).toBeInTheDocument()
    expect(screen.getByText('empty_state.title.string')).toBeInTheDocument()
    expect(addButton()).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('lists the filters as list items', () => {
    renderForm(sampleFilters)

    const list = screen.getByRole('list')
    expect(within(list).getAllByRole('listitem')).toHaveLength(1)
    expect(screen.getByTestId('filter-line')).toBeInTheDocument()
    expect(saveButton()).not.toBeInTheDocument()
  })

  it('adds a filter from the dialog and shows the save bar', async () => {
    renderForm(sampleFilters)

    await userEvent.click(addButton())
    await userEvent.click(screen.getByTestId('dialog-save'))

    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('unsaved_changes.string')).toBeInTheDocument()
    expect(saveButton()).toBeEnabled()
  })

  it('removes a filter after confirmation', async () => {
    renderForm(sampleFilters)

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await userEvent.click(
      screen.getByRole('button', {
        name: 'list.delete_confirm.confirm.string',
      })
    )

    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
    expect(screen.getByText('empty_state.title.string')).toBeInTheDocument()
    expect(saveButton()).toBeEnabled()
  })

  it('saves the list, then hides the save bar', async () => {
    const update = renderForm(sampleFilters)

    await userEvent.click(addButton())
    await userEvent.click(screen.getByTestId('dialog-save'))
    await userEvent.click(saveButton()!)

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update.mock.calls[0][0]).toMatchObject({
      accountId: '0',
      filters: [{ name: 'Filter 1' }, { name: 'New filter' }],
    })
    await waitFor(() => expect(saveButton()).not.toBeInTheDocument())
  })

  it('keeps the changes and the save bar when the save fails', async () => {
    const update = renderForm(
      sampleFilters,
      mockUpdate(() => Promise.reject(new Error('500')))
    )

    await userEvent.click(addButton())
    await userEvent.click(screen.getByTestId('dialog-save'))
    await userEvent.click(saveButton()!)

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(saveButton()).toBeEnabled()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('discards the changes', async () => {
    renderForm(sampleFilters)

    await userEvent.click(addButton())
    await userEvent.click(screen.getByTestId('dialog-save'))
    await userEvent.click(
      screen.getByRole('button', { name: 'actions.discard.string' })
    )

    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    expect(saveButton()).not.toBeInTheDocument()
  })
})
