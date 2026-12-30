'use client'

import { Progress } from '@/components/ui/progress'
import { TooltipWrapper } from '@/components/ui/tooltip'
import { useGetUserMailboxQuery } from '@/features/user-settings/mail/external-accounts/store/mailboxes-api'
import { cn } from '@/lib/utils'
import { TriangleAlert } from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { useId } from 'react'

const QUOTA_WARNING_THRESHOLD_PERCENT = 80
/** Below this usage, the header shows no quota: a bar at "3 %" is noise. */
export const QUOTA_COMPACT_VISIBLE_THRESHOLD_PERCENT = 70

interface MailboxQuotaProps {
  /** `full`: bar and sentence, in the sidebar (mobile drawer).
   *  `compact`: small bar and percentage, in the app header (desktop), only
   *  from QUOTA_COMPACT_VISIBLE_THRESHOLD_PERCENT; the sentence and the
   *  warning are in its tooltip. */
  variant?: 'full' | 'compact'
}

export function MailboxQuota({ variant = 'full' }: MailboxQuotaProps) {
  const t = useTranslations('MAILS_COMMONS')
  const format = useFormatter()
  const summaryId = useId()
  const { account } = useParams()
  const accountId = String(account ?? '0')

  const { data } = useGetUserMailboxQuery({ id: accountId })
  const quota = data?.quota

  if (!quota || !quota.storage_limit) return null

  // soft_quota_value is a percentage in hundredths (10000 = 100.00%) applied
  // to storage_limit to get the actual quota max, e.g. 5005 = 50.05%.
  const quotaMax = quota.storage_limit * (quota.soft_quota_value / 10000)

  if (!quotaMax) return null

  const percentUsed = Math.min(
    100,
    Math.max(0, (quota.storage_used / quotaMax) * 100)
  )
  const totalMb = quotaMax / 1024
  const isNearLimit = percentUsed >= QUOTA_WARNING_THRESHOLD_PERCENT
  const summary = t('account_switcher.quota.string', {
    percent: percentUsed.toFixed(2),
    total: totalMb.toFixed(0),
  })

  if (variant === 'compact') {
    if (percentUsed < QUOTA_COMPACT_VISIBLE_THRESHOLD_PERCENT) return null
    const warning = t('account_switcher.quota.warning.string')
    const shortPercent = format.number(percentUsed / 100, {
      style: 'percent',
      maximumFractionDigits: 0,
    })
    return (
      <TooltipWrapper
        side="bottom"
        content={
          <div className="flex flex-col gap-0.5">
            <span>{summary}</span>
            {isNearLimit && <span className="font-semibold">{warning}</span>}
          </div>
        }
      >
        <div
          role="group"
          tabIndex={0}
          aria-label={isNearLimit ? `${summary}. ${warning}` : summary}
          data-testid="mailbox-quota-compact"
          className="focus-visible:ring-ring flex items-center gap-2 rounded-md px-1 py-1 outline-none focus-visible:ring-2"
        >
          {isNearLimit && (
            <TriangleAlert
              aria-hidden
              className="text-warning size-4 shrink-0"
            />
          )}
          <Progress
            aria-hidden
            value={percentUsed}
            className={cn(
              'bg-header-foreground/20 h-1 w-16',
              isNearLimit
                ? '*:data-[slot=progress-indicator]:bg-warning'
                : '*:data-[slot=progress-indicator]:bg-header-foreground/70'
            )}
          />
          <span
            aria-hidden
            className="text-header-muted-foreground text-xs font-medium whitespace-nowrap tabular-nums"
          >
            {shortPercent}
          </span>
        </div>
      </TooltipWrapper>
    )
  }

  return (
    <div className="px-2 pb-2 group-data-[collapsible=icon]:hidden">
      <Progress
        value={percentUsed}
        aria-labelledby={summaryId}
        aria-valuenow={Math.round(percentUsed)}
        className="bg-sidebar-foreground/20 *:data-[slot=progress-indicator]:bg-sidebar-foreground h-1"
      />
      <div className="mt-1 flex items-center gap-1">
        {isNearLimit && (
          <TooltipWrapper
            content={t('account_switcher.quota.warning.string')}
            side="top"
          >
            <TriangleAlert
              aria-hidden
              className="text-warning h-3.5 w-3.5 shrink-0"
            />
          </TooltipWrapper>
        )}
        {isNearLimit && (
          <span className="sr-only">
            {t('account_switcher.quota.warning.string')}
          </span>
        )}
        <p
          id={summaryId}
          className="text-sidebar-foreground/70 truncate text-xs"
        >
          {summary}
        </p>
      </div>
    </div>
  )
}

export default MailboxQuota
