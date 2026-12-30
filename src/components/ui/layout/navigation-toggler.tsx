import { useActiveModule, type AppModule } from '@/hooks/use-active-module'
import { ModuleNavIcon } from '@/lib/icons/module-nav-icons'
import { useTranslations } from 'next-intl'
import React from 'react'

interface NavigationTogglerProps {
  className?: string
}

const MODULE_BUTTON_CLASS =
  'ring-offset-background text-sidebar-foreground hover:bg-sidebar-foreground/10 hover:text-sidebar-accent-foreground aria-[current]:bg-sidebar-accent aria-[current]:text-sidebar-accent-foreground aria-[current]:hover:bg-sidebar-accent focus-visible:ring-sidebar-foreground inline-flex h-full cursor-pointer items-center justify-center rounded-md px-3 py-0 text-sm leading-none font-medium whitespace-nowrap transition-all focus-visible:ring-2 focus-visible:ring-offset-0 focus-visible:outline-hidden focus-visible:ring-inset'

/** Links between the modules: a navigation, not tabs of the same page. */
const NavigationToggler: React.FC<NavigationTogglerProps> = ({
  className = '',
}) => {
  const t = useTranslations('NAVIGATION')
  const { activeModule, selectModule } = useActiveModule()

  const modules: {
    id: AppModule
    label: string
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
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

  return (
    <nav aria-label={t('rail.label.string')} className={className}>
      <div className="border-sidebar-foreground/20 bg-sidebar text-muted-foreground grid h-10 w-full grid-cols-4 items-stretch justify-center rounded-lg border px-1 py-1">
        {modules.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-label={label}
            aria-current={activeModule === id ? 'page' : undefined}
            title={label}
            className={MODULE_BUTTON_CLASS}
            onClick={() => {
              if (activeModule !== id) selectModule(id)
            }}
          >
            <Icon className="h-6 w-6" aria-hidden />
          </button>
        ))}
      </div>
    </nav>
  )
}

export default NavigationToggler
