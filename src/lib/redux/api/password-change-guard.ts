/**
 * Keeps the session alive while the password changes.
 *
 * The backend checks the password of the session on every request. A request
 * handled between the change and the update of the session is answered 401,
 * although the session is still valid. So the other requests wait for the end
 * of the change, and a 401 received just after a success is sent again.
 */

/** Endpoint of features/user-settings/security/store/password-api.ts */
export const CHANGE_PASSWORD_ENDPOINT = 'changePassword'

/** Requests sent before the change may be answered this long after it. */
export const REPLAY_WINDOW_MS = 10_000

let runningChange: Promise<unknown> | null = null
let changedAt: number | null = null

/** Send the password change; the other requests wait until it is answered. */
export async function runPasswordChange<T>(
  send: () => T | Promise<T>
): Promise<Awaited<T>> {
  const change = Promise.resolve(send())
  runningChange = change
  try {
    const result = await change
    if (!hasError(result)) changedAt = Date.now()
    return result
  } finally {
    if (runningChange === change) runningChange = null
  }
}

/** Resolves at once when no change is running. Never rejects. */
export async function waitForPasswordChange(): Promise<void> {
  try {
    await runningChange
  } catch {
    // Handled by the sender of the change
  }
}

/** True if a 401 may come from the old password: the request can be sent again. */
export function isPasswordJustChanged(): boolean {
  return changedAt !== null && Date.now() - changedAt < REPLAY_WINDOW_MS
}

function hasError(result: unknown): boolean {
  return (
    typeof result === 'object' &&
    result !== null &&
    'error' in result &&
    result.error !== undefined
  )
}

/** Test-only */
export function resetPasswordChangeGuard(): void {
  runningChange = null
  changedAt = null
}
