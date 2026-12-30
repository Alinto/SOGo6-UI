import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { FormControl, FormField, FormItem } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { GripVertical, Pencil, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import React, { memo } from 'react'
import { type Control, type FieldArrayWithId, useWatch } from 'react-hook-form'
import type { FiltersFormValues } from './filters-schema'

interface FilterLineFormProps {
  field: FieldArrayWithId<FiltersFormValues, 'filters', 'fieldKey'>
  index: number
  control: Control<FiltersFormValues>
  onEdit: () => void
  onDelete: () => void
  /** Drag handle props, given by the sortable list item. */
  attributes?: Record<string, unknown>
  listeners?: Record<string, unknown>
}

/** One filter of the list: drag handle, name, on/off switch, edit and delete. */
const FilterLineForm: React.FC<FilterLineFormProps> = ({
  index,
  control,
  onEdit,
  onDelete,
  attributes,
  listeners,
}) => {
  const t = useTranslations('US_MAIL_FILTERS')
  const enabled = useWatch({ control, name: `filters.${index}.enabled` })
  const filterName = useWatch({ control, name: `filters.${index}.name` })
  const advancedStructure = useWatch({
    control,
    name: `filters.${index}.advancedStructure`,
  })
  const readOnly = useWatch({ control, name: `filters.${index}.readOnly` })
  const name = filterName || t('list.untitled.string')

  return (
    <div className="flex items-center gap-2 py-2 pr-2 pl-1 sm:gap-3 sm:pr-3 sm:pl-2">
      <button
        type="button"
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring shrink-0 cursor-grab touch-none rounded-md p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none active:cursor-grabbing"
        {...attributes}
        aria-label={t('list.drag_handle_named.string', { name })}
        // dnd-kit's own is in English.
        aria-roledescription={undefined}
        {...listeners}
      >
        <GripVertical className="size-4" aria-hidden="true" />
      </button>

      <FormField
        control={control}
        name={`filters.${index}.name`}
        render={({ field: nameField }) => (
          <FormItem className="min-w-0 flex-1 space-y-0">
            <FormControl>
              <Input
                {...nameField}
                readOnly={Boolean(readOnly)}
                aria-label={t('labels.filter_name.string')}
                className={cn(
                  'h-8 truncate border-0 bg-transparent px-1 text-sm font-medium shadow-none focus-visible:ring-1 dark:bg-transparent',
                  !enabled && 'text-muted-foreground'
                )}
              />
            </FormControl>
          </FormItem>
        )}
      />

      {advancedStructure || readOnly ? (
        <Badge
          variant="outline"
          className="text-muted-foreground hidden shrink-0 font-normal sm:inline-flex"
        >
          {advancedStructure
            ? t('list.advanced_structure.string')
            : t('list.read_only.string')}
        </Badge>
      ) : null}

      <FormField
        control={control}
        name={`filters.${index}.enabled`}
        render={({ field: toggleField }) => (
          <FormItem className="flex shrink-0 items-center space-y-0">
            <FormControl>
              <Switch
                ref={toggleField.ref}
                checked={Boolean(toggleField.value)}
                onCheckedChange={toggleField.onChange}
                onBlur={toggleField.onBlur}
                aria-label={t('list.toggle_filter.string', { name })}
              />
            </FormControl>
          </FormItem>
        )}
      />

      <div className="flex shrink-0 items-center">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="text-muted-foreground hover:text-foreground size-8"
          onClick={onEdit}
          aria-label={t('form.edit.string', { name })}
        >
          <Pencil className="size-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="text-muted-foreground hover:text-destructive size-8"
          onClick={onDelete}
          aria-label={t('list.delete_filter.string', { name })}
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}

export default memo(FilterLineForm)
