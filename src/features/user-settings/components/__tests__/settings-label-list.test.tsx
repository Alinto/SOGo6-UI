import { Form } from '@/components/ui/form'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useForm } from 'react-hook-form'
import {
  LABEL_COLORS,
  SettingsLabelList,
  type SettingsLabel,
  type SettingsLabelListMessages,
} from '../settings-label-list'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, string>) =>
    key === 'value' ? `${values?.label}: ${values?.color}` : key,
}))

const messages: SettingsLabelListMessages = {
  title: 'Mail labels',
  add: 'Add label',
  empty: 'No labels yet.',
  defaultHint: 'Default',
  nameLabel: 'Label name',
  untitled: 'new label',
  colorLabel: (name) => `Color of ${name}`,
  deleteLabel: (name) => `Delete ${name}`,
  defaultName: (name) => (name === 'Work' ? 'Travail' : name),
}

const LABELS: SettingsLabel[] = [
  { name: 'Work', color: '#ef4444', isDefault: true },
  { name: 'Personal', color: '#3b82f6', isDefault: false },
]

function Harness({
  labels = LABELS,
  onSubmit = jest.fn(),
}: {
  labels?: SettingsLabel[]
  onSubmit?: (values: { categories: SettingsLabel[] }) => void
}) {
  const form = useForm({ defaultValues: { categories: labels } })
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <SettingsLabelList control={form.control} messages={messages} />
        <button type="submit">Save</button>
      </form>
    </Form>
  )
}

describe('SettingsLabelList', () => {
  it('shows a titled card with one list item per label', () => {
    render(<Harness />)
    expect(
      screen.getByRole('heading', { name: 'Mail labels' })
    ).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('shows a built-in label as plain text, translated, with a lock', () => {
    render(<Harness />)
    const row = screen.getAllByRole('listitem')[0]
    const name = within(row).getByText('Travail')

    expect(
      within(row).queryByRole('textbox', { name: 'Label name' })
    ).not.toBeInTheDocument()
    expect(name).toHaveAccessibleDescription('Default')
    expect(within(row).getByTitle('Default')).toBeInTheDocument()
    expect(
      within(row).queryByRole('button', { name: /delete/i })
    ).not.toBeInTheDocument()
  })

  it('lets a custom label be renamed and deleted', async () => {
    render(<Harness />)
    const row = screen.getAllByRole('listitem')[1]
    const input = within(row).getByRole('textbox', { name: 'Label name' })

    expect(input).toHaveValue('Personal')
    expect(input).toHaveAttribute('placeholder', 'Label name')
    expect(input).not.toHaveAttribute('readonly')

    await userEvent.clear(input)
    await userEvent.type(input, 'Home')

    expect(
      within(row).getByRole('button', { name: 'Delete Home' })
    ).toBeInTheDocument()
  })

  it('names the colour button of each label', () => {
    render(<Harness />)
    expect(
      screen.getByRole('button', { name: /^Color of Travail: / })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /^Color of Personal: / })
    ).toBeInTheDocument()
  })

  it('deletes a label without submitting the form', async () => {
    const onSubmit = jest.fn()
    render(<Harness onSubmit={onSubmit} />)

    const remove = screen.getByRole('button', { name: 'Delete Personal' })
    expect(remove).toHaveAttribute('type', 'button')
    await userEvent.click(remove)

    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('adds an empty label and focuses its name', async () => {
    const onSubmit = jest.fn()
    render(<Harness onSubmit={onSubmit} />)

    await userEvent.click(screen.getByRole('button', { name: 'Add label' }))

    const rows = screen.getAllByRole('listitem')
    expect(rows).toHaveLength(3)
    const input = within(rows[2]).getByRole('textbox', { name: 'Label name' })
    expect(input).toHaveValue('')
    expect(input).toHaveFocus()
    expect(
      within(rows[2]).getByRole('button', { name: 'Delete new label' })
    ).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()

    await userEvent.type(input, 'Urgent')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(onSubmit.mock.calls[0][0].categories[2]).toEqual({
      name: 'Urgent',
      color: LABEL_COLORS[0],
      isDefault: false,
    })
  })

  it('shows an empty state when there is no label', async () => {
    render(<Harness labels={[]} />)

    expect(screen.getByText('No labels yet.')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Add label' }))

    expect(screen.queryByText('No labels yet.')).not.toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
  })
})
