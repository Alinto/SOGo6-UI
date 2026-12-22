'use client'

import { makeFocusable } from '@/lib/a11y/focus'
import { useTranslations } from 'next-intl'

const TARGET_ID = 'main-content'

function focusTarget() {
  const target = document.getElementById(TARGET_ID)
  if (target) makeFocusable(target).focus()
}

export function SkipLink() {
  const t = useTranslations('COMMONS')
  return (
    <a
      href={`#${TARGET_ID}`}
      onClick={focusTarget}
      className="bg-background text-foreground focus:ring-ring sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:px-3 focus:py-2 focus:ring-2"
    >
      {t('skip_to_content.string')}
    </a>
  )
}
