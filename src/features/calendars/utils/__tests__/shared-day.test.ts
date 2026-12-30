import { getSharedDay } from '../shared-day'

const span = (from: Date, to: Date) => ({ start: from, end: to })

describe('getSharedDay', () => {
  it('finds the day of a cell from its events', () => {
    const day = getSharedDay([
      span(new Date(2026, 11, 20), new Date(2026, 11, 24)),
      span(new Date(2026, 11, 21, 9), new Date(2026, 11, 21, 10)),
    ])
    expect(day?.getDate()).toBe(21)
  })

  it('takes a midnight end as the day before', () => {
    const day = getSharedDay([
      span(new Date(2026, 11, 21), new Date(2026, 11, 22)),
    ])
    expect(day?.getDate()).toBe(21)
  })

  it('gives nothing when several days are possible', () => {
    expect(
      getSharedDay([span(new Date(2026, 11, 20), new Date(2026, 11, 24))])
    ).toBeNull()
    expect(getSharedDay([])).toBeNull()
  })
})
