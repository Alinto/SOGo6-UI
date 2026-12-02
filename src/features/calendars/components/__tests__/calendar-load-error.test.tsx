import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

import CalendarLoadError from '../calendar-load-error'

describe('CalendarLoadError', () => {
  it('names the calendars when they failed to load', () => {
    render(<CalendarLoadError kind="calendars" onRetry={jest.fn()} />)
    expect(screen.getByRole('alert')).toHaveTextContent(
      'load_error.calendars.string'
    )
  })

  it('names the events when they failed to load and retries', async () => {
    const onRetry = jest.fn()
    render(<CalendarLoadError kind="events" onRetry={onRetry} />)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'load_error.events.string'
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'load_error.retry.string' })
    )
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
