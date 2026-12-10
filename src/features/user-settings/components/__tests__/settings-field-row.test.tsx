import { Form } from '@/components/ui/form'
import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { SettingsSelectField, SettingsSwitchField } from '../settings-field-row'

jest.mock('@/components/ui/forms/select-form', () => {
  return function MockSelectForm({ value, onValueChange, options }: any) {
    return (
      <select
        aria-label="select"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
      >
        {options.map((opt: any) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    )
  }
})

interface Values {
  threads: boolean
  format: string
}

function Harness({
  disabled = false,
  onValues,
}: {
  disabled?: boolean
  onValues?: (values: Values) => void
}) {
  const form = useForm<Values>({
    defaultValues: { threads: false, format: 'html' },
  })
  const values = useWatch({ control: form.control }) as Values
  useEffect(() => {
    onValues?.(values)
  }, [values, onValues])
  return (
    <Form {...form}>
      <SettingsSwitchField
        control={form.control}
        name="threads"
        label="Group by thread"
        description="Show conversations"
        disabled={disabled}
      />
      <SettingsSelectField
        control={form.control}
        name="format"
        label="Format"
        options={[
          { value: 'html', label: 'HTML' },
          { value: 'text', label: 'Plain text' },
        ]}
      />
    </Form>
  )
}

describe('SettingsSwitchField', () => {
  it('labels and describes the switch, and updates the form', async () => {
    const onValues = jest.fn()
    render(<Harness onValues={onValues} />)
    const toggle = screen.getByRole('switch', { name: 'Group by thread' })
    expect(toggle).toHaveAccessibleDescription('Show conversations')
    expect(toggle).toHaveAttribute('aria-checked', 'false')

    await userEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-checked', 'true')
    expect(onValues).toHaveBeenLastCalledWith(
      expect.objectContaining({ threads: true })
    )
  })

  it('can be disabled', () => {
    render(<Harness disabled />)
    expect(
      screen.getByRole('switch', { name: 'Group by thread' })
    ).toBeDisabled()
  })
})

describe('SettingsSelectField', () => {
  it('shows the label and updates the form', async () => {
    const onValues = jest.fn()
    render(<Harness onValues={onValues} />)
    expect(screen.getByText('Format')).toBeInTheDocument()

    await userEvent.selectOptions(screen.getByLabelText('select'), 'text')

    expect(onValues).toHaveBeenLastCalledWith(
      expect.objectContaining({ format: 'text' })
    )
  })
})
