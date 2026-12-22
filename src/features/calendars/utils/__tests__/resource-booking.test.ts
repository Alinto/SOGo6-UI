import {
  isResourceAttendee,
  parseResourceBookingError,
} from '../resource-booking'

const conflict = (forceable: boolean) => ({
  resource_email: 'room-a@example.org',
  resource_name: 'Room A',
  date_start: '2026-04-22T09:00:00+00:00',
  date_end: '2026-04-22T10:00:00+00:00',
  forceable,
})

describe('isResourceAttendee', () => {
  it.each([
    ['resource', true],
    ['room', true],
    ['individual', false],
    [undefined, false],
  ] as const)('cutype %s → %s', (cutype, expected) => {
    expect(isResourceAttendee({ cutype })).toBe(expected)
  })
})

describe('parseResourceBookingError', () => {
  it('reads an unwrap() rejection of a busy resource as forceable', () => {
    expect(
      parseResourceBookingError({
        status: 409,
        data: { error_code: 'S000646', conflicts: [conflict(true)] },
      })
    ).toEqual({
      error_code: 'S000646',
      conflicts: [conflict(true)],
      forceable: true,
    })
  })

  it('reads an onQueryStarted rejection', () => {
    expect(
      parseResourceBookingError({
        error: { status: 409, data: { error_code: 'S000646', conflicts: [] } },
      })?.error_code
    ).toBe('S000646')
  })

  it('never forces a resource that reached its limit', () => {
    expect(
      parseResourceBookingError({
        data: { error_code: 'S000647', conflicts: [conflict(true)] },
      })?.forceable
    ).toBe(false)
  })

  it('does not force when one resource refuses it', () => {
    expect(
      parseResourceBookingError({
        data: {
          error_code: 'S000646',
          conflicts: [conflict(true), conflict(false)],
        },
      })?.forceable
    ).toBe(false)
  })

  it('names a resource by its address when it has no name', () => {
    const result = parseResourceBookingError({
      data: {
        error_code: 'S000646',
        conflicts: [{ ...conflict(true), resource_name: '' }, { bad: 1 }],
      },
    })
    expect(result?.conflicts).toEqual([
      { ...conflict(true), resource_name: 'room-a@example.org' },
    ])
  })

  it.each([
    { data: { error_code: 'S000629' } },
    { status: 'FETCH_ERROR' },
    new Error('boom'),
    null,
  ])('ignores other errors (%p)', (rejection) => {
    expect(parseResourceBookingError(rejection)).toBeNull()
  })
})
