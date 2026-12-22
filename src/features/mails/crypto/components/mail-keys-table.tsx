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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useListFocus } from '@/hooks/use-list-focus'
import { Copy, Download, KeyRound, MoreHorizontal, Trash2 } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { memo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { PROTOCOL_LABEL, type MailKey } from '../crypto-types'

/** Upper case, in blocks of 4: `7BC7 5A30 …`. */
export function formatFingerprint(fingerprint: string) {
  return (fingerprint.toUpperCase().match(/.{1,4}/g) ?? []).join(' ')
}

/** First and last 8 characters, enough to recognise a key: `7BC7 5A30 … 470B 01BA`. */
export function shortFingerprint(fingerprint: string) {
  if (fingerprint.length <= 20) return formatFingerprint(fingerprint)
  return `${formatFingerprint(fingerprint.slice(0, 8))} … ${formatFingerprint(fingerprint.slice(-8))}`
}

function useSourceLabel() {
  const t = useTranslations('MAIL_CRYPTO')
  return (source: MailKey['source']) => {
    switch (source) {
      case 'import':
        return t('source_import.string')
      case 'manual':
        return t('source_manual.string')
      case 'collected':
        return t('source_collected.string')
    }
  }
}

interface MailKeysTableProps {
  keys: MailKey[]
  emptyText: string
  /** Text of the delete confirmation dialog */
  deleteDescription: string
  onDelete: (key: MailKey) => void
  /** Own keys only: download the public part */
  onDownload?: (key: MailKey) => void
}

function MailKeysTable({
  keys,
  emptyText,
  deleteDescription,
  onDelete,
  onDownload,
}: MailKeysTableProps) {
  const t = useTranslations('MAIL_CRYPTO')
  const sourceLabel = useSourceLabel()
  const locale = useLocale()
  const [keyToDelete, setKeyToDelete] = useState<MailKey | null>(null)
  const emptyRef = useRef<HTMLDivElement>(null)
  const listRef = useListFocus<HTMLTableSectionElement>({
    fallbackRef: emptyRef,
  })

  const copyFingerprint = async (key: MailKey) => {
    try {
      await navigator.clipboard.writeText(key.fingerprint)
      toast.success(t('fingerprint_copied.string'))
    } catch {
      toast.error(t('copy_failed.string'))
    }
  }

  if (keys.length === 0) {
    return (
      <div
        ref={emptyRef}
        tabIndex={-1}
        className="text-muted-foreground flex flex-col items-center gap-2 py-6 text-center"
      >
        <KeyRound className="h-10 w-10 opacity-30" aria-hidden />
        <p className="text-sm">{emptyText}</p>
      </div>
    )
  }

  return (
    <>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('email.string')}</TableHead>
              <TableHead>{t('protocol.string')}</TableHead>
              <TableHead>{t('fingerprint.string')}</TableHead>
              <TableHead className="hidden md:table-cell">
                {t('expires.string')}
              </TableHead>
              <TableHead className="hidden md:table-cell">
                {t('source.string')}
              </TableHead>
              <TableHead className="w-10">
                <span className="sr-only">{t('actions.string')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody ref={listRef}>
            {keys.map((key) => (
              <TableRow key={key.hash} data-focus-item={key.hash}>
                <TableCell className="font-medium">
                  {key.emails.join(', ')}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">
                    {PROTOCOL_LABEL[key.protocol]}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span
                    className="font-mono text-xs whitespace-nowrap"
                    title={formatFingerprint(key.fingerprint)}
                  >
                    {shortFingerprint(key.fingerprint)}
                  </span>
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  {key.expires_at
                    ? new Date(key.expires_at * 1000).toLocaleDateString(locale)
                    : t('never.string')}
                </TableCell>
                <TableCell className="text-muted-foreground hidden md:table-cell">
                  {sourceLabel(key.source)}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t('key_actions.string', {
                          email: key.email,
                        })}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {onDownload && (
                        <DropdownMenuItem onSelect={() => onDownload(key)}>
                          <Download className="mr-2 h-4 w-4" />
                          {t('download.string')}
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        onSelect={() => void copyFingerprint(key)}
                      >
                        <Copy className="mr-2 h-4 w-4" />
                        {t('copy_fingerprint.string')}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onSelect={() => setKeyToDelete(key)}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        {t('delete.string')}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <AlertDialog
        open={!!keyToDelete}
        onOpenChange={(open) => !open && setKeyToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('delete_title.string')}</AlertDialogTitle>
            <AlertDialogDescription>{deleteDescription}</AlertDialogDescription>
            {keyToDelete && (
              <div className="bg-muted rounded-md p-2 text-xs">
                <p className="font-medium">{keyToDelete.email}</p>
                <p className="font-mono break-all">
                  {formatFingerprint(keyToDelete.fingerprint)}
                </p>
              </div>
            )}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel.string')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (keyToDelete) onDelete(keyToDelete)
                setKeyToDelete(null)
              }}
            >
              {t('delete.string')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export default memo(MailKeysTable)
