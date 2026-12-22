'use client'

import { useIsMobile } from '@/hooks/use-mobile'
import { useTranslations } from 'next-intl'
import { createPortal } from 'react-dom'
import { Toaster } from 'sonner'

export const NotificationToaster = () => {
  const isMobile = useIsMobile()
  const t = useTranslations('COMMONS')
  const labels = {
    containerAriaLabel: t('notifications_region.string'),
    toastOptions: { closeButtonAriaLabel: t('close.string') },
  }

  if (isMobile) {
    return createPortal(
      <Toaster
        position="bottom-center"
        richColors
        closeButton
        expand
        duration={5000}
        {...labels}
      />,
      document.body
    )
  }
  return (
    <Toaster
      position="top-right"
      richColors
      closeButton
      expand
      duration={5000}
      {...labels}
    />
  )
}
