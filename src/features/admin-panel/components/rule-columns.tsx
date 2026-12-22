'use client'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Rule } from '@/features/admin-panel/types/rule'
import { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { SelectAllCheckbox, SelectRowCheckbox } from './select-checkboxes'

function RuleActionsCell({ rule }: { rule: Rule }) {
  const t = useTranslations('ADMIN_PANNEL_RULE')

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 p-0">
          <span className="sr-only">
            {t('open_menu.string')} {rule.name}
          </span>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{t('actions.string')}</DropdownMenuLabel>
        <DropdownMenuItem
          onClick={() => navigator.clipboard.writeText(String(rule.id))}
        >
          {t('copy_id.string')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem>{t('edit.string')}</DropdownMenuItem>
        <DropdownMenuItem>{t('delete.string')}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export const ruleColumns: ColumnDef<Rule>[] = [
  {
    id: 'select',
    header: ({ table }) => <SelectAllCheckbox table={table} />,
    cell: ({ row }) => (
      <SelectRowCheckbox row={row} name={String(row.original.name ?? '')} />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'id',
    header: 'ID',
    cell: ({ row }) => <div>{row.original.id}</div>,
    enableHiding: false,
  },
  {
    accessorKey: 'name',
    header: 'Rule',
    cell: ({ row }) => <div>{row.original.name}</div>,
    enableHiding: false,
  },
  {
    id: 'actions',
    enableHiding: false,
    cell: ({ row }) => <RuleActionsCell rule={row.original} />,
  },
]
