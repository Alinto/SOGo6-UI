import {
  FAKE_JWT_TOKEN,
  FAKE_MFA_TOKEN_ENROLL,
  FAKE_MFA_TOKEN_VERIFY,
  ok,
  readMfaState,
} from '@/app/fakeApi/utils/mfa-store'
import { NextRequest, NextResponse } from 'next/server'

/**
 * Like the backend: no user session while a second factor is needed.
 * - username starting with "enroll": forced enrollment (MFA enforced, no method)
 * - MFA set up in preferences (demo cookie): the code is asked
 */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { username?: string }
  const username = body.username ?? ''

  if (username.toLowerCase().startsWith('enroll')) {
    return ok({
      enrollment_required: true,
      allowed_methods: ['totp'],
      mfa_token: FAKE_MFA_TOKEN_ENROLL,
    })
  }
  if (readMfaState(req).method) {
    return ok({
      mfa_required: true,
      provider: 'totp',
      mfa_token: FAKE_MFA_TOKEN_VERIFY,
    })
  }
  return ok({ jwt_token: FAKE_JWT_TOKEN })
}

export async function OPTIONS() {
  return NextResponse.json({ allow: ['POST'] }, { status: 200 })
}
