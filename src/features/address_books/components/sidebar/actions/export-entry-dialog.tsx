'use client'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import Spinner from '@/components/ui/spinner'
import { useTranslations } from 'next-intl'
import { memo, useId, useState } from 'react'
import { useContactJobRunner } from '../../../hooks/use-contact-job-runner'
import {
  useExportContactDocumentMutation,
  useExportListDocumentMutation,
} from '../../../store/address-books-api'
import type { ContactTransferFormat } from '../../../utils/contact-transfer-formats'
import { getContactApiErrorMessageKey } from '../../../utils/map-contact-api-error'
import type { ContactKind } from '../../address-books-types'

const FORMATS: ContactTransferFormat[] = ['json', 'vcard3', 'vcard4', 'ldif']

type ExportEntryDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  bookId: string
  entryId: string
  entryLabel: string
  kind?: ContactKind
}

function ExportEntryDialog({
  open,
  onOpenChange,
  bookId,
  entryId,
  entryLabel,
  kind = 'individual',
}: ExportEntryDialogProps) {
  const t = useTranslations('ADDRESS_BOOKS_SIDEBAR')
  const fieldId = useId()
  const tErrors = useTranslations('ADDRESS_BOOKS_ERRORS')
  const [format, setFormat] = useState<ContactTransferFormat>('vcard3')
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [exportContact, { isLoading: isExportingContact }] =
    useExportContactDocumentMutation()
  const [exportList, { isLoading: isExportingList }] =
    useExportListDocumentMutation()
  const { startJob, isPolling, isSuccess } = useContactJobRunner()

  const isSubmitting = isExportingContact || isExportingList || isPolling

  const handleSubmit = async () => {
    setSubmitError(null)
    try {
      const response =
        kind === 'group'
          ? await exportList({ bookId, listId: entryId, format }).unwrap()
          : await exportContact({
              bookId,
              contactId: entryId,
              format,
            }).unwrap()
      startJob(response, {
        operation: 'export',
        label: entryLabel,
        format,
      })
    } catch (error) {
      setSubmitError(tErrors(getContactApiErrorMessageKey(error, 'toast')))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <div className="space-y-4">
          <div>
            <DialogTitle asChild className="leading-7 tracking-normal">
              <h3>{t('export.submit.string')}</h3>
            </DialogTitle>
            <DialogDescription>
              {t('export.description.string')}
            </DialogDescription>
          </div>

          {submitError && (
            <p role="alert" className="text-destructive text-sm">
              {submitError}
            </p>
          )}
          {isSuccess && (
            <p role="status" className="text-sm">
              {t('export.success.string')}
            </p>
          )}

          {!isSuccess && (
            <>
              <div className="space-y-2">
                <Label htmlFor={`${fieldId}-format`}>
                  {t('export.format.string')}
                </Label>
                <Select
                  value={format}
                  onValueChange={(value) =>
                    setFormat(value as ContactTransferFormat)
                  }
                >
                  <SelectTrigger id={`${fieldId}-format`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FORMATS.map((entry) => (
                      <SelectItem key={entry} value={entry}>
                        {t(`import.format_${entry}.string`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {isPolling && (
                <div
                  role="status"
                  className="text-muted-foreground flex items-center gap-2 text-sm"
                >
                  <Spinner />
                  {t('export.processing.string')}
                </div>
              )}

              <Button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting && <Spinner className="mr-2" />}
                {t('export.submit.string')}
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default memo(ExportEntryDialog)
