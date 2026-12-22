'use client'

import SortableContainer from '@/components/dnd/sortable-container'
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
import { Button } from '@/components/ui/button'
import { Form } from '@/components/ui/form'
import SettingsFormActionBar from '@/features/user-settings/components/settings-form-action-bar'
import { SettingsSection } from '@/features/user-settings/components/settings-page-layout'
import { createEmptyFilter } from '@/features/user-settings/mail/filters/mail-filters-utils'
import { useAnnounceRemoved } from '@/hooks/use-announce-removed'
import { useListFocus } from '@/hooks/use-list-focus'
import { cn } from '@/lib/utils'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import React, { memo, useEffect, useMemo, useRef, useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import type { MailFilter } from '../mail-filters-types'
import type { useUpdateMailFiltersSettingsMutation } from '../store/mail-filters-settings-api'
import FilterEditDialog from './filter-form'
import FilterLineForm from './filter-line-form'
import { createFiltersSchema, type FiltersFormValues } from './filters-schema'

interface Props {
  data: MailFilter[] | undefined
  accountId: string
  update: ReturnType<typeof useUpdateMailFiltersSettingsMutation>[0]
}

interface SortableFilterItemProps {
  id: string
  children: React.ReactElement<{
    attributes?: Record<string, unknown>
    listeners?: Record<string, unknown>
  }>
}

/** A list item that can be dragged; its child gets the drag handle props. */
function SortableFilterItem({ id, children }: SortableFilterItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })

  return (
    <li
      ref={setNodeRef}
      data-focus-item={id}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        isDragging && 'bg-card relative z-10 rounded-xl border shadow-lg'
      )}
    >
      {React.cloneElement(children, {
        attributes: attributes as unknown as Record<string, unknown>,
        listeners,
      })}
    </li>
  )
}

function MailFiltersSettingsForm({ data, accountId, update }: Props) {
  const t = useTranslations('US_MAIL_FILTERS')
  const settingsT = useTranslations('US_USER_SETTINGS')
  const schema = useMemo(() => createFiltersSchema(t), [t])
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  const form = useForm<FiltersFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { filters: data ?? [] },
  })

  const { control, reset } = form

  useEffect(() => {
    if (data) {
      reset({ filters: data })
    }
  }, [data, reset])

  const {
    fields,
    remove,
    move,
    insert,
    update: updateField,
  } = useFieldArray({
    control,
    name: 'filters',
    keyName: 'fieldKey',
  })

  const { isDirty, isSubmitting } = form.formState

  async function onSubmit(values: FiltersFormValues) {
    try {
      const saved = await update({
        accountId,
        filters: values.filters,
      }).unwrap()
      reset({ filters: saved })
    } catch {
      // The error notification is shown by the API layer; keep the changes.
    }
  }

  function handleSaveFilter(filter: MailFilter, index?: number) {
    if (index !== undefined) {
      updateField(index, filter)
    } else {
      insert(fields.length, filter)
    }
    setEditingIndex(null)
    setIsCreating(false)
  }

  const announceRemoved = useAnnounceRemoved()
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const listRef = useListFocus<HTMLUListElement>({ fallbackRef: addButtonRef })

  function handleDeleteConfirmed() {
    if (deleteIndex !== null) {
      announceRemoved(form.getValues(`filters.${deleteIndex}.name`))
      remove(deleteIndex)
      setDeleteIndex(null)
    }
  }

  const editingFilter =
    editingIndex !== null
      ? form.getValues(`filters.${editingIndex}`)
      : undefined

  return (
    <>
      <Form {...form}>
        <form className="space-y-8" onSubmit={form.handleSubmit(onSubmit)}>
          <SettingsSection
            title={t('list.section_title.string')}
            description={
              fields.length > 0
                ? t('list.section_description.string')
                : undefined
            }
            actions={
              <Button
                ref={addButtonRef}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCreating(true)}
              >
                <Plus className="size-4" aria-hidden="true" />
                {t('list.add_filter.string')}
              </Button>
            }
          >
            {fields.length === 0 ? (
              <div className="space-y-1 px-4 py-8 text-center sm:px-5">
                <p className="text-sm font-medium">
                  {t('empty_state.title.string')}
                </p>
                <p className="text-muted-foreground text-sm">
                  {t('empty_state.description.string')}
                </p>
              </div>
            ) : (
              <SortableContainer
                items={fields.map((field) => field.fieldKey)}
                setItem={move}
                getName={(id) => {
                  const index = fields.findIndex((f) => f.fieldKey === id)
                  return (
                    form.getValues(`filters.${index}.name`) ||
                    t('list.untitled.string')
                  )
                }}
              >
                <ul ref={listRef} className="divide-y">
                  {fields.map((field, index) => (
                    <SortableFilterItem
                      key={field.fieldKey}
                      id={field.fieldKey}
                    >
                      <FilterLineForm
                        field={field}
                        control={control}
                        index={index}
                        onEdit={() => setEditingIndex(index)}
                        onDelete={() => setDeleteIndex(index)}
                      />
                    </SortableFilterItem>
                  ))}
                </ul>
              </SortableContainer>
            )}
          </SettingsSection>

          <SettingsFormActionBar
            visible={isDirty || isSubmitting}
            hint={settingsT('unsaved_changes.string')}
            onReset={() => reset({ filters: data ?? [] })}
            disableReset={!isDirty || isSubmitting}
            disableSubmit={!isDirty || isSubmitting}
            isLoading={isSubmitting}
            resetLabel={settingsT('actions.discard.string')}
            submitLabel={settingsT('actions.save.string')}
          />
        </form>
      </Form>

      <FilterEditDialog
        open={isCreating || editingIndex !== null}
        filter={isCreating ? createEmptyFilter() : editingFilter}
        accountId={accountId}
        onOpenChange={(open) => {
          if (!open) {
            setIsCreating(false)
            setEditingIndex(null)
          }
        }}
        onSave={(filter) =>
          handleSaveFilter(
            filter,
            isCreating ? undefined : (editingIndex ?? undefined)
          )
        }
      />

      <AlertDialog
        open={deleteIndex !== null}
        onOpenChange={(open) => !open && setDeleteIndex(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('list.delete_confirm.title.string')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('list.delete_confirm.description.string')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {t('list.delete_confirm.cancel.string')}
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirmed}>
              {t('list.delete_confirm.confirm.string')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export default memo(MailFiltersSettingsForm)
