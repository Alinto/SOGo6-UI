import {
  bearerToken,
  fail,
  FAKE_JWT_TOKEN,
  FAKE_MFA_TOKEN_ENROLL,
  FAKE_MFA_TOKEN_VERIFY,
  isValidFakeCode,
  mfaStatus,
  nowIso,
  ok,
  readMfaState,
  writeMfaState,
} from '@/app/fakeApi/utils/mfa-store'
import { NextRequest, NextResponse } from 'next/server'

/**
 * Confirm the pending setup with one code. With the MFA token of stage enroll
 * (forced enrollment), returns the user session like the backend; otherwise
 * returns the new MFA state.
 */
export async function POST(req: NextRequest) {
  const token = bearerToken(req)
  if (token === FAKE_MFA_TOKEN_VERIFY) return fail('SESSION_INVALID')

  const state = readMfaState(req)
  if (!state.pending) return fail('NO_PENDING_ENROLLMENT')
  const body = (await req.json().catch(() => ({}))) as { code?: unknown }
  if (!isValidFakeCode(body.code)) return fail('CODE_INVALID')

  const now = nowIso()
  const next = {
    method: { provider: 'totp', created_at: now, last_used_at: now },
    pending: false,
  }
  const data =
    token === FAKE_MFA_TOKEN_ENROLL
      ? { jwt_token: FAKE_JWT_TOKEN }
      : mfaStatus(next)
  return writeMfaState(ok(data), next, req)
}

export async function OPTIONS() {
  return NextResponse.json({ allow: ['POST'] }, { status: 200 })
}
