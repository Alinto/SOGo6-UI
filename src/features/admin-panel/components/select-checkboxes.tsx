'use client'

import { Checkbox } from '@/components/ui/checkbox'
import type { Row, Table } from '@tanstack/react-table'
import { useTranslations } from 'next-intl'

/** Checkbox of a table header: selects the rows of the page. */
export function SelectAllCheckbox<T>({ table }: { table: Table<T> }) {
  const t = useTranslations('ADMIN_PANEL_FORM')
  return (
    <Checkbox
      checked={
        table.getIsAllPageRowsSelected() ||
        (table.getIsSomePageRowsSelected() && 'indeterminate')
      }
      onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
      aria-label={t('select_all.string')}
    />
  )
}

/** Checkbox of a table row, named after what the row shows. */
export function SelectRowCheckbox<T>({
  row,
  name,
}: {
  row: Row<T>
  name: string
}) {
  const t = useTranslations('ADMIN_PANEL_FORM')
  return (
    <Checkbox
      checked={row.getIsSelected()}
      onCheckedChange={(value) => row.toggleSelected(!!value)}
      aria-label={t('select_row.string', { name })}
    />
  )
}
