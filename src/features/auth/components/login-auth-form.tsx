'use client'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { PasswordInput } from '@/components/ui/inputs/input-password'
import { Label } from '@/components/ui/label'
import { useLoginMutation } from '@/features/auth/components/store/auth.api'
import { setCredentials } from '@/features/auth/components/store/auth.slice'
import { usePostLoginPath } from '@/features/auth/hooks/use-post-login-path'
import {
  isSsoErrorCode,
  useSsoErrorMessage,
} from '@/features/auth/sso-error-message'
import { decodeJwtPayload } from '@/features/auth/utils'
import { waitForLogoutWipe } from '@/features/offline/auth/logout-wipe'
import LoginOfflineBanner from '@/features/offline/components/login-offline-banner'
import { getDesktopBridge } from '@/lib/desktop/desktop-bridge'
import { useEnvVars } from '@/lib/env-service'
import { useRouter } from '@/lib/i18n/navigation'
import {
  getErrorCode,
  getErrorMessage,
  getErrorStatus,
} from '@/lib/redux/api/error-handlers'
import { useAppDispatch } from '@/lib/redux/hooks'
import { clearAuthenticatedApiCache } from '@/lib/redux/listeners/reset-cache-on-logout'
import { cn } from '@/lib/utils'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import React from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import LoginErrorNotice, {
  loginFieldErrorClassName,
  loginInvalidControlClassName,
} from './login-error-notice'

const createPasswordSchema = (t: (key: string) => string) =>
  z.object({
    password: z
      .string()
      .min(1, t('password.error.min.string'))
      .max(128, t('password.error.max.string')),
    rememberMe: z.boolean(),
  })

type PasswordFormData = z.infer<ReturnType<typeof createPasswordSchema>>

export function LoginAuthForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<'form'>) {
  const t = useTranslations('AUTH')
  const ssoErrorMessage = useSsoErrorMessage()
  const { push } = useRouter()
  const searchParams = useSearchParams()
  const email = searchParams.get('email')

  const dispatch = useAppDispatch()
  const [login] = useLoginMutation()
  const { envVars } = useEnvVars()

  const [isLoading, setIsLoading] = React.useState(false)
  const [serverError, setServerError] = React.useState<string | null>(null)
  const isOffline =
    typeof navigator !== 'undefined' && navigator.onLine === false

  const passwordSchema = React.useMemo(() => createPasswordSchema(t), [t])

  const resolvePostLoginPath = usePostLoginPath()

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      password: '',
      rememberMe: false,
    },
  })

  const rememberMe = watch('rememberMe')

  React.useEffect(() => {
    const pre = envVars?.LOGIN_PREFILL_PASSWORD
    if (pre !== undefined && pre !== '') {
      setValue('password', pre)
    }
  }, [envVars, setValue])

  // The desktop client is the user's own app: keep the session across
  // restarts (and offline starts) unless they untick the box. Set after
  // mount, the bridge only exists in the browser.
  React.useEffect(() => {
    if (getDesktopBridge()) setValue('rememberMe', true)
  }, [setValue])

  React.useEffect(() => {
    if (!email) {
      push('/auth/login')
    }
  }, [email, push])

  const onSubmit = async (data: PasswordFormData) => {
    if (!email) return
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return

    setIsLoading(true)
    setServerError(null)

    try {
      const result = await login({
        username: email,
        password: data.password,
      }).unwrap()

      if (!result.data?.jwt_token) {
        throw new Error(t('error.invalid_credentials.string'))
      }

      const payload = decodeJwtPayload(result.data.jwt_token)

      // A logout may still be deleting this user's offline database.
      await waitForLogoutWipe()

      // Cache keys do not include the user. The login page has no mailbox
      // subscriptions, so this drops the previous account before the new one.
      clearAuthenticatedApiCache(dispatch)

      dispatch(
        setCredentials({
          token: result.data.jwt_token,
          user: {
            uid: payload.uid,
            cn: payload.cn,
            email: payload.email,
          },
          rememberMe: data.rememberMe,
        })
      )

      push(await resolvePostLoginPath())
    } catch (error: unknown) {
      const status = getErrorStatus(error)
      const code = getErrorCode(error)

      if (isSsoErrorCode(code)) {
        // The domain uses a SSO now (S000216): the password step does not apply anymore
        setServerError(ssoErrorMessage(code))
      } else if (status === 401) {
        setServerError(t('error.invalid_credentials.string'))
      } else if (status === 404) {
        setServerError(t('error.route_not_found.string'))
      } else {
        setServerError(getErrorMessage(error) || t('error.generic.string'))
      }
    } finally {
      setIsLoading(false)
    }
  }

  if (!email) {
    return null
  }

  return (
    <form
      className={cn('mx-auto flex w-full max-w-xs flex-col', className)}
      {...props}
      onSubmit={handleSubmit(onSubmit)}
    >
      {isOffline && <LoginOfflineBanner />}
      {serverError && (
        <LoginErrorNotice className="mb-4">{serverError}</LoginErrorNotice>
      )}

      <div className="mb-6 grid gap-2">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => push('/auth/login')}
            disabled={isLoading}
            aria-label={t('change_email.string')}
            className="text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-foreground/10 focus-visible:ring-ring -ml-1.5 size-6"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          </Button>
          <Label className="text-primary-foreground text-sm">
            {t('email.label.string')}
          </Label>
        </div>
        <p className="text-primary-foreground text-sm font-medium">{email}</p>
      </div>

      <div className="mb-6 grid gap-2">
        <Label htmlFor="password" className="text-primary-foreground">
          {t('password.label.string')}
        </Label>
        <PasswordInput
          id="password"
          placeholder={t('password.placeholder.string')}
          className={cn(
            'border-primary-foreground/60 text-primary-foreground placeholder:text-primary-foreground/70 focus-visible:ring-ring autofill:text-primary-foreground bg-transparent autofill:bg-transparent focus-visible:ring-2',
            errors.password && loginInvalidControlClassName
          )}
          disabled={isLoading}
          aria-invalid={errors.password ? 'true' : 'false'}
          aria-describedby={errors.password ? 'password-error' : undefined}
          autoComplete="current-password"
          autoFocus
          {...register('password')}
        />
        {errors.password && (
          <p id="password-error" className={loginFieldErrorClassName}>
            {errors.password.message}
          </p>
        )}
      </div>

      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 min-h-[44px] items-center">
          <Checkbox
            id="remember-me"
            checked={rememberMe}
            onCheckedChange={(checked) =>
              setValue('rememberMe', checked === true)
            }
            disabled={isLoading}
            className="border-primary-foreground/60 data-[state=checked]:border-primary-foreground data-[state=checked]:bg-primary-foreground/20 focus-visible:ring-ring focus-visible:ring-2"
          />
        </div>
        <Label
          htmlFor="remember-me"
          className="text-primary-foreground cursor-pointer text-sm leading-none font-normal peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
        >
          {t('remember_me.string')}
        </Label>
      </div>

      <div className="mb-6">
        <Button
          type="submit"
          size="lg"
          variant="outline"
          disabled={isLoading || isOffline}
          className="bg-background border-primary-foreground/20 text-foreground hover:bg-primary-foreground/10 hover:border-primary-foreground/40 focus-visible:ring-ring w-full border-2 shadow-md transition-all hover:shadow-lg focus-visible:ring-2 focus-visible:ring-offset-2 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100 dark:hover:text-neutral-950"
        >
          {isLoading ? t('login.loading.string') : t('login.string')}
        </Button>
      </div>
    </form>
  )
}
