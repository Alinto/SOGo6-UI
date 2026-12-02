import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { DropdownMenuItem } from '@radix-ui/react-dropdown-menu'
import { Check } from 'lucide-react'
import { DynamicIcon } from 'lucide-react/dynamic'
import { useTranslations } from 'next-intl'
import { useMemo, useState } from 'react'
import { AutoSizer, List } from 'react-virtualized'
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

interface SearchFoldersProps {
  value: string
  onValueChange: (path: string) => void
  accountId?: string
  pinnedPaths?: string[]
}

const SearchFolders = ({
  value,
  onValueChange,
  accountId,
  pinnedPaths = [],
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

  const selectedFolder = useMemo(() => {
    if (pinnedPaths.includes(value)) return undefined
    return flatData.find((f) => f.path === value)
  }, [flatData, value, pinnedPaths])

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={selectedFolder ? 'default' : 'outline'}>
          {selectedFolder
            ? getFolderLabel(selectedFolder, t)
            : t('search.others.string')}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuGroup>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('search.folders.string')}
          />
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup className="max-h-96 w-72 overflow-y-auto p-0">
          <div style={{ height: 384, width: 288 }}>
            <AutoSizer>
              {({ height, width }) => (
                <List
                  width={width}
                  height={height}
                  rowCount={filteredData.length}
                  rowHeight={36}
                  rowRenderer={({ index, key, style }) => {
                    const f = filteredData[index]
                    return (
                      <div key={key} style={style}>
                        <DropdownMenuItem
                          className="hover:bg-accent flex cursor-pointer items-center truncate rounded-md px-2"
                          style={{ paddingLeft: f.level * 20 }}
                          aria-selected={f.path === value}
                          onClick={() => onValueChange(f.path)}
                        >
                          <DynamicIcon
                            name={iconSelectorByType(f.type)}
                            className="mr-2 h-4 w-4"
                          />
                          {getFolderLabel(f, t)}
                          {f.path === value && (
                            <Check className="ml-auto h-4 w-4" />
                          )}
                        </DropdownMenuItem>
                      </div>
                    )
                  }}
                />
              )}
            </AutoSizer>
          </div>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default SearchFolders
