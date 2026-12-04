'use client'

import { setCredentials } from '@/features/auth/components/store/auth.slice'
import { decodeJwtPayload } from '@/features/auth/utils'
import { usePostLoginPath } from '@/features/auth/hooks/use-post-login-path'
import { waitForLogoutWipe } from '@/features/offline/auth/logout-wipe'
import { useRouter } from '@/lib/i18n/navigation'
import { useAppDispatch } from '@/lib/redux/hooks'
import { clearAuthenticatedApiCache } from '@/lib/redux/listeners/reset-cache-on-logout'
import { useCallback } from 'react'

/**
 * Last step of every login path (password only, MFA verify, forced MFA enrollment):
 * store the user session and open the user's default view.
 */
export function useCompleteLogin() {
  const dispatch = useAppDispatch()
  const { push } = useRouter()
  const resolvePostLoginPath = usePostLoginPath()

  return useCallback(
    async (jwtToken: string, rememberMe: boolean) => {
      const payload = decodeJwtPayload(jwtToken)

      // A logout may still be deleting this user's offline database.
      await waitForLogoutWipe()

      // Cache keys do not include the user. The login page has no mailbox
      // subscriptions, so this drops the previous account before the new one.
      clearAuthenticatedApiCache(dispatch)

      dispatch(
        setCredentials({
          token: jwtToken,
          user: {
            uid: payload.uid,
            cn: payload.cn,
            email: payload.email,
          },
          rememberMe,
        })
      )

      push(await resolvePostLoginPath())
    },
    [dispatch, push, resolvePostLoginPath]
  )
}
