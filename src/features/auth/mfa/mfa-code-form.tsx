'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { focusIfLost } from '@/lib/a11y/focus'
import { useTranslations } from 'next-intl'
import React from 'react'

interface Props {
  id: string
  /** Ids of the texts to read with the field (what to do, the secret key). */
  describedBy?: string
  onSubmit: (code: string) => void
  isLoading?: boolean
  submitLabel: string
  className?: string
  /** Extra classes of the submit button (e.g. to stand out on the login panel) */
  submitClassName?: string
}

/** Basic form with one MFA code field (6 digits for TOTP) */
export function MfaCodeForm({
  id,
  describedBy,
  onSubmit,
  isLoading = false,
  submitLabel,
  className,
  submitClassName,
}: Props) {
  const t = useTranslations('MFA')
  const [code, setCode] = React.useState('')

  // The field is disabled while its value is checked: it lost the focus.
  const wasLoading = React.useRef(isLoading)
  React.useEffect(() => {
    const isDone = wasLoading.current && !isLoading
    wasLoading.current = isLoading
    if (isDone) return focusIfLost(() => document.getElementById(id))
  }, [id, isLoading])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const value = code.replace(/\s/g, '')
    if (value) onSubmit(value)
  }

  return (
    <form className={className} onSubmit={handleSubmit}>
      <div className="mb-4 grid gap-2">
        <Label htmlFor={id}>{t('code.label.string')}</Label>
        <Input
          id={id}
          aria-describedby={describedBy}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={64}
          autoFocus
          disabled={isLoading}
        />
      </div>
      <Button
        type="submit"
        className={submitClassName}
        disabled={isLoading || !code.trim()}
      >
        {submitLabel}
      </Button>
    </form>
  )
}

export default MfaCodeForm
