'use client'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { getLocales } from '@/lib/i18n/config'
import { LOCALE_NAMES } from '@/lib/i18n/locales'
import { useSwitchLocale } from '@/lib/i18n/use-switch-locale'
import { Globe } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { memo } from 'react'

/** Compact UI language picker shown in the login page header. */
function LoginLanguageSelect() {
  const t = useTranslations('AUTH')
  const locale = useLocale()
  const locales = getLocales()
  const switchLocale = useSwitchLocale()

  return (
    <Select value={locale} onValueChange={switchLocale}>
      <SelectTrigger
        aria-label={t('language.label.string')}
        className="bg-card h-11 w-auto px-3 sm:h-10"
      >
        <span className="flex items-center gap-2">
          <Globe className="size-4 shrink-0" aria-hidden />
          <SelectValue placeholder={LOCALE_NAMES[locale] || locale} />
        </span>
      </SelectTrigger>
      <SelectContent align="end">
        {locales.map((loc) => (
          <SelectItem key={loc} value={loc}>
            {LOCALE_NAMES[loc] || loc}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export default memo(LoginLanguageSelect)
