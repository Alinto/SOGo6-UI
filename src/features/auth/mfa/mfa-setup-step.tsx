'use client'

import QRCode from '@/components/ui/qrcode'
import type { MfaEnrollBeginData } from '@/features/auth/components/store/auth.api'
import { useTranslations } from 'next-intl'
import MfaCodeForm from './mfa-code-form'

interface Props {
  setup: MfaEnrollBeginData
  onConfirm: (code: string) => void
  isLoading?: boolean
  /** Extra classes of the confirm button (e.g. to stand out on the login panel) */
  submitClassName?: string
}

/**
 * Second half of a method setup (forced enrollment and preferences):
 * show the QR code and the secret, then ask one code to confirm.
 */
export function MfaSetupStep({
  setup,
  onConfirm,
  isLoading,
  submitClassName,
}: Props) {
  const t = useTranslations('MFA')

  return (
    <div className="grid gap-4">
      <p id="mfa-setup-scan" className="text-sm">
        {t('setup.scan.string')}
      </p>
      {setup.otpauth_uri && (
        <div>
          <QRCode text={setup.otpauth_uri} label={t('setup.qr_code.string')} />
        </div>
      )}
      {setup.secret && (
        <div id="mfa-setup-secret" className="text-sm">
          <p>{t('setup.manual.string')}</p>
          {/* Groups of 4 for readability. Separated by CSS margin, not spaces,
              so a copy/paste gives the raw key */}
          <code className="flex flex-wrap font-mono select-all">
            {setup.secret.match(/.{1,4}/g)?.map((group, i) => (
              <span key={i} className="mr-2">
                {group}
              </span>
            ))}
          </code>
        </div>
      )}
      <MfaCodeForm
        id="mfa-setup-code"
        describedBy="mfa-setup-scan mfa-setup-secret"
        onSubmit={onConfirm}
        isLoading={isLoading}
        submitLabel={t('setup.confirm.string')}
        submitClassName={submitClassName}
      />
    </div>
  )
}

export default MfaSetupStep
