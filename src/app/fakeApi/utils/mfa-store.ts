import { getDemoData, setDemoData } from '@/app/fakeApi/utils/demo-storage'
import type { MfaStatus } from '@/features/user-settings/security/store/mfa-api'
import { NextRequest, NextResponse } from 'next/server'

/**
 * Fake MFA (TOTP) of the demo user, mirroring the backend endpoints
 * auth/login, auth/mfa/verify, mfa and mfa/confirm.
 *
 * - The method is kept in a cookie: set it up in preferences -> security, log out,
 *   log in again and the code is asked.
 * - A username starting with "enroll" simulates the forced enrollment at login.
 * - Any 6 digit code is valid, except 000000 (invalid code). Any password is valid.
 */

const DEMO_MFA_KEY = 'demo_mfa'

/** Fake MFA vouchers. The UI never decodes them, they only route the request. */
export const FAKE_MFA_TOKEN_VERIFY = 'FAKE_MFA_TOKEN_VERIFY'
export const FAKE_MFA_TOKEN_ENROLL = 'FAKE_MFA_TOKEN_ENROLL'

export const FAKE_JWT_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1aWQiOiJzb2dvLXRlc3RzMUBleGFtcGxlLm9yZyIsImNuIjoiSm9obiBQYXVsIiwiZW1haWwiOiJzb2dvLXRlc3RzMUBleGFtcGxlLm9yZyIsInNlc3Npb25fa2V5IjoiRk9SX1RFU1RJTkciLCJpc3MiOiJTT0dvNiIsImV4cCI6MTc3NTI5Mzg0M30.INVALID_SIGNATURE_ONLY_FOR_TESTING'

const FAKE_SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'
const ALLOWED_METHODS = ['totp']

/** Backend error codes and HTTP status (SOGo6-server app/utils/errors.py) */
const ERRORS = {
  SESSION_INVALID: [
    'S000218',
    'MFA Session Invalid Or Expired, Login Again',
    401,
  ],
  CODE_INVALID: ['S000219', 'MFA Code Invalid', 400],
  METHOD_NOT_ALLOWED: [
    'S000222',
    'MFA Method Not Allowed For Your Domain',
    400,
  ],
  NO_PENDING_ENROLLMENT: [
    'S000224',
    'No Pending MFA Enrollment Or Enrollment Expired',
    400,
  ],
  NOT_SET: ['S000226', 'No MFA Method Set For This User', 404],
  CODE_REQUIRED: [
    'S000227',
    'The Code Of The Current MFA Method Is Required To Replace It',
    400,
  ],
  PASSWORD_REQUIRED: [
    'S000229',
    'The Password Is Required To Set Up The First MFA Method',
    400,
  ],
} as const

export type FakeMfaError = keyof typeof ERRORS

interface MfaDemoState {
  method: { provider: string; created_at: string; last_used_at: string } | null
  pending: boolean
}

const DEFAULT_STATE: MfaDemoState = { method: null, pending: false }

export function readMfaState(req: NextRequest): MfaDemoState {
  return getDemoData(req, DEMO_MFA_KEY, DEFAULT_STATE)
}

export function writeMfaState(
  res: NextResponse,
  state: MfaDemoState,
  req: NextRequest
): NextResponse {
  setDemoData(res, DEMO_MFA_KEY, state, req)
  return res
}

export function mfaStatus(state: MfaDemoState): MfaStatus {
  return {
    enabled: true,
    enforced: false,
    allowed_methods: ALLOWED_METHODS,
    method: state.method,
  }
}

export function isValidFakeCode(code: unknown): boolean {
  return typeof code === 'string' && /^\d{6}$/.test(code) && code !== '000000'
}

export function isAllowedMethod(provider: unknown): boolean {
  return provider === undefined || ALLOWED_METHODS.includes(String(provider))
}

/** Bearer token of the request, null if none */
export function bearerToken(req: NextRequest): string | null {
  const header = req.headers.get('authorization') ?? ''
  return header.startsWith('Bearer ') ? header.slice(7) : null
}

export function ok<T>(data: T): NextResponse {
  return NextResponse.json({
    data,
    error_code: 'S000000',
    error_msg: 'No Error',
  })
}

export function fail(error: FakeMfaError): NextResponse {
  const [code, msg, status] = ERRORS[error]
  return NextResponse.json(
    { data: null, error_code: code, error_msg: msg },
    { status }
  )
}

/** Data returned by POST mfa (TOTP): QR code URI and secret, only once */
export function enrollmentData(email: string) {
  return {
    provider: 'totp',
    otpauth_uri: `otpauth://totp/SOGo:${encodeURIComponent(email)}?secret=${FAKE_SECRET}&issuer=SOGo`,
    secret: FAKE_SECRET,
  }
}

export function nowIso(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
}
