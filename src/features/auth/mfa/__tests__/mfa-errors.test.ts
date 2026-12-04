import {
  isMfaLoginSessionLost,
  MFA_ERROR,
  mfaErrorKey,
} from '@/features/auth/mfa/mfa-errors'

const apiError = (code: string, status = 400) => ({
  status,
  data: { error_code: code, error_msg: 'msg' },
})

describe('isMfaLoginSessionLost', () => {
  it('is true when the MFA session is invalid or expired', () => {
    expect(
      isMfaLoginSessionLost(apiError(MFA_ERROR.SESSION_INVALID, 401))
    ).toBe(true)
  })

  it('is true when the MFA session was deleted after too many wrong codes', () => {
    expect(isMfaLoginSessionLost(apiError(MFA_ERROR.SESSION_KILLED, 401))).toBe(
      true
    )
  })

  it('keeps the session on too many attempts (rate limit, session kept)', () => {
    expect(
      isMfaLoginSessionLost(apiError(MFA_ERROR.TOO_MANY_ATTEMPTS, 429))
    ).toBe(false)
  })

  it('keeps the session on a wrong code', () => {
    expect(isMfaLoginSessionLost(apiError(MFA_ERROR.CODE_INVALID))).toBe(false)
  })
})

describe('mfaErrorKey', () => {
  it('maps a known code to its key', () => {
    expect(mfaErrorKey(apiError(MFA_ERROR.CODE_INVALID))).toBe(
      'error.code_invalid.string'
    )
  })

  it('falls back to the generic key', () => {
    expect(mfaErrorKey(apiError('S999999'))).toBe('error.generic.string')
    expect(mfaErrorKey(undefined)).toBe('error.generic.string')
  })
})
