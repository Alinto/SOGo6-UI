import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { format, startOfDay } from 'date-fns'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en',
}))

import { Dialog, DialogContent } from '@/components/ui/dialog'
import DateTimePicker, {
  formatDateTimeValue,
  parseDateTimeValue,
} from '../date-time-picker'

describe('date-time-picker values', () => {
  it('parses both formats, and a date-only value in datetime mode', () => {
    expect(parseDateTimeValue('2026-12-14T09:30', 'datetime')).toEqual(
      new Date(2026, 11, 14, 9, 30)
    )
    expect(parseDateTimeValue('2026-12-14', 'date')).toEqual(
      new Date(2026, 11, 14)
    )
    expect(parseDateTimeValue('2026-12-14', 'datetime')).toEqual(
      new Date(2026, 11, 14, 0, 0)
    )
    expect(parseDateTimeValue('', 'date')).toBeNull()
    expect(parseDateTimeValue('garbage', 'date')).toBeNull()
  })

  it('formats like the native inputs', () => {
    const date = new Date(2026, 11, 14, 9, 5)
    expect(formatDateTimeValue(date, 'datetime')).toBe('2026-12-14T09:05')
    expect(formatDateTimeValue(date, 'date')).toBe('2026-12-14')
    expect(formatDateTimeValue(null, 'date')).toBe('')
  })
})

describe('DateTimePicker', () => {
  it('shows the placeholder without a value', () => {
    render(<DateTimePicker value="" onChange={jest.fn()} data-testid="dp" />)
    expect(screen.getByTestId('dp')).toHaveTextContent(
      'date-time-picker.placeholder'
    )
    expect(screen.queryByTestId('dp-clear')).not.toBeInTheDocument()
  })

  it('shows a localized label and exposes the raw value', () => {
    render(
      <DateTimePicker
        value="2026-12-14T09:30"
        onChange={jest.fn()}
        data-testid="dp"
      />
    )
    expect(screen.getByTestId('dp')).toHaveTextContent('Dec 14, 2026')
    expect(screen.getByTestId('dp')).toHaveAttribute(
      'data-value',
      '2026-12-14T09:30'
    )
  })

  it('is named by its label and its value', () => {
    render(
      <>
        <label id="due-label" htmlFor="due">
          Due
        </label>
        <DateTimePicker
          id="due"
          mode="date"
          value="2026-12-14"
          onChange={jest.fn()}
        />
        <DateTimePicker
          aria-label="Start"
          mode="date"
          value="2026-12-15"
          onChange={jest.fn()}
        />
      </>
    )
    expect(
      screen.getByRole('button', { name: 'Due December 14th, 2026' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Start December 15th, 2026' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'date-time-picker.clear Due' })
    ).toBeInTheDocument()
  })

  it('opens on the chosen day, even inside a dialog', async () => {
    render(
      <Dialog open>
        <DialogContent>
          <DateTimePicker
            value="2026-12-14T09:30"
            onChange={jest.fn()}
            data-testid="dp"
          />
        </DialogContent>
      </Dialog>
    )
    screen.getByTestId('dp').focus()
    await userEvent.keyboard('{Enter}')
    expect(document.activeElement).toHaveTextContent('14')
  })

  it('does not show the focus on a day to mouse users', async () => {
    render(
      <DateTimePicker
        value="2026-12-14T09:30"
        onChange={jest.fn()}
        data-testid="dp"
      />
    )
    await userEvent.click(screen.getByTestId('dp'))
    expect(await screen.findByRole('grid')).toBeInTheDocument()
    expect(document.activeElement).not.toHaveTextContent(/^14$/)
  })

  it('clears the value', async () => {
    const onChange = jest.fn()
    render(
      <DateTimePicker
        value="2026-12-14"
        mode="date"
        onChange={onChange}
        data-testid="dp"
      />
    )
    await userEvent.click(screen.getByTestId('dp-clear'))
    expect(onChange).toHaveBeenCalledWith('')
  })

  it('applies the Tomorrow shortcut, keeping the default hour', async () => {
    const onChange = jest.fn()
    render(
      <DateTimePicker value="" onChange={onChange} shortcuts data-testid="dp" />
    )
    await userEvent.click(screen.getByTestId('dp'))
    await userEvent.click(
      await screen.findByRole('button', { name: 'date-time-picker.tomorrow' })
    )
    const tomorrow = startOfDay(new Date())
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(9)
    expect(onChange).toHaveBeenCalledWith(
      format(tomorrow, "yyyy-MM-dd'T'HH:mm")
    )
  })
})
