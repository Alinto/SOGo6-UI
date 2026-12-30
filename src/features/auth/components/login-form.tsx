'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import Spinner from '@/components/ui/spinner'
import {
  useGetSystemQuery,
  useLazyGetAuthModeQuery,
} from '@/features/auth/components/store/auth.api'
import {
  isSsoErrorCode,
  useSsoErrorMessage,
} from '@/features/auth/sso-error-message'
import {
  announceFieldError,
  buildSsoRedirectUrl,
  isAbsoluteHttpUrl,
  redirectToExternalLogin,
} from '@/features/auth/utils'
import LoginOfflineBanner from '@/features/offline/components/login-offline-banner'
import { focusIfLost } from '@/lib/a11y/focus'
import { useEnvVars } from '@/lib/env-service'
import { getLocales } from '@/lib/i18n/config'
import { LOCALE_NAMES } from '@/lib/i18n/locales'
import { useRouter } from '@/lib/i18n/navigation'
import { useSwitchLocale } from '@/lib/i18n/use-switch-locale'
import {
  getErrorCode,
  getErrorMessage,
  isNetworkError,
} from '@/lib/redux/api/error-handlers'
import { cn } from '@/lib/utils'
import { zodResolver } from '@hookform/resolvers/zod'
import { Languages } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import React from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import LoginErrorNotice, {
  loginFieldErrorClassName,
  loginInvalidControlClassName,
} from './login-error-notice'

const SYSTEM_LOAD_TIMEOUT_MS = 15_000

// With login domains (SOGO_S_LOGIN_DOMAINS) the user types a login without domain (e.g. "john"),
// so it is not an email anymore
const createLoginSchema = (
  t: (key: string) => string,
  hasLoginDomains: boolean
) =>
  z.object({
    email: hasLoginDomains
      ? z.string().trim().min(1, t('username.error.required.string'))
      : z
          .string()
          .min(1, t('email.error.required.string'))
          .email(t('email.error.invalid.string')),
    domain: z.string(),
  })

type LoginFormData = z.infer<ReturnType<typeof createLoginSchema>>

/**
 * Domain to send with the login: the picked one, unless the user typed a full login with its own domain.
 */
export function pickedLoginDomain(
  login: string,
  domain: string,
  loginDomains: string[]
): string | undefined {
  if (!loginDomains.length || !domain || login.includes('@')) return undefined
  return domain
}

export function LoginForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<'form'>) {
  const t = useTranslations('AUTH')
  const ssoErrorMessage = useSsoErrorMessage()
  const { push } = useRouter()
  const switchLocale = useSwitchLocale()
  const locale = useLocale()
  const locales = getLocales()
  const [isLoading, setIsLoading] = React.useState(false)
  const [serverError, setServerError] = React.useState<string | null>(null)
  const [systemTimedOut, setSystemTimedOut] = React.useState(false)
  const searchParams = useSearchParams()

  const {
    data: systemData,
    isLoading: systemLoading,
    isError: systemError,
    refetch: refetchSystem,
  } = useGetSystemQuery()
  const [getAuthMode] = useLazyGetAuthModeQuery()
  const { envVars } = useEnvVars()

  const loginDomains = React.useMemo(
    () => systemData?.data?.system?.SOGO_S_LOGIN_DOMAINS ?? [],
    [systemData]
  )
  const hasLoginDomains = loginDomains.length > 0

  const loginSchema = React.useMemo(
    () => createLoginSchema(t, hasLoginDomains),
    [t, hasLoginDomains]
  )

  React.useEffect(() => {
    if (searchParams.get('reason') === 'session') {
      setServerError(t('error.session_expired.string'))
    }
  }, [searchParams, t])

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      domain: '',
    },
  })

  const selectedDomain = watch('domain')

  // The field is disabled while the form is sent, which loses the focus.
  React.useEffect(() => {
    if (serverError && !isLoading) {
      return focusIfLost(() => document.getElementById('email'))
    }
  }, [isLoading, serverError])

  // Default to the first login domain once /system is known
  React.useEffect(() => {
    if (hasLoginDomains && !loginDomains.includes(selectedDomain)) {
      setValue('domain', loginDomains[0])
    }
  }, [hasLoginDomains, loginDomains, selectedDomain, setValue])

  React.useEffect(() => {
    const pre = envVars?.LOGIN_PREFILL_EMAIL?.trim()
    if (pre) {
      setValue('email', pre)
    }
  }, [envVars, setValue])

  React.useEffect(() => {
    if (!systemLoading) {
      setSystemTimedOut(false)
      return
    }

    const timer = window.setTimeout(() => {
      setSystemTimedOut(true)
    }, SYSTEM_LOAD_TIMEOUT_MS)

    return () => window.clearTimeout(timer)
  }, [systemLoading])

  const onSubmit = async (data: LoginFormData) => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return
    setIsLoading(true)
    setServerError(null)

    const login = data.email.trim()
    const domain = pickedLoginDomain(login, data.domain, loginDomains)

    try {
      const result = await getAuthMode({
        username: login,
        redirect: buildSsoRedirectUrl(window.location.origin, locale),
        domain,
      }).unwrap()
      const { kind, location } = result.data

      if (isAbsoluteHttpUrl(location)) {
        redirectToExternalLogin(location)
        return
      }
      if (kind === 'plain') {
        const domainParam = domain
          ? `&domain=${encodeURIComponent(domain)}`
          : ''
        push(`/auth/login/pwd?email=${encodeURIComponent(login)}${domainParam}`)
        return
      }
      setServerError(t('error.unknown_provider.string'))
    } catch (error) {
      const code = getErrorCode(error)
      // No answer from the server: never show the browser's own error text.
      if (isNetworkError(error)) {
        setServerError(t('error.system_timeout.string'))
        return
      }
      setServerError(
        isSsoErrorCode(code)
          ? ssoErrorMessage(code)
          : getErrorMessage(error) || t('error.generic.string')
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleRetrySystem = () => {
    setSystemTimedOut(false)
    void refetchSystem()
  }

  const isOffline =
    typeof navigator !== 'undefined' && navigator.onLine === false
  const isSystemBlocked =
    !isOffline && systemLoading && !systemTimedOut && !systemError

  if (isSystemBlocked) {
    return (
      <div className="flex items-center justify-center py-8">
        <Spinner className="text-primary-foreground h-6 w-6" />
      </div>
    )
  }

  if (systemTimedOut || (systemError && !isOffline)) {
    return (
      <div className="mx-auto flex w-full max-w-xs flex-col gap-4 py-4">
        <LoginErrorNotice>{t('error.system_timeout.string')}</LoginErrorNotice>
        <Button type="button" variant="outline" onClick={handleRetrySystem}>
          {t('system_retry.string')}
        </Button>
      </div>
    )
  }

  return (
    <form
      className={cn('mx-auto flex w-full max-w-xs flex-col', className)}
      {...props}
      onSubmit={handleSubmit(onSubmit, ({ email }) =>
        announceFieldError('email', email?.message)
      )}
    >
      <h1 className="sr-only">{t('login.string')}</h1>
      {isOffline && <LoginOfflineBanner />}
      {serverError && (
        <LoginErrorNotice className="mb-4">{serverError}</LoginErrorNotice>
      )}
      {/* Email field group */}
      <div className="mb-6 grid gap-2">
        <Label
          htmlFor="email"
          className="text-primary-foreground text-sm leading-none font-medium"
        >
          {hasLoginDomains
            ? t('username.label.string')
            : t('email.label.string')}
        </Label>
        <Input
          id="email"
          type={hasLoginDomains ? 'text' : 'email'}
          placeholder={
            hasLoginDomains
              ? t('username.placeholder.string')
              : t('email.placeholder.string')
          }
          className={cn(
            'border-primary-foreground/60 text-primary-foreground placeholder:text-primary-foreground/70 focus-visible:ring-ring autofill:text-primary-foreground bg-transparent autofill:bg-transparent focus-visible:ring-2',
            errors.email && loginInvalidControlClassName
          )}
          disabled={isLoading}
          aria-invalid={errors.email ? 'true' : 'false'}
          aria-describedby={errors.email ? 'email-error' : undefined}
          {...register('email')}
          autoComplete="username"
        />
        {errors.email && (
          <p id="email-error" className={loginFieldErrorClassName}>
            {errors.email.message}
          </p>
        )}
      </div>

      {/* Login domain group (SOGO_S_LOGIN_DOMAINS) */}
      {hasLoginDomains && (
        <div className="mb-6 grid gap-2">
          <Label
            htmlFor="login-domain"
            className="text-primary-foreground text-sm leading-none font-medium"
          >
            {t('domain.label.string')}
          </Label>
          <Select
            value={selectedDomain}
            onValueChange={(value) => setValue('domain', value)}
          >
            <SelectTrigger
              id="login-domain"
              className="border-primary-foreground/60 text-primary-foreground focus-visible:ring-ring bg-transparent focus-visible:ring-2"
              disabled={isLoading || isOffline}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {loginDomains.map((loginDomain) => (
                <SelectItem key={loginDomain} value={loginDomain}>
                  {loginDomain}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Language selector group */}
      <div className="mb-6 grid gap-2">
        <Label
          htmlFor="language"
          className="text-primary-foreground flex items-center gap-2 text-sm leading-none font-medium"
        >
          <Languages size={16} className="text-primary-foreground/70" />
          {t('language.label.string')}
        </Label>
        <Select value={locale} onValueChange={switchLocale}>
          <SelectTrigger
            id="language"
            className="border-primary-foreground/60 text-primary-foreground focus-visible:ring-ring bg-transparent focus-visible:ring-2"
            disabled={isLoading || isOffline}
          >
            <SelectValue placeholder={LOCALE_NAMES[locale] || locale} />
          </SelectTrigger>
          <SelectContent>
            {locales.map((loc) => (
              <SelectItem key={loc} value={loc} lang={loc}>
                {LOCALE_NAMES[loc] || loc}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {/* Submit button - CTA principal */}
      <Button
        type="submit"
        size="lg"
        variant="outline"
        disabled={isLoading || isOffline}
        className="bg-background border-primary-foreground/20 text-foreground hover:bg-primary-foreground/10 hover:border-primary-foreground/40 focus-visible:ring-ring w-full border-2 shadow-md transition-all hover:shadow-lg focus-visible:ring-2 focus-visible:ring-offset-2 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100 dark:hover:text-neutral-950"
      >
        {isLoading ? t('next.loading.string') : t('next.string')}
      </Button>
    </form>
  )
}
