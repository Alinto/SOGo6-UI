'use client'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import SelectForm from '@/components/ui/forms/select-form'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { generateFilterId } from '@/features/user-settings/mail/filters/mail-filters-utils'
import { useAnnounceRemoved } from '@/hooks/use-announce-removed'
import { useListFocus } from '@/hooks/use-list-focus'
import { zodResolver } from '@hookform/resolvers/zod'
import { Info, Plus, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import React, { useEffect, useId, useMemo } from 'react'
import { useFieldArray, useForm, useWatch, type Control } from 'react-hook-form'
import type { MailFilter } from '../mail-filters-types'
import type { SingleFilterFormValues } from './filters-schema'
import { createSingleFilterSchema, defaultFilterValues } from './filters-schema'
import FolderSelectField from './folder-select-field'
import {
  actions,
  getActionOption,
  getConditionsForField,
  operators,
  ruleFields,
} from './utils'

interface FolderActionFieldsProps {
  index: number
  accountId: string
  isReadOnly: boolean
  folderLabel: string
  createIfMissingLabel: string
  control: Control<SingleFilterFormValues>
}

function FolderActionFields({
  index,
  accountId,
  isReadOnly,
  folderLabel,
  createIfMissingLabel,
  control,
}: FolderActionFieldsProps) {
  return (
    <div className="flex-1 space-y-3">
      <FormField
        control={control}
        name={`actions.${index}.value`}
        render={({ field }) => (
          <FormItem className="space-y-1">
            <FormLabel className="sr-only">{folderLabel}</FormLabel>
            <FormControl>
              <FolderSelectField
                value={field.value}
                onChange={field.onChange}
                disabled={isReadOnly}
                accountId={accountId}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name={`actions.${index}.createIfNotExist`}
        render={({ field }) => (
          <FormItem className="flex items-center gap-2 space-y-0">
            <FormControl>
              <Switch
                ref={field.ref}
                checked={field.value ?? true}
                onCheckedChange={field.onChange}
                onBlur={field.onBlur}
                disabled={isReadOnly}
              />
            </FormControl>
            <FormLabel className="text-sm font-normal">
              {createIfMissingLabel}
            </FormLabel>
          </FormItem>
        )}
      />
    </div>
  )
}

interface EditorSectionProps {
  title: string
  /** Button on the right of the title, such as "Add condition". */
  action?: React.ReactNode
  children: React.ReactNode
}

/** A titled group of the filter editor: conditions or actions. */
function EditorSection({ title, action, children }: EditorSectionProps) {
  const titleId = useId()

  return (
    <section aria-labelledby={titleId} className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 id={titleId} className="text-sm font-semibold">
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  )
}

interface FilterEditDialogProps {
  open: boolean
  filter?: MailFilter
  accountId: string
  onOpenChange: (open: boolean) => void
  onSave: (filter: MailFilter) => void
}

const FilterEditDialog: React.FC<FilterEditDialogProps> = ({
  open,
  filter,
  accountId,
  onOpenChange,
  onSave,
}) => {
  const t = useTranslations('US_MAIL_FILTERS')

  const schema = useMemo(() => createSingleFilterSchema(t), [t])

  const form = useForm<SingleFilterFormValues>({
    resolver: zodResolver(schema),
    defaultValues: filter ?? defaultFilterValues,
    mode: 'onChange',
  })

  const { reset } = form

  useEffect(() => {
    if (open) {
      reset(filter ?? defaultFilterValues)
    }
  }, [open, filter, reset])

  const translatedOperators = useMemo(
    () =>
      operators.map((operator) => ({
        value: operator.value,
        label: t(operator.translateKey),
      })),
    [t]
  )

  const translatedRuleFields = useMemo(
    () =>
      ruleFields.map((field) => ({
        value: field.value,
        label: t(field.translateKey),
      })),
    [t]
  )

  const translatedActions = useMemo(
    () =>
      actions.map((action) => ({
        value: action.value,
        label: t(action.translateKey),
        disabled: action.disabled,
      })),
    [t]
  )

  const {
    fields: rulesFields,
    remove: removeRule,
    insert: insertRule,
  } = useFieldArray({
    control: form.control,
    name: 'rules',
    keyName: 'fieldKey',
  })

  const {
    fields: actionsFields,
    remove: removeAction,
    insert: insertAction,
  } = useFieldArray({
    control: form.control,
    name: 'actions',
    keyName: 'fieldKey',
  })

  const operator = useWatch({ control: form.control, name: 'operator' })
  const filterName = useWatch({ control: form.control, name: 'name' })
  const watchedRules = useWatch({ control: form.control, name: 'rules' })
  const watchedActions = useWatch({ control: form.control, name: 'actions' })
  const isReadOnly = Boolean(filter?.readOnly || filter?.advancedStructure)
  const { errors } = form.formState
  const announceRemoved = useAnnounceRemoved()
  const rulesRef = useListFocus<HTMLUListElement>()
  const actionsRef = useListFocus<HTMLUListElement>()

  // "At least one action": the remove button keeps one, but data may have none
  const actionsError = errors.actions?.message ?? errors.actions?.root?.message

  function onSubmit(values: SingleFilterFormValues) {
    onSave(values as MailFilter)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <DialogHeader>
              <DialogTitle>
                {filter?.name
                  ? t('form.edit.string', { name: filterName || filter.name })
                  : t('form.create.string')}
              </DialogTitle>
              <DialogDescription>
                {t('editor.description.string')}
              </DialogDescription>
            </DialogHeader>

            {isReadOnly ? (
              <p className="bg-muted text-muted-foreground rounded-lg px-3 py-2 text-sm">
                {t('advanced_structure_readonly.string')}
              </p>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('labels.filter_name.string')}</FormLabel>
                    <FormControl>
                      <Input {...field} disabled={isReadOnly} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="operator"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('operators.title.string')}</FormLabel>
                    <SelectForm
                      onValueChange={field.onChange}
                      value={field.value}
                      options={translatedOperators}
                      disabled={isReadOnly}
                    />
                  </FormItem>
                )}
              />
            </div>

            {operator !== 'ALL' ? (
              <EditorSection
                title={t('conditions.title.string')}
                action={
                  !isReadOnly ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        insertRule(rulesFields.length, {
                          id: generateFilterId(),
                          field: 'from',
                          condition: 'CONTAINS',
                          value: '',
                        })
                      }
                    >
                      <Plus className="size-4" aria-hidden="true" />
                      {t('editor.add_condition.string')}
                    </Button>
                  ) : null
                }
              >
                <ul ref={rulesRef} className="divide-y rounded-lg border">
                  {rulesFields.map((rule, index) => {
                    const watchedField = watchedRules?.[index]?.field ?? ''
                    const watchedCondition =
                      watchedRules?.[index]?.condition ?? ''
                    const isSizeCondition =
                      watchedCondition === 'SIZE_OVER' ||
                      watchedCondition === 'SIZE_UNDER'
                    const conditionOptions = getConditionsForField(
                      watchedField
                    ).map((condition) => ({
                      value: condition.value,
                      label: t(condition.translateKey),
                    }))

                    return (
                      <li key={rule.fieldKey} data-focus-item={rule.fieldKey}>
                        <div
                          role="group"
                          aria-label={t('editor.condition_number.string', {
                            number: index + 1,
                          })}
                          className="space-y-3 p-3"
                        >
                          <div className="grid gap-3 md:grid-cols-3">
                            <FormField
                              control={form.control}
                              name={`rules.${index}.field`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="sr-only">
                                    {t('editor.rule_field.string')}
                                  </FormLabel>
                                  <SelectForm
                                    onValueChange={(value) => {
                                      field.onChange(value)
                                      if (value === 'size') {
                                        const current = form.getValues(
                                          `rules.${index}.condition`
                                        )
                                        if (
                                          current !== 'SIZE_OVER' &&
                                          current !== 'SIZE_UNDER'
                                        ) {
                                          form.setValue(
                                            `rules.${index}.condition`,
                                            'SIZE_OVER'
                                          )
                                        }
                                      }
                                    }}
                                    value={field.value}
                                    options={translatedRuleFields}
                                    disabled={isReadOnly}
                                  />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`rules.${index}.condition`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="sr-only">
                                    {t('editor.rule_condition.string')}
                                  </FormLabel>
                                  <SelectForm
                                    onValueChange={field.onChange}
                                    value={field.value}
                                    options={conditionOptions}
                                    disabled={isReadOnly}
                                  />
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <div className="flex items-start gap-2">
                              {watchedCondition !== 'EXISTS' &&
                              watchedCondition !== 'NOT_EXISTS' ? (
                                <FormField
                                  control={form.control}
                                  name={`rules.${index}.value`}
                                  render={({ field }) => (
                                    <FormItem className="flex-1">
                                      <FormLabel className="sr-only">
                                        {t('editor.rule_value.string')}
                                      </FormLabel>
                                      <FormControl>
                                        <Input
                                          {...field}
                                          disabled={isReadOnly}
                                          placeholder={
                                            isSizeCondition
                                              ? t(
                                                  'placeholders.size_value.string'
                                                )
                                              : undefined
                                          }
                                        />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                              ) : (
                                <div className="flex-1" />
                              )}
                              {!isReadOnly && rulesFields.length > 1 ? (
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  className="text-muted-foreground hover:text-destructive shrink-0"
                                  onClick={() => {
                                    announceRemoved()
                                    removeRule(index)
                                  }}
                                  aria-label={t(
                                    'editor.remove_condition_number.string',
                                    { number: index + 1 }
                                  )}
                                >
                                  <Trash2
                                    className="size-4"
                                    aria-hidden="true"
                                  />
                                </Button>
                              ) : null}
                            </div>
                          </div>
                          {watchedField === 'header' ? (
                            <FormField
                              control={form.control}
                              name={`rules.${index}.field_value`}
                              render={({ field }) => (
                                <FormItem className="md:max-w-xs">
                                  <FormLabel>
                                    {t('labels.custom_header.string')}
                                  </FormLabel>
                                  <FormControl>
                                    <Input
                                      {...field}
                                      disabled={isReadOnly}
                                      placeholder={t(
                                        'placeholders.header_name.string'
                                      )}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          ) : null}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </EditorSection>
            ) : null}

            <EditorSection
              title={t('actions.title.string')}
              action={
                !isReadOnly ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      insertAction(actionsFields.length, {
                        id: generateFilterId(),
                        action: 'keep',
                        value: '',
                      })
                    }
                  >
                    <Plus className="size-4" aria-hidden="true" />
                    {t('editor.add_action.string')}
                  </Button>
                ) : null
              }
            >
              <ul ref={actionsRef} className="divide-y rounded-lg border">
                {actionsFields.map((actionField, index) => {
                  const watchedAction = watchedActions?.[index]?.action ?? ''
                  const actionOption = getActionOption(watchedAction)

                  return (
                    <li
                      key={actionField.fieldKey}
                      data-focus-item={actionField.fieldKey}
                    >
                      <div
                        role="group"
                        aria-label={t('editor.action_number.string', {
                          number: index + 1,
                        })}
                        className="grid gap-3 p-3 md:grid-cols-2"
                      >
                        <FormField
                          control={form.control}
                          name={`actions.${index}.action`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="sr-only">
                                {t('editor.action.string')}
                              </FormLabel>
                              <div className="flex items-center gap-2">
                                <SelectForm
                                  onValueChange={field.onChange}
                                  value={field.value}
                                  options={translatedActions}
                                  disabled={isReadOnly}
                                />
                                {actionOption?.disabled &&
                                actionOption.disabledReasonKey ? (
                                  <TooltipProvider>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <button
                                          type="button"
                                          className="text-muted-foreground shrink-0 rounded-md p-1"
                                          aria-label={t(
                                            actionOption.disabledReasonKey
                                          )}
                                        >
                                          <Info
                                            className="size-4"
                                            aria-hidden="true"
                                          />
                                        </button>
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        <p>
                                          {t(actionOption.disabledReasonKey)}
                                        </p>
                                      </TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                ) : null}
                              </div>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="flex items-start gap-2">
                          {watchedAction === 'move' ||
                          watchedAction === 'copy' ? (
                            <FolderActionFields
                              index={index}
                              accountId={accountId}
                              isReadOnly={isReadOnly}
                              control={form.control}
                              folderLabel={t('folder_select.aria_label.string')}
                              createIfMissingLabel={t(
                                'folder_select.create_if_missing.string'
                              )}
                            />
                          ) : null}
                          {watchedAction === 'forward' ? (
                            <FormField
                              control={form.control}
                              name={`actions.${index}.value`}
                              render={({ field }) => (
                                <FormItem className="flex-1">
                                  <FormLabel className="sr-only">
                                    {t('editor.forward_address.string')}
                                  </FormLabel>
                                  <FormControl>
                                    <Input
                                      {...field}
                                      type="email"
                                      inputMode="email"
                                      autoComplete="email"
                                      disabled={isReadOnly}
                                      placeholder={t(
                                        'placeholders.forward_email.string'
                                      )}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          ) : null}
                          {watchedAction === 'flag' ? (
                            <FormField
                              control={form.control}
                              name={`actions.${index}.value`}
                              render={({ field }) => (
                                <FormItem className="flex-1">
                                  <FormLabel className="sr-only">
                                    {t('editor.flag.string')}
                                  </FormLabel>
                                  <FormControl>
                                    <Input
                                      {...field}
                                      disabled={isReadOnly}
                                      placeholder={t(
                                        'placeholders.imap_flag.string'
                                      )}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          ) : null}
                          {watchedAction === 'reject' ? (
                            <FormField
                              control={form.control}
                              name={`actions.${index}.value`}
                              render={({ field }) => (
                                <FormItem className="flex-1">
                                  <FormLabel className="sr-only">
                                    {t('editor.reject_message.string')}
                                  </FormLabel>
                                  <FormControl>
                                    <Input
                                      {...field}
                                      disabled={isReadOnly}
                                      placeholder={t(
                                        'placeholders.reject_message.string'
                                      )}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          ) : null}
                          {!isReadOnly && actionsFields.length > 1 ? (
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="text-muted-foreground hover:text-destructive ml-auto shrink-0"
                              onClick={() => {
                                announceRemoved()
                                removeAction(index)
                              }}
                              aria-label={t(
                                'editor.remove_action_number.string',
                                { number: index + 1 }
                              )}
                            >
                              <Trash2 className="size-4" aria-hidden="true" />
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
              {actionsError ? (
                <p role="alert" className="text-destructive text-sm">
                  {actionsError}
                </p>
              ) : null}
            </EditorSection>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                {t('editor.cancel.string')}
              </Button>
              <Button type="submit">{t('editor.apply.string')}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

export default FilterEditDialog
