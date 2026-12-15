'use client'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { PasswordInput } from '@/components/ui/inputs/input-password'
import { Label } from '@/components/ui/label'
import { useLoginMutation } from '@/features/auth/components/store/auth.api'
import { setMfaPending } from '@/features/auth/components/store/auth.slice'
import { useCompleteLogin } from '@/features/auth/hooks/use-complete-login'
import {
  isSsoErrorCode,
  useSsoErrorMessage,
} from '@/features/auth/sso-error-message'
import LoginOfflineBanner from '@/features/offline/components/login-offline-banner'
import { useEnvVars } from '@/lib/env-service'
import { useRouter } from '@/lib/i18n/navigation'
import {
  getErrorCode,
  getErrorMessage,
  getErrorStatus,
} from '@/lib/redux/api/error-handlers'
import { useAppDispatch } from '@/lib/redux/hooks'
import { cn } from '@/lib/utils'
import { zodResolver } from '@hookform/resolvers/zod'
import { UserRound } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import React from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import LoginErrorNotice, {
  loginFieldErrorClassName,
  loginInvalidControlClassName,
} from './login-error-notice'
import LoginStepHeading from './login-step-heading'
import { LOGIN_CTA_CLASS } from './login-styles'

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
  // Domain picked on the first step (SOGO_S_LOGIN_DOMAINS), sent apart from the login
  const domain = searchParams.get('domain') || undefined

  const dispatch = useAppDispatch()
  const [login] = useLoginMutation()
  const completeLogin = useCompleteLogin()
  const { envVars } = useEnvVars()

  const [isLoading, setIsLoading] = React.useState(false)
  const [serverError, setServerError] = React.useState<string | null>(null)
  const isOffline =
    typeof navigator !== 'undefined' && navigator.onLine === false

  const passwordSchema = React.useMemo(() => createPasswordSchema(t), [t])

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
        ...(domain ? { domain } : {}),
      }).unwrap()

      const loginData = result.data

      // Second factor: no user session yet, only an MFA token
      if (loginData && 'mfa_token' in loginData && loginData.mfa_token) {
        const isVerify = 'mfa_required' in loginData
        dispatch(
          setMfaPending({
            token: loginData.mfa_token,
            stage: isVerify ? 'verify' : 'enroll',
            provider: isVerify ? loginData.provider : null,
            allowedMethods: isVerify ? [] : loginData.allowed_methods,
            email,
            rememberMe: data.rememberMe,
          })
        )
        push(isVerify ? '/auth/login/mfa' : '/auth/login/mfa/enroll')
        return
      }

      if (!loginData || !('jwt_token' in loginData) || !loginData.jwt_token) {
        throw new Error(t('error.invalid_credentials.string'))
      }

      await completeLogin(loginData.jwt_token, data.rememberMe)
    } catch (error: unknown) {
      const status = getErrorStatus(error)
      const code = getErrorCode(error)

      if (isSsoErrorCode(code)) {
        // The domain uses a SSO now (S000216): the password step does not apply anymore
        setServerError(ssoErrorMessage(code))
      } else if (status === 401) {
        setServerError(t('error.invalid_credentials.string'))
      } else if (status === 429) {
        // Too many failed logins (S000219, SOGO_D_LOGIN_CHECK_*)
        setServerError(t('error.too_many_failed_logins.string'))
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
      className={cn('flex w-full flex-col', className)}
      {...props}
      onSubmit={handleSubmit(onSubmit)}
    >
      <LoginStepHeading
        title={t('password_step.title.string')}
        className="mb-4"
      />
      {isOffline && <LoginOfflineBanner />}
      {serverError && (
        <LoginErrorNotice className="mb-4">{serverError}</LoginErrorNotice>
      )}

      <div className="bg-muted mb-6 flex min-h-11 items-center justify-between gap-2 rounded-lg py-1 pr-1 pl-3">
        <p className="flex min-w-0 items-center gap-2 text-sm">
          <UserRound
            className="text-muted-foreground size-4 shrink-0"
            aria-hidden
          />
          <span className="sr-only">
            {domain ? t('username.label.string') : t('email.label.string')}
          </span>
          <span className="truncate">
            {domain ? `${email} (${domain})` : email}
          </span>
        </p>
        <Button
          type="button"
          variant="link"
          size="sm"
          onClick={() => push('/auth/login')}
          disabled={isLoading}
          aria-label={t('change_email.string')}
          className="shrink-0"
        >
          {t('change.string')}
        </Button>
      </div>

      <div className="mb-4 grid gap-2">
        <Label htmlFor="password">{t('password.label.string')}</Label>
        <PasswordInput
          id="password"
          placeholder={t('password.placeholder.string')}
          className={cn(
            'h-11',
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

      <div className="mb-4 flex min-h-11 items-center gap-3">
        <Checkbox
          id="remember-me"
          checked={rememberMe}
          onCheckedChange={(checked) =>
            setValue('rememberMe', checked === true)
          }
          disabled={isLoading}
        />
        <Label
          htmlFor="remember-me"
          className="cursor-pointer text-sm leading-none font-normal peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
        >
          {t('remember_me.string')}
        </Label>
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={isLoading || isOffline}
        className={LOGIN_CTA_CLASS}
      >
        {isLoading ? t('login.loading.string') : t('login.string')}
      </Button>
    </form>
  )
}
