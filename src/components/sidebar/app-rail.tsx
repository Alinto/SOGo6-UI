'use client'

import { useSidebar } from '@/components/ui/sidebar'
import { TooltipWrapper } from '@/components/ui/tooltip'
import { useGetFoldersQuery } from '@/features/mails/store/mails-api'
import { findInbox } from '@/features/mails/utils/find-inbox'
import { useProfile } from '@/features/user-profile'
import { useActiveModule, type AppModule } from '@/hooks/use-active-module'
import { useCurrentModuleCreateAction } from '@/hooks/use-module-create-action'
import { Link } from '@/lib/i18n/navigation'
import { ModuleNavIcon } from '@/lib/icons/module-nav-icons'
import { cn } from '@/lib/utils'
import { ChevronsLeft, ChevronsRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import React, { memo } from 'react'

const MAIN_ACCOUNT_ID = '0'

const LOGO_MASK_STYLE: React.CSSProperties = {
  maskImage: 'url(/images/sogo-compact.svg)',
  WebkitMaskImage: 'url(/images/sogo-compact.svg)',
  maskSize: 'contain',
  WebkitMaskSize: 'contain',
  maskRepeat: 'no-repeat',
  WebkitMaskRepeat: 'no-repeat',
  maskPosition: 'center',
  WebkitMaskPosition: 'center',
}

const RAIL_BUTTON_CLASS =
  'text-rail-foreground hover:bg-rail-foreground/10 focus-visible:ring-rail-foreground relative flex size-10 cursor-pointer items-center justify-center rounded-lg transition-colors outline-none focus-visible:ring-2 [&_svg]:size-5'

/** Unread messages of the main account's INBOX, from the folder tree cache
 *  that the mail sidebar and the mail SSE events keep up to date. */
function useInboxUnseenCount(): number {
  const { moduleAccess, isLoading } = useProfile()
  const hasMail =
    isLoading || moduleAccess.length === 0 || moduleAccess.includes('mail')
  const { data } = useGetFoldersQuery(
    { accountId: MAIN_ACCOUNT_ID },
    { skip: !hasMail }
  )
  return findInbox(data)?.unseen_count ?? 0
}

const AppRail: React.FC = () => {
  const t = useTranslations('NAVIGATION')
  const tCommons = useTranslations('COMMONS')
  const { activeModule, selectModule } = useActiveModule()
  const { open, toggleSidebar } = useSidebar()
  const unseenCount = useInboxUnseenCount()
  const createAction = useCurrentModuleCreateAction()
  // With the side panel open, its own "create" button is in view.
  const showCreate = !open && createAction !== null

  const modules: {
    id: AppModule
    label: string
    icon: React.ComponentType
  }[] = [
    { id: 'mail', label: t('mail.string'), icon: ModuleNavIcon.Mail.icon },
    {
      id: 'calendars',
      label: t('calendar.string'),
      icon: ModuleNavIcon.Calendar.icon,
    },
    {
      id: 'address_books',
      label: t('address_book.string'),
      icon: ModuleNavIcon.AddressBook.icon,
    },
    { id: 'tasks', label: t('tasks.string'), icon: ModuleNavIcon.Tasks.icon },
  ]

  const unseenLabel = unseenCount > 99 ? '99+' : String(unseenCount)
  const toggleLabel = open
    ? t('rail.collapse_panel.string')
    : t('rail.expand_panel.string')

  return (
    <nav
      aria-label={t('rail.label.string')}
      data-testid="app-rail"
      className="bg-rail text-rail-foreground relative z-40 hidden h-svh w-(--app-rail-width) shrink-0 flex-col items-center pb-3 md:flex"
    >
      {/* Same height as the side panel's logo row, so both logos line up.
          With the panel hidden, its "create" button takes the logo's place:
          the modules below never move when the panel toggles. */}
      <div className="flex h-14 shrink-0 items-center">
        {showCreate && createAction ? (
          <TooltipWrapper content={createAction.label} side="right">
            <button
              type="button"
              aria-label={createAction.label}
              data-create-button
              data-testid="app-rail-create"
              onClick={createAction.onClick}
              className={cn(
                RAIL_BUTTON_CLASS,
                'border-rail-foreground/60 rounded-full border'
              )}
            >
              <createAction.icon aria-hidden />
            </button>
          </TooltipWrapper>
        ) : (
          <Link
            href="/u/0/INBOX"
            aria-label={tCommons('inbox.string')}
            title={tCommons('inbox.string')}
            className="focus-visible:ring-rail-foreground flex size-10 items-center justify-center rounded-lg outline-none focus-visible:ring-2"
          >
            <span
              aria-hidden
              data-testid="app-rail-logo"
              className="block size-8 bg-current"
              style={LOGO_MASK_STYLE}
            />
          </Link>
        )}
      </div>

      <ul className="mt-2 flex flex-col items-center gap-2">
        {modules.map((module) => {
          const isActive = activeModule === module.id
          const showBadge = module.id === 'mail' && unseenCount > 0
          const accessibleLabel = showBadge
            ? t('rail.mail_unread.string', { count: unseenCount })
            : module.label
          return (
            <li key={module.id}>
              <TooltipWrapper content={module.label} side="right">
                <button
                  type="button"
                  aria-label={accessibleLabel}
                  aria-current={isActive ? 'page' : undefined}
                  data-active={isActive}
                  onClick={() => selectModule(module.id)}
                  className={cn(
                    RAIL_BUTTON_CLASS,
                    isActive &&
                      'bg-rail-active text-rail-active-foreground hover:bg-rail-active'
                  )}
                >
                  <module.icon />
                  {showBadge && (
                    <span
                      aria-hidden
                      data-testid="app-rail-unread-badge"
                      className="bg-rail-badge text-rail-badge-foreground ring-rail absolute -top-1.5 -right-1.5 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full px-1 text-[0.625rem] leading-none font-semibold tabular-nums ring-2"
                    >
                      {unseenLabel}
                    </span>
                  )}
                </button>
              </TooltipWrapper>
            </li>
          )
        })}
      </ul>

      <div className="mt-auto">
        <TooltipWrapper content={toggleLabel} side="right">
          <button
            type="button"
            aria-label={toggleLabel}
            aria-expanded={open}
            onClick={toggleSidebar}
            className={RAIL_BUTTON_CLASS}
          >
            {open ? <ChevronsLeft /> : <ChevronsRight />}
          </button>
        </TooltipWrapper>
      </div>
    </nav>
  )
}

export default memo(AppRail)
