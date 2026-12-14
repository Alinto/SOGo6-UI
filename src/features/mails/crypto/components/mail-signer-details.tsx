'use client'

/**
 * Signer of a signed mail, read from its certificate (S/MIME) or known key (OpenPGP) (OP#3230).
 * Fetched only when shown. Functional only: the final design comes later.
 */

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Download } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, type ReactNode } from 'react'
import {
  useGetMailSignerQuery,
  useLazyDownloadMailSignerCertificateQuery,
} from '../crypto-api'
import type { CertificateNameAttribute, MailSigner } from '../crypto-types'

interface MailSignerDetailsProps {
  accountId: string
  folder: string
  mailId: string
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="break-all">{children}</dd>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h4 className="text-muted-foreground font-medium">{title}</h4>
      <dl className="space-y-2">{children}</dl>
    </section>
  )
}

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleString() : ''
}

/** "7bc75a30…" -> "7BC7 5A30 …": readable, to compare with the one given by the sender */
export function formatFingerprint(fingerprint: string) {
  return (fingerprint.toUpperCase().match(/.{1,4}/g) ?? []).join(' ')
}

function MailSignerDetails({
  accountId,
  folder,
  mailId,
}: MailSignerDetailsProps) {
  const t = useTranslations('MAIL_CRYPTO')
  const { data, isLoading, isError } = useGetMailSignerQuery({
    accountId,
    folder,
    mailId,
  })
  const [downloadCertificate, { isFetching: isDownloading }] =
    useLazyDownloadMailSignerCertificateQuery()

  if (isLoading) {
    return (
      <p className="text-muted-foreground px-3 py-2">
        {t('signer_loading.string')}
      </p>
    )
  }
  const signer: MailSigner | null | undefined = data?.data
  if (isError || !signer) {
    return (
      <p className="text-muted-foreground px-3 py-2">
        {t('signer_unavailable.string')}
      </p>
    )
  }
  const { certificate } = signer

  // Known attributes are translated, others keep their name / OID
  const attributeLabel = (attribute: CertificateNameAttribute) => {
    const key = `attr_${attribute.name}.string`
    return t.has(key) ? t(key) : attribute.name
  }
  const attributes = (list: CertificateNameAttribute[]) =>
    list.map((attribute, index) => (
      <Field
        key={`${attribute.oid}-${index}`}
        label={attributeLabel(attribute)}
      >
        {attribute.value}
      </Field>
    ))

  const isSmime = signer.protocol === 'smime'

  // S/MIME only: a PGP signature does not hold the key of its signer
  const handleDownload = async () => {
    const result = await downloadCertificate({ accountId, folder, mailId })
    if (!result.data) return
    const url = URL.createObjectURL(result.data)
    const link = document.createElement('a')
    link.href = url
    link.download = `${certificate.emails[0] ?? 'certificate'}.pem`
    link.click()
    URL.revokeObjectURL(url)
  }

  // Validity and fingerprint: next to the issuer (S/MIME), below the identities (PGP)
  const keyFields = (
    <dl className="space-y-2">
      {certificate.revoked && (
        <dd className="text-destructive">{t('signer_revoked.string')}</dd>
      )}
      {certificate.not_before && (
        <Field label={t('signer_not_before.string')}>
          {formatDate(certificate.not_before)}
        </Field>
      )}
      {certificate.not_after && (
        <Field label={t('signer_not_after.string')}>
          {formatDate(certificate.not_after)}
        </Field>
      )}
      {certificate.serial_number && (
        <Field label={t('signer_serial_number.string')}>
          <span className="font-mono text-xs">{certificate.serial_number}</span>
        </Field>
      )}
      {certificate.key_algorithm && (
        <Field label={t('signer_algorithm.string')}>
          {certificate.key_algorithm}
        </Field>
      )}
      <Field label={t('signer_fingerprint.string')}>
        <span className="font-mono">
          {formatFingerprint(certificate.fingerprint)}
        </span>
      </Field>
    </dl>
  )

  return (
    <div
      className={cn(
        'grid gap-6 px-3 py-3 text-sm',
        isSmime && 'md:grid-cols-2'
      )}
      data-testid="mail-signer-details"
    >
      <div className="space-y-4">
        <Section title={t('signer_emails.string')}>
          {certificate.emails.map((email) => (
            <dd key={email}>{email}</dd>
          ))}
        </Section>
        {certificate.subject.length > 0 && (
          <Section title={t('signer_subject.string')}>
            {attributes(certificate.subject)}
          </Section>
        )}
        {certificate.user_ids.length > 0 && (
          <Section title={t('signer_user_ids.string')}>
            {certificate.user_ids.map((userId) => (
              <dd key={userId}>{userId}</dd>
            ))}
          </Section>
        )}
        {!isSmime && keyFields}
      </div>
      {isSmime && (
        <div className="space-y-4">
          {certificate.issuer.length > 0 && (
            <Section title={t('signer_issuer.string')}>
              {attributes(certificate.issuer)}
            </Section>
          )}
          {keyFields}
          <Button
            size="sm"
            variant="outline"
            disabled={isDownloading}
            onClick={() => void handleDownload()}
          >
            <Download size={16} />
            {t('signer_download.string')}
          </Button>
        </div>
      )}
    </div>
  )
}

export default memo(MailSignerDetails)
