'use client'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useMailListStatusFilter } from '@/features/mails/hooks/use-mail-list-status-filter'
import {
  type MailListDensity,
  setMailDensity,
} from '@/features/mails/store/mail-layout-slice'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import type { RootState } from '@/lib/redux/store'
import { SlidersHorizontal } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import React, { memo } from 'react'

/** Default sort, kept out of the URL (see useFolderMessages). */
const DEFAULT_SORT = 't_asc'

interface ListDisplayMenuProps {
  /** Classes of the visible label (e.g. to keep only the icon); the button
   *  keeps its accessible name. */
  labelClassName?: string
}

/**
 * Display options of the mail list in one menu: sort, row density and the "read messages only" filter, which is used too rarely
 * to deserve a button of its own.
 */
const ListDisplayMenu: React.FC<ListDisplayMenuProps> = ({
  labelClassName,
}) => {
  const t = useTranslations('MAILS_LIST')
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const dispatch = useAppDispatch()
  const density = useAppSelector((state: RootState) => state.mailLayout.density)
  const { value: filter, setValue: setFilter } = useMailListStatusFilter()
  const sort = params.get('sort') || DEFAULT_SORT
  const label = t('display.label.string')

  const onSortChange = (value: string) => {
    const newParams = new URLSearchParams(params.toString())
    if (value === DEFAULT_SORT) {
      newParams.delete('sort')
    } else {
      newParams.set('sort', value)
    }
    const query = newParams.toString()
    router.replace(query ? `${pathname}?${query}` : pathname)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={label}
          title={label}
          className="shrink-0 gap-2 font-normal"
        >
          <SlidersHorizontal size={16} aria-hidden />
          <span className={labelClassName}>{label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-muted-foreground text-xs font-medium">
          {t('sort.label.string')}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value={sort} onValueChange={onSortChange}>
          <DropdownMenuRadioItem value="t_asc" className="cursor-pointer">
            {t('sort.date.ascending.string')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="t_desc" className="cursor-pointer">
            {t('sort.date.descending.string')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="s_desc" className="cursor-pointer">
            {t('sort.size.descending.string')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="s_asc" className="cursor-pointer">
            {t('sort.size.ascending.string')}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>

        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-muted-foreground text-xs font-medium">
          {t('display.density.label.string')}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={density}
          onValueChange={(value) =>
            dispatch(setMailDensity(value as MailListDensity))
          }
        >
          <DropdownMenuRadioItem value="comfortable" className="cursor-pointer">
            {t('display.density.comfortable.string')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="compact" className="cursor-pointer">
            {t('display.density.compact.string')}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>

        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem
          className="cursor-pointer"
          checked={filter === 'read'}
          onCheckedChange={(checked) => setFilter(checked ? 'read' : 'all')}
        >
          {t('display.read_only.string')}
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default memo(ListDisplayMenu)
