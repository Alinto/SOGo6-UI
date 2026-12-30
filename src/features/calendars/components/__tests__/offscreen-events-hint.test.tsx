import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import OffscreenEventsHint from '../offscreen-events-hint'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

const rect = (top: number, bottom: number) =>
  ({ top, bottom }) as unknown as DOMRect

describe('OffscreenEventsHint', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    window.matchMedia = jest
      .fn()
      .mockReturnValue({ matches: true }) as unknown as typeof matchMedia
    Element.prototype.scrollBy = jest.fn()
  })
  afterEach(() => jest.useRealTimers())

  it('moves the keyboard to the closest event it scrolls to', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
    const grid = document.createElement('div')
    grid.innerHTML = `<div class="rbc-time-content"><div class="rbc-day-slot">
        <div class="rbc-event" tabindex="0" data-top="900">late</div>
        <div class="rbc-event" tabindex="0" data-top="700">evening</div>
      </div></div>`
    document.body.append(grid)
    grid.querySelector('.rbc-time-content')!.getBoundingClientRect = () =>
      rect(0, 500)
    grid.querySelectorAll<HTMLElement>('.rbc-event').forEach((block) => {
      const top = Number(block.dataset.top)
      block.getBoundingClientRect = () => rect(top, top + 50)
    })

    render(<OffscreenEventsHint gridRef={{ current: grid }} contentKey="a" />)
    act(() => jest.advanceTimersByTime(50))
    screen.getByRole('button', { name: 'eventsAfter.string' }).focus()
    await user.keyboard('{Enter}')

    expect(screen.getByText('evening')).toHaveFocus()
    grid.remove()
  })
})
