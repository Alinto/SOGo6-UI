import { announce } from '@/lib/a11y/announcer'
import { act, render, screen } from '@testing-library/react'
import LiveAnnouncer from '../live-announcer'

describe('LiveAnnouncer', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => jest.useRealTimers())

  const send = (...messages: string[]) => {
    act(() => messages.forEach((message) => announce(message)))
    act(() => {
      jest.advanceTimersByTime(200)
    })
  }

  it('reads grouped messages in a region that stays mounted', () => {
    render(<LiveAnnouncer />)
    const region = screen.getByTestId('announcer-polite')
    expect(region).toBeEmptyDOMElement()

    send('Message deleted', '2 messages selected')
    expect(region).toHaveTextContent('Message deleted. 2 messages selected')

    act(() => {
      jest.advanceTimersByTime(10000)
    })
    expect(region).toBeEmptyDOMElement()
  })

  it('empties the region before the same message, so it is read again', () => {
    render(<LiveAnnouncer />)
    const region = screen.getByTestId('announcer-polite')
    send('Saved')
    act(() => announce('Saved'))
    expect(region).toBeEmptyDOMElement()
    act(() => {
      jest.advanceTimersByTime(200)
    })
    expect(region).toHaveTextContent('Saved')
  })

  it('puts urgent messages in the assertive region', () => {
    render(<LiveAnnouncer />)
    act(() => announce('Failed', 'assertive'))
    act(() => {
      jest.advanceTimersByTime(200)
    })
    expect(screen.getByTestId('announcer-assertive')).toHaveTextContent(
      'Failed'
    )
  })
})
