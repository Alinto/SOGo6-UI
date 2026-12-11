import { isAppModule, useActiveModule } from '@/hooks/use-active-module'
import { ModuleNavIcon } from '@/lib/icons/module-nav-icons'
import { useTranslations } from 'next-intl'
import React from 'react'
import { Tabs, TabsList, TabsTrigger } from '../tabs'

interface NavigationTogglerProps {
  className?: string
}

const MODULE_TAB_TRIGGER_CLASS =
  'text-sidebar-foreground hover:bg-sidebar-foreground/10 hover:text-sidebar-accent-foreground data-[state=active]:bg-sidebar-accent data-[state=active]:text-sidebar-accent-foreground data-[state=active]:hover:bg-sidebar-accent data-[state=active]:shadow-none focus-visible:ring-sidebar-foreground focus-visible:ring-offset-0 focus-visible:ring-inset h-full py-0 leading-none cursor-pointer'

const NavigationToggler: React.FC<NavigationTogglerProps> = ({
  className = '',
}) => {
  const t = useTranslations('NAVIGATION')
  const { activeModule, selectModule } = useActiveModule()

  return (
    <Tabs
      activationMode="manual"
      value={activeModule ?? ''}
      className={className}
      onValueChange={(value) => {
        if (isAppModule(value)) selectModule(value)
      }}
    >
      <TabsList className="border-sidebar-foreground/20 bg-sidebar grid h-10 w-full grid-cols-4 items-stretch border px-1 py-1">
        <TabsTrigger
          value="mail"
          aria-label={t('mail.string')}
          title={t('mail.string')}
          className={MODULE_TAB_TRIGGER_CLASS}
        >
          <ModuleNavIcon.Mail.icon className="h-6 w-6" />
        </TabsTrigger>
        <TabsTrigger
          value="address_books"
          aria-label={t('address_book.string')}
          title={t('address_book.string')}
          className={MODULE_TAB_TRIGGER_CLASS}
        >
          <ModuleNavIcon.AddressBook.icon className="h-6 w-6" />
        </TabsTrigger>
        <TabsTrigger
          value="calendars"
          aria-label={t('calendar.string')}
          title={t('calendar.string')}
          className={MODULE_TAB_TRIGGER_CLASS}
        >
          <ModuleNavIcon.Calendar.icon className="h-6 w-6" />
        </TabsTrigger>
        <TabsTrigger
          value="tasks"
          aria-label={t('tasks.string')}
          title={t('tasks.string')}
          className={MODULE_TAB_TRIGGER_CLASS}
        >
          <ModuleNavIcon.Tasks.icon className="h-6 w-6" />
        </TabsTrigger>
      </TabsList>
    </Tabs>
  )
}

export default NavigationToggler
