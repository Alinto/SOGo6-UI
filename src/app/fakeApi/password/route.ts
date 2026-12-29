import { NextRequest, NextResponse } from 'next/server'

/**
 * Fake password change, nothing is saved. Any current password is accepted
 * except "wrong". New passwords to see each answer of the backend:
 * "History-1" (LDAP history), "Locked-1" (locked account), "Failed-1",
 * "Uncertain-1". Anything else is a success.
 */
const ANSWERS: Record<string, [string, string, number, unknown]> = {
  'History-1': [
    'S000935',
    'Password Refused By The LDAP Server',
    400,
    { ppolicy: 'passwordInHistory' },
  ],
  'Locked-1': [
    'S000935',
    'Password Refused By The LDAP Server',
    400,
    { ppolicy: 'accountLocked' },
  ],
  'Failed-1': ['S000937', 'Password Change Failed', 500, null],
  'Uncertain-1': ['S000938', 'Password Change Not Confirmed', 500, null],
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    password?: string
    new_password?: string
  }
  const [error_code, error_msg, status, data] =
    body.password === 'wrong'
      ? ['S000932', 'Wrong Current Password', 400, null]
      : (ANSWERS[body.new_password ?? ''] ?? ['S000000', 'No Error', 200, null])

  return NextResponse.json(
    { data, error_code, error_msg },
    { status: status as number }
  )
}
