'use client'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { useRouter } from '@/lib/i18n/navigation'
import { cn } from '@/lib/utils'
import { Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { memo } from 'react'
import type { VCard } from '../../address-books-types'
import {
  getDistributionListMemberCount,
  getDistributionListName,
  getMemberDisplayLabel,
} from '../../utils/distribution-list'
import { routeParam } from '../../utils/route-param'
import { fieldRowClassName } from './contact-field-row'
import DistributionListActions from './distribution-list-actions'

const sectionHeadingClassName =
  'text-muted-foreground px-2 text-xs font-semibold tracking-wide uppercase'

function getMemberInitials(label: string) {
  const words = label
    .replace(/@.*/, '')
    .split(/[\s._-]+/)
    .filter(Boolean)
  return (
    (words[0]?.[0] ?? '?').toUpperCase() + (words[1]?.[0] ?? '').toUpperCase()
  )
}

interface DistributionListVisualizationProps {
  data: VCard
}

function DistributionListVisualization({
  data,
}: DistributionListVisualizationProps) {
  const t = useTranslations('DISTRIBUTION_LIST_FORM')
  const { push } = useRouter()
  const bookId = routeParam(useParams().book_id) ?? ''
  const memberCount = getDistributionListMemberCount(data)

  const handleMemberClick = (contactId?: string) => {
    if (!contactId || !bookId) return
    push(`/address_books/${bookId}/${contactId}`)
  }

  return (
    <Card className="flex h-full w-full min-w-0 flex-col overflow-hidden">
      <CardHeader className="pb-4">
        <div className="flex w-full max-w-3xl min-w-0 flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
            <Avatar className="h-14 w-14 shrink-0 sm:h-16 sm:w-16">
              <AvatarFallback className="bg-primary/10 text-primary">
                <Users className="h-6 w-6" aria-hidden />
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <h1 className="text-foreground line-clamp-2 min-w-0 text-xl font-semibold tracking-tight break-words">
                  {getDistributionListName(data)}
                </h1>
                <Badge variant="secondary" className="shrink-0">
                  {t('list_badge.string')}
                </Badge>
              </div>
              <p className="text-muted-foreground truncate text-sm">
                {t('member_count.string', { number: memberCount })}
              </p>
            </div>
          </div>
          <div className="flex w-full min-w-0 shrink-0 flex-wrap items-center gap-2 xl:w-auto">
            <DistributionListActions list={data} bookId={bookId} />
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex min-w-0 flex-1 flex-col gap-5 overflow-y-auto [scrollbar-gutter:stable] *:w-full *:max-w-3xl">
        {data.note && (
          <section aria-labelledby="list-note-heading" className="space-y-2">
            <h2 id="list-note-heading" className={sectionHeadingClassName}>
              {t('fields.note.string')}
            </h2>
            <p className="text-foreground px-2 text-sm break-words whitespace-pre-wrap">
              {data.note}
            </p>
          </section>
        )}

        <section aria-labelledby="list-members-heading" className="space-y-2">
          {data.note && <Separator className="mb-4" />}
          <h2 id="list-members-heading" className={sectionHeadingClassName}>
            {t('members.string')}
          </h2>
          {memberCount === 0 ? (
            <p className="text-muted-foreground px-2 text-sm">
              {t('no_members.string')}
            </p>
          ) : (
            <ul className="space-y-0.5">
              {(data.members ?? []).map((member, index) => {
                const label = getMemberDisplayLabel(member)
                const isClickable = Boolean(member.contactId)
                return (
                  <li key={`${member.contactId ?? member.email}-${index}`}>
                    <button
                      type="button"
                      className={cn(
                        fieldRowClassName,
                        'w-full text-left disabled:cursor-default'
                      )}
                      onClick={() => handleMemberClick(member.contactId)}
                      disabled={!isClickable}
                    >
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarFallback className="text-xs">
                          {getMemberInitials(label)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm font-medium">
                          {label}
                        </span>
                        {member.email && member.email !== label ? (
                          <span className="text-muted-foreground truncate text-xs">
                            {member.email}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </CardContent>
    </Card>
  )
}

export default memo(DistributionListVisualization)
