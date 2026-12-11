import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar'
import { useExpandSidebarOnMailDrag } from '@/features/mails/hooks/use-expand-sidebar-on-mail-drag'
import { Link } from '@/lib/i18n/navigation'
import { useTranslations } from 'next-intl'

import React from 'react'
import SidebarsContent from './app-sidebar-content'
import { AppSidebarMobileEffects } from './app-sidebar-mobile-effects'

/** The SOGo wordmark, tinted with the sidebar text color through a CSS mask
 *  so that it stays readable in every theme (light and dark sidebars). */
const LOGO_MASK_STYLE: React.CSSProperties = {
  maskImage: 'url(/images/sogo-full.svg)',
  WebkitMaskImage: 'url(/images/sogo-full.svg)',
  maskSize: 'contain',
  WebkitMaskSize: 'contain',
  maskRepeat: 'no-repeat',
  WebkitMaskRepeat: 'no-repeat',
  maskPosition: 'left center',
  WebkitMaskPosition: 'left center',
}

function DesktopSidebarLogo() {
  const t = useTranslations('COMMONS')
  return (
    <div className="flex h-14 shrink-0 items-center px-4">
      <Link
        href="/u/0/INBOX"
        aria-label={t('inbox.string')}
        title={t('inbox.string')}
        className="focus-visible:ring-sidebar-foreground rounded-md outline-none focus-visible:ring-2"
      >
        <span
          aria-hidden
          data-testid="sidebar-logo"
          className="text-sidebar-foreground block h-8 w-[3.65rem] bg-current"
          style={LOGO_MASK_STYLE}
        />
      </Link>
    </div>
  )
}

export function AppSidebar(): React.JSX.Element {
  useExpandSidebarOnMailDrag()
  // On desktop, the module switch and the collapse button are in the module
  // rail (AppRail): the sidebar holds a small logo and the module's content,
  // and collapsing hides it completely (the rail is the collapsed state).
  const { isMobile } = useSidebar()

  return (
    <Sidebar collapsible="offcanvas">
      <AppSidebarMobileEffects />
      {isMobile ? (
        <SidebarHeader className="flex h-35 rounded-br-2xl" />
      ) : (
        <DesktopSidebarLogo />
      )}
      <SidebarContent
        className="scrollbar-thin-gray overflow-y-auto border-t-0 p-0 [scrollbar-gutter:auto]! max-md:mt-1 max-md:pt-1"
        style={{
          scrollbarWidth: 'thin',
          scrollbarColor: 'hsl(var(--sidebar-foreground) / 0.35) transparent',
          scrollbarGutter: 'stable',
        }}
      >
        <SidebarsContent />
      </SidebarContent>
      {isMobile && (
        <SidebarFooter className="flex justify-end p-0">
          <SidebarTrigger className="mb-2 ml-auto h-10 w-15 rounded-r-none" />
        </SidebarFooter>
      )}
    </Sidebar>
  )
}
