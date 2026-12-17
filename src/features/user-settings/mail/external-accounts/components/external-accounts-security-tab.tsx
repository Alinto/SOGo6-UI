'use client'

import { AccountKeysCard } from '@/features/mails/crypto/components/mail-keys-settings'
import { useProfile } from '@/features/user-profile'
import { SettingsSection } from '@/features/user-settings/components/settings-page-layout'
import { useTranslations } from 'next-intl'

interface ImapSecurityTabProps {
  /** Id of the edited account; none while it is being created. */
  accountId?: string
}

/**
 * Signature and encryption keys of the account (S/MIME or OpenPGP, one per
 * account), the same card as in Settings > Signature and encryption. Keys are
 * added to a saved account: none while it is being created.
 */
function ImapSecurityTab({ accountId }: ImapSecurityTabProps) {
  const t = useTranslations('US_MAIL_EXTERNAL_ACCOUNTS')
  const { allMailboxes, smimeEnabled, pgpEnabled } = useProfile()
  if (!smimeEnabled && !pgpEnabled) return null
  const mailbox = accountId
    ? allMailboxes.find((m) => String(m.id) === String(accountId))
    : undefined

  return (
    <div className="mt-6">
      <SettingsSection title={t('sections.certificate.string')}>
        {mailbox ? (
          <AccountKeysCard
            mailbox={mailbox}
            smimeEnabled={smimeEnabled}
            pgpEnabled={pgpEnabled}
          />
        ) : (
          <p className="text-muted-foreground text-sm">
            {t('sections.certificate.after_save')}
          </p>
        )}
      </SettingsSection>
    </div>
  )
}

export default ImapSecurityTab
