import {
  bearerToken,
  enrollmentData,
  fail,
  FAKE_MFA_TOKEN_ENROLL,
  FAKE_MFA_TOKEN_VERIFY,
  isAllowedMethod,
  isValidFakeCode,
  mfaStatus,
  ok,
  readMfaState,
  writeMfaState,
} from '@/app/fakeApi/utils/mfa-store'
import { NextRequest, NextResponse } from 'next/server'

const DEMO_EMAIL = 'sogo-tests1@example.org'

/** MFA state of the user (preferences -> security). Not reachable with an MFA token. */
export async function GET(req: NextRequest) {
  if (bearerToken(req)?.startsWith('FAKE_MFA_TOKEN')) {
    return fail('SESSION_INVALID')
  }
  return ok(mfaStatus(readMfaState(req)))
}

/**
 * Start a setup. Proof like the backend: the current code to replace a method,
 * the password for the first method from a user session, nothing in the forced
 * enrollment (MFA token of stage enroll).
 */
export async function POST(req: NextRequest) {
  const token = bearerToken(req)
  if (token === FAKE_MFA_TOKEN_VERIFY) return fail('SESSION_INVALID')
  const isForcedEnrollment = token === FAKE_MFA_TOKEN_ENROLL

  const body = (await req.json().catch(() => ({}))) as {
    provider?: string
    code?: unknown
    password?: string
  }
  if (!isAllowedMethod(body.provider)) return fail('METHOD_NOT_ALLOWED')

  const state = readMfaState(req)
  if (state.method && !isForcedEnrollment) {
    if (!body.code) return fail('CODE_REQUIRED')
    if (!isValidFakeCode(body.code)) return fail('CODE_INVALID')
  } else if (!isForcedEnrollment && !body.password) {
    return fail('PASSWORD_REQUIRED')
  }

  const res = ok(enrollmentData(DEMO_EMAIL))
  res.headers.set('Cache-Control', 'no-store')
  return writeMfaState(res, { ...state, pending: true }, req)
}

/** Remove the method with a current code */
export async function DELETE(req: NextRequest) {
  if (bearerToken(req)?.startsWith('FAKE_MFA_TOKEN')) {
    return fail('SESSION_INVALID')
  }
  const state = readMfaState(req)
  if (!state.method) return fail('NOT_SET')
  const body = (await req.json().catch(() => ({}))) as { code?: unknown }
  if (!isValidFakeCode(body.code)) return fail('CODE_INVALID')

  const next = { method: null, pending: false }
  return writeMfaState(ok(mfaStatus(next)), next, req)
}

export async function OPTIONS() {
  return NextResponse.json(
    { allow: ['GET', 'POST', 'DELETE'] },
    { status: 200 }
  )
}
