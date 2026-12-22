'use client'

import { AppIcon } from '@/components/ui/app-icon'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { iconSelectorByType } from '@/features/mails/components/utils'
import type { ImapFolder } from '@/features/mails/mails-types'
import { useGetFoldersQuery } from '@/features/mails/store/mails-api'
import { getFolderLabel } from '@/features/mails/utils/folder-path-from-params'
import { cn } from '@/lib/utils'
import { Check, ChevronsUpDown } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useMemo, useState, type AriaAttributes } from 'react'

interface FlattenedFolder extends ImapFolder {
  level: number
  key: string
  /** Folder chain with special folders translated, e.g. "Inbox / Work". */
  label: string
}

function flattenFolders(
  folders: ImapFolder[],
  translate: (key: string) => string,
  level = 0,
  parentPath = '',
  parentLabel = ''
): FlattenedFolder[] {
  let result: FlattenedFolder[] = []
  for (const folder of folders) {
    const key = folder.path || `${parentPath}/${folder.name}`
    const name = getFolderLabel(folder, translate)
    const label = parentLabel ? `${parentLabel} / ${name}` : name
    result.push({ ...folder, level, key, label })
    if (folder.subfolders?.length) {
      result = result.concat(
        flattenFolders(
          folder.subfolders,
          translate,
          level + 1,
          folder.path || folder.name,
          label
        )
      )
    }
  }
  return result
}

interface FolderSelectFieldProps {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  accountId?: string
  className?: string
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: AriaAttributes['aria-invalid']
}

function FolderSelectField({
  value,
  onChange,
  disabled = false,
  accountId = '0',
  className,
  id,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
}: FolderSelectFieldProps) {
  const t = useTranslations('US_MAIL_FILTERS')
  const tMailsCommons = useTranslations('MAILS_COMMONS')
  const [open, setOpen] = useState(false)
  const { data, isLoading } = useGetFoldersQuery({ accountId })

  const folders = useMemo(() => {
    if (!data) return []
    const roots = Array.isArray(data) ? data : [data]
    return flattenFolders(roots, tMailsCommons)
  }, [data, tMailsCommons])

  const selectedFolder = folders.find(
    (folder) => (folder.path || folder.name) === value
  )
  const displayLabel =
    selectedFolder?.label || value || t('folder_select.placeholder.string')

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled || isLoading}
          className={cn(
            'h-9 w-full justify-between font-normal',
            !value && 'text-muted-foreground',
            className
          )}
          // Inside a form field, its <label> is the name.
          aria-label={id ? undefined : t('folder_select.aria_label.string')}
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
        >
          <span className="truncate">{displayLabel}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] p-0"
        align="start"
      >
        <Command>
          <CommandInput placeholder={t('folder_select.search.string')} />
          <CommandList className="max-h-[200px]">
            <CommandEmpty>{t('folder_select.empty.string')}</CommandEmpty>
            <CommandGroup>
              {folders.map((folder) => {
                const folderPath = folder.path || folder.name
                const isSelected = value === folderPath

                return (
                  <CommandItem
                    key={folder.key}
                    value={folderPath}
                    keywords={[folder.label]}
                    onSelect={() => {
                      onChange(folderPath)
                      setOpen(false)
                    }}
                    className="gap-2"
                    style={{ paddingLeft: 8 + folder.level * 12 }}
                  >
                    <AppIcon
                      name={iconSelectorByType(folder.type)}
                      className="h-4 w-4 shrink-0 opacity-70"
                    />
                    <span className="truncate">{folder.label}</span>
                    {isSelected && (
                      <span className="sr-only">
                        {t('folder_select.selected.string')}
                      </span>
                    )}
                    <Check
                      aria-hidden="true"
                      className={cn(
                        'ml-auto h-4 w-4 shrink-0',
                        isSelected ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export default memo(FolderSelectField)
