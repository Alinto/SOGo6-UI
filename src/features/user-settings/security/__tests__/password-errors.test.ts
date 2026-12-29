import { parsePasswordError } from '../password-errors'

const backend = (error_code: string, status = 400, data: unknown = null) => ({
  status,
  data: { error_code, error_msg: 'msg', data },
})

describe('parsePasswordError', () => {
  it.each([
    ['S000932', { field: 'password', kind: 'wrongCurrent' }],
    ['S000933', { field: 'newPassword', kind: 'same' }],
    ['S000233', { field: 'root', kind: 'blocked' }],
    ['S000930', { field: 'root', kind: 'unavailable' }],
    ['S000931', { field: 'root', kind: 'unavailable' }],
    ['S000936', { field: 'root', kind: 'failed' }],
    ['S000937', { field: 'root', kind: 'failed' }],
    ['S000938', { field: 'root', kind: 'uncertain' }],
  ])('%s', (code, expected) => {
    expect(parsePasswordError(backend(code))).toEqual(expected)
  })

  it('keeps the known violations only', () => {
    const data = { violations: ['digits_min', 'len_min', 'future_rule'] }
    expect(parsePasswordError(backend('S000934', 400, data))).toEqual({
      field: 'newPassword',
      kind: 'policy',
      violations: ['len_min', 'digits_min'],
    })
    expect(parsePasswordError(backend('S000934'))).toMatchObject({
      violations: [],
    })
  })

  it.each([
    [
      'passwordInHistory',
      { field: 'newPassword', kind: 'ldap', reason: 'passwordInHistory' },
    ],
    [
      'futureReason',
      {
        field: 'newPassword',
        kind: 'ldap',
        reason: 'insufficientPasswordQuality',
      },
    ],
    ['accountLocked', { field: 'root', kind: 'accountLocked' }],
  ])('LDAP reason %s', (ppolicy, expected) => {
    expect(parsePasswordError(backend('S000935', 400, { ppolicy }))).toEqual(
      expected
    )
  })

  it.each([
    [{ status: 'TIMEOUT_ERROR', error: 'timeout' }, 'uncertain'],
    [{ status: 'FETCH_ERROR', error: 'failed' }, 'uncertain'],
    [{ status: 502, data: '<html>' }, 'uncertain'],
    [{ status: 400, data: {} }, 'failed'],
  ])('without backend code: %j is %s', (error, kind) => {
    expect(parsePasswordError(error)).toEqual({ field: 'root', kind })
  })
})
