'use client'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { buttonVariants } from '@/components/ui/button'
import { useTranslations } from 'next-intl'
import { memo } from 'react'

interface DiscardChangesDialogProps {
  open: boolean
  onKeepEditing: () => void
  onDiscard: () => void
}

/** Asked before closing an event form that holds unsaved input. */
function DiscardChangesDialog({
  open,
  onKeepEditing,
  onDiscard,
}: DiscardChangesDialogProps) {
  const t = useTranslations('CALENDARS')

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onKeepEditing()
      }}
    >
      {/* Above the quick creation card, which is a popover. */}
      <AlertDialogContent
        className="z-(--z-popover) sm:max-w-md"
        overlayClassName="z-(--z-popover) bg-black/40"
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{t('discard.title.string')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('discard.description.string')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('discard.keep.string')}</AlertDialogCancel>
          <AlertDialogAction
            className={buttonVariants({ variant: 'destructive' })}
            onClick={onDiscard}
          >
            {t('discard.confirm.string')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export default memo(DiscardChangesDialog)
