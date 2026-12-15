import { AppIcon } from '@/components/ui/app-icon'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import {
  Check,
  ChevronDown,
  Folder as FolderIcon,
  Layers,
  SearchIcon,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useMemo, useState } from 'react'
import { List } from 'react-virtualized'
import { ImapFolder } from '../mails-types'
import { useGetFoldersQuery } from '../store/mails-api'
import { getFolderLabel } from '../utils/folder-path-from-params'
import { getPermissionsForFolder } from '../utils/folder-permissions'
import { iconSelectorByType } from './utils'

export interface FlattenedFolder extends ImapFolder {
  level: number
  key: string
}

export function flattenFolders(
  folders: ImapFolder[],
  level = 0,
  parentPath = ''
): FlattenedFolder[] {
  let result: FlattenedFolder[] = []
  for (const f of folders) {
    // A real folder the user can't read (no `l`/`r` right) can't be searched.
    // Non-selectable folders stay: they are only parents of searchable ones.
    const isSearchable =
      f.selectable === false || getPermissionsForFolder(f).canRead
    if (isSearchable) {
      result.push({ ...f, level, key: f.path || `${parentPath}/${f.name}` })
    }
    if (f.subfolders?.length) {
      result = result.concat(
        flattenFolders(f.subfolders, level + 1, f.path || f.name)
      )
    }
  }
  return result
}

/** Folder scope meaning "every folder of the account". */
export const ALL_FOLDERS = 'all'

// Menu rows: same height and text size as the app's other menus. Every
// row starts at ROW_PADDING, subfolders indented by LEVEL_INDENT per level.
const ROW_HEIGHT = 32
const MAX_VISIBLE_ROWS = 12
const ROW_PADDING = 8
const LEVEL_INDENT = 16
// Content width (w-72) minus its 1px border and 4px padding on each side.
const LIST_WIDTH = 278
const ROW_CLASS = 'h-8 pr-2'
const SELECTED_ROW_CLASS = 'bg-accent font-medium'

interface SearchFoldersProps {
  value: string
  onValueChange: (path: string) => void
  accountId?: string
}

/**
 * Folder scope of the advanced search: one menu holding every searchable
 * folder plus "All folders", with a filter field for long folder trees.
 */
const SearchFolders = ({
  value,
  onValueChange,
  accountId,
}: SearchFoldersProps) => {
  const { data } = useGetFoldersQuery({ accountId })
  const [search, setSearch] = useState('')
  const t = useTranslations('MAILS_COMMONS')

  // Flattened once and reused below: filtering needs the tree walked
  // separately (an ancestor is kept whenever one of its descendants
  // matches, so the match stays reachable), but the selected-folder lookup
  // doesn't care about the search query and can read straight off this.
  const flatData = useMemo(
    () => flattenFolders(Array.isArray(data) ? data : data ? [data] : []),
    [data]
  )

  const filteredData = useMemo(() => {
    if (!search) return flatData

    const filterFolders = (
      folders: ImapFolder[],
      query: string
    ): ImapFolder[] => {
      return folders
        .map((folder: ImapFolder): ImapFolder | null => {
          const filteredSubfolders = folder.subfolders
            ? filterFolders(folder.subfolders, query)
            : undefined
          const lowerQuery = query.toLowerCase()
          if (
            folder.name.toLowerCase().includes(lowerQuery) ||
            getFolderLabel(folder, t).toLowerCase().includes(lowerQuery) ||
            (filteredSubfolders && filteredSubfolders.length > 0)
          ) {
            return { ...folder, subfolders: filteredSubfolders }
          }
          return null
        })
        .filter((folder): folder is ImapFolder => folder !== null)
    }

    return data
      ? flattenFolders(
          filterFolders(Array.isArray(data) ? data : [data], search)
        )
      : []
  }, [data, flatData, search, t])

  const selectedFolder = useMemo(
    () => flatData.find((f) => f.path === value),
    [flatData, value]
  )
  const isAllFolders = value === ALL_FOLDERS
  // Before the folders are loaded, the raw path is the best label we have.
  const triggerLabel = isAllFolders
    ? t('search.folders_all.string')
    : selectedFolder
      ? getFolderLabel(selectedFolder, t)
      : value

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="bg-background max-w-64 min-w-0 justify-between font-normal"
        >
          <FolderIcon className="text-muted-foreground size-4" aria-hidden />
          <span className="truncate">{triggerLabel}</span>
          <ChevronDown className="text-muted-foreground size-4" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        <div className="relative">
          <SearchIcon
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
            aria-hidden
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            // The menu's type-to-select would move the focus to a folder
            // while typing here: only let the navigation keys reach it.
            onKeyDown={(e) => {
              if (!['ArrowDown', 'ArrowUp', 'Escape', 'Tab'].includes(e.key)) {
                e.stopPropagation()
              }
            }}
            placeholder={t('search.folders_filter.string')}
            aria-label={t('search.folders_filter.string')}
            className="h-8 pl-8 text-sm"
          />
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className={cn(ROW_CLASS, isAllFolders && SELECTED_ROW_CLASS)}
          style={{ paddingLeft: ROW_PADDING }}
          aria-selected={isAllFolders}
          onClick={() => onValueChange(ALL_FOLDERS)}
        >
          <Layers className="text-muted-foreground size-4" aria-hidden />
          <span className="flex-1 truncate">
            {t('search.folders_all.string')}
          </span>
          {isAllFolders && <Check className="size-4" aria-hidden />}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {filteredData.length === 0 ? (
          <p className="text-muted-foreground px-2 py-1.5 text-sm">
            {t('search.folders_empty.string')}
          </p>
        ) : (
          <List
            width={LIST_WIDTH}
            // As tall as its rows, up to MAX_VISIBLE_ROWS, then it scrolls.
            height={Math.min(filteredData.length, MAX_VISIBLE_ROWS) * ROW_HEIGHT}
            rowCount={filteredData.length}
            rowHeight={ROW_HEIGHT}
            rowRenderer={({ index, key, style }) => {
              const f = filteredData[index]
              const selected = f.path === value
              return (
                <div key={key} style={style}>
                  <DropdownMenuItem
                    className={cn(ROW_CLASS, selected && SELECTED_ROW_CLASS)}
                    style={{ paddingLeft: ROW_PADDING + f.level * LEVEL_INDENT }}
                    aria-selected={selected}
                    onClick={() => onValueChange(f.path)}
                  >
                    <AppIcon
                      name={iconSelectorByType(f.type)}
                      className="text-muted-foreground size-4 shrink-0"
                    />
                    <span className="flex-1 truncate">
                      {getFolderLabel(f, t)}
                    </span>
                    {selected && <Check className="size-4" aria-hidden />}
                  </DropdownMenuItem>
                </div>
              )
            }}
          />
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default SearchFolders
