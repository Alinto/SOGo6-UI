'use client'

import { useIsMobile } from '@/hooks/use-mobile'
import { usePathname } from 'next/navigation'
import { createPortal } from 'react-dom'
import { Toaster } from 'sonner'

/** The calendar page, with or without the locale in front. */
const CALENDAR_PATH = /^(\/[a-z]{2}(-[A-Z]{2})?)?\/calendars(\/|$)/

export const NotificationToaster = () => {
  const isMobile = useIsMobile()
  // The calendar has its view switcher in the top right corner.
  const isCalendar = CALENDAR_PATH.test(usePathname() ?? '')

  if (isMobile) {
    return createPortal(
      <Toaster
        position="bottom-center"
        richColors
        closeButton
        expand
        duration={5000}
      />,
      document.body
    )
  }
  return (
    <Toaster
      position={isCalendar ? 'bottom-right' : 'top-right'}
      richColors
      closeButton
      expand
      duration={5000}
    />
  )
}
