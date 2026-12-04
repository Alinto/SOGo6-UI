import {
  bearerToken,
  fail,
  FAKE_JWT_TOKEN,
  FAKE_MFA_TOKEN_VERIFY,
  isValidFakeCode,
  nowIso,
  ok,
  readMfaState,
  writeMfaState,
} from '@/app/fakeApi/utils/mfa-store'
import { NextRequest, NextResponse } from 'next/server'

/** Second login step: only reachable with the MFA token of stage verify */
export async function POST(req: NextRequest) {
  const state = readMfaState(req)
  if (bearerToken(req) !== FAKE_MFA_TOKEN_VERIFY || !state.method) {
    return fail('SESSION_INVALID')
  }
  const body = (await req.json().catch(() => ({}))) as { code?: unknown }
  if (!isValidFakeCode(body.code)) return fail('CODE_INVALID')

  return writeMfaState(
    ok({ jwt_token: FAKE_JWT_TOKEN }),
    { ...state, method: { ...state.method, last_used_at: nowIso() } },
    req
  )
}

export async function OPTIONS() {
  return NextResponse.json({ allow: ['POST'] }, { status: 200 })
}
