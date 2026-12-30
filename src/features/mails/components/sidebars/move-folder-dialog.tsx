'use client'

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import Spinner from '@/components/ui/spinner'
import { useTranslations } from 'next-intl'
import { useMemo, useState } from 'react'
import type { ImapFolder } from '../../mails-types'
import {
  useGetFoldersQuery,
  useMoveFolderMutation,
} from '../../store/mails-api'
import { getFolderLabel } from '../../utils/folder-path-from-params'
import { getPermissionsForFolder } from '../../utils/folder-permissions'

export interface MoveFolderDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  accountId: string
  folderPath: string
  folderName: string
  /** Translated label shown to the user (special folders); defaults to folderName. */
  folderDisplayName?: string
  folderDelimiter: string
}

function flattenFolderPaths(
  folders: ImapFolder[],
  excludePath: string,
  translate: (key: string) => string,
  prefix = ''
): { path: string; label: string }[] {
  const result: { path: string; label: string }[] = []

  for (const folder of folders) {
    if (folder.path === excludePath) continue
    if (folder.path.startsWith(`${excludePath}/`)) continue

    const name = getFolderLabel(folder, translate)
    const label = prefix ? `${prefix} / ${name}` : name
    // Moving under a folder creates a subfolder there: needs the `k` right.
    if (
      folder.selectable !== false &&
      getPermissionsForFolder(folder).canCreateSubfolder
    ) {
      result.push({ path: folder.path, label })
    }

    const nested = folder.subfolders ?? folder.children ?? []
    if (nested.length > 0) {
      result.push(...flattenFolderPaths(nested, excludePath, translate, label))
    }
  }

  return result
}

export function MoveFolderDialog({
  open,
  onOpenChange,
  accountId,
  folderPath,
  folderName,
  folderDisplayName,
  folderDelimiter,
}: MoveFolderDialogProps) {
  const t = useTranslations('MAILS_COMMONS')
  const { data: folders = [] } = useGetFoldersQuery({ accountId })
  const [moveFolder, { isLoading }] = useMoveFolderMutation()
  const [parentPath, setParentPath] = useState('')

  const parentOptions = useMemo(
    () => [
      { path: '', label: t('folders.actions.move_to_dialog.root.string') },
      ...flattenFolderPaths(folders, folderPath, t),
    ],
    [folders, folderPath, t]
  )

  const handleSubmit = async () => {
    const newPath = parentPath
      ? `${parentPath}${folderDelimiter}${folderName}`
      : folderName

    try {
      await moveFolder({
        accountId,
        folderPath,
        newPath,
      }).unwrap()
      onOpenChange(false)
    } catch {
      // handled by notification handler
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t('folders.actions.move_to_dialog.title.string')}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t('folders.actions.move_to_dialog.description.string', {
              folder: folderDisplayName ?? folderName,
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Select value={parentPath} onValueChange={setParentPath}>
          <SelectTrigger
            aria-label={t('folders.actions.move_to_dialog.placeholder.string')}
          >
            <SelectValue
              placeholder={t(
                'folders.actions.move_to_dialog.placeholder.string'
              )}
            />
          </SelectTrigger>
          <SelectContent>
            {parentOptions.map((option) => (
              <SelectItem key={option.path || '__root__'} value={option.path}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>
            {t('folders.actions.move_to_dialog.cancel.string')}
          </AlertDialogCancel>
          <Button disabled={isLoading} onClick={() => void handleSubmit()}>
            {isLoading ? (
              <Spinner />
            ) : (
              t('folders.actions.move_to_dialog.confirm.string')
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
