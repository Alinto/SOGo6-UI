import { Button } from '@/components/ui/button'
import { MultiSelect } from '@/components/ui/combomultiple'
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from '@/components/ui/form'
import SelectForm from '@/components/ui/forms/select-form'
import { Input } from '@/components/ui/input'
import { Toggle } from '@/components/ui/toggle'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import RecipientAutocompleteField from '@/features/address_books/components/recipient-autocomplete-field'
import { useMailTagDisplayName } from '@/features/mails/hooks/use-mail-tag-display-name'
import { cn } from '@/lib/utils'
import { ChevronDown, Paperclip, Plus, Star, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import React, { useMemo, useState, type ReactNode } from 'react'
import { useWatch, type UseFormReturn } from 'react-hook-form'
import { useMailCategoryPicker } from '../hooks/use-mail-category-picker'
import { useGetMailboxTagsQuery } from '../store/mails-api'
import {
  type DateRangePreset,
  type SearchFormValues,
} from '../utils/mail-search-form'
import {
  mergeLabelOptions,
  tagColor,
  toSearchableMailTags,
} from '../utils/searchable-mail-tags'

const SIZE_UNIT_OPTIONS = [
  { value: 'kb', label: 'KB' },
  { value: 'mb', label: 'MB' },
  { value: 'gb', label: 'GB' },
]

/** Attachment types offered by family, each searching its file extensions. */
export const ATTACHMENT_TYPE_GROUPS = {
  pdf: ['pdf'],
  documents: ['doc', 'docx', 'txt'],
  spreadsheets: ['xls', 'xlsx', 'csv'],
  presentations: ['ppt', 'pptx'],
  images: ['jpg', 'png', 'gif'],
  archives: ['zip'],
} as const satisfies Record<string, readonly string[]>

type AttachmentTypeGroup = keyof typeof ATTACHMENT_TYPE_GROUPS
const ATTACHMENT_TYPE_GROUP_KEYS = Object.keys(
  ATTACHMENT_TYPE_GROUPS
) as AttachmentTypeGroup[]

/** Groups having at least one of their extensions in `extensions`. */
export function attachmentTypesToGroups(
  extensions: string[]
): AttachmentTypeGroup[] {
  const lower = extensions.map((extension) => extension.toLowerCase())
  return ATTACHMENT_TYPE_GROUP_KEYS.filter((group) =>
    ATTACHMENT_TYPE_GROUPS[group].some((extension) =>
      lower.includes(extension)
    )
  )
}

/**
 * Extensions searched for `groups`. Extensions in `current` that no group
 * covers (e.g. typed as `type:odt` in the bar) are kept.
 */
export function groupsToAttachmentTypes(
  groups: string[],
  current: string[]
): string[] {
  const grouped = new Set<string>(Object.values(ATTACHMENT_TYPE_GROUPS).flat())
  const others = current.filter(
    (extension) => !grouped.has(extension.toLowerCase())
  )
  const selected = ATTACHMENT_TYPE_GROUP_KEYS.filter((group) =>
    groups.includes(group)
  ).flatMap((group) => [...ATTACHMENT_TYPE_GROUPS[group]])
  return [...others, ...selected]
}

/** Date chips; `custom` stands for the before/after/between presets. */
const DATE_CHOICES = [
  'anytime',
  'last_7_days',
  'last_30_days',
  'last_6_months',
  'custom',
] as const
type DateChoice = (typeof DATE_CHOICES)[number]

const CUSTOM_DATE_PRESETS: DateRangePreset[] = ['before', 'after', 'between']

function toDateChoice(preset: DateRangePreset): DateChoice {
  return CUSTOM_DATE_PRESETS.includes(preset)
    ? 'custom'
    : (preset as DateChoice)
}

// Chip look shared by the date and attachment type choices.
const CHIP_CLASS =
  'border-input h-8 flex-none rounded-full border px-3 font-normal first:rounded-full last:rounded-full data-[state=on]:border-primary data-[state=on]:bg-primary/10 data-[variant=outline]:border-l'
// Segmented control look (read status, match operator).
const SEGMENTED_CLASS = 'bg-muted gap-0.5 rounded-md p-0.5'
const SEGMENT_ITEM_CLASS =
  'h-7 flex-none rounded px-3 font-normal first:rounded last:rounded data-[state=on]:bg-background data-[state=on]:shadow-xs data-[state=on]:hover:bg-background'

function Section({ title, action, children }: {
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex min-h-6 items-center justify-between">
        <h3 className="text-muted-foreground text-sm font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  )
}

/**
 * Labels as the options write them: the case of a label typed in the search
 * bar (`label:perso`) may differ. A label out of the options stays as is.
 */
function toOptionValues(
  labels: string[],
  options: { value: string }[]
): string[] {
  const values = labels.map(
    (label) =>
      options.find(
        (option) => option.value.toLowerCase() === label.toLowerCase()
      )?.value ?? label
  )
  return [...new Set(values)]
}

interface SearchMoreOptionsProps {
  form: UseFormReturn<SearchFormValues>
  open: boolean
  /** Mailbox whose mail tags are offered as label filters. */
  accountId?: string
}

const SearchMoreOptions: React.FC<SearchMoreOptionsProps> = ({
  form,
  open,
  accountId,
}) => {
  const t = useTranslations('MAILS_COMMONS')
  const tagDisplayName = useMailTagDisplayName()
  const { allCategories } = useMailCategoryPicker(open)
  const { data: mailboxTags } = useGetMailboxTagsQuery(
    { accountId: accountId ?? '' },
    { skip: !open || !accountId }
  )
  const loadingLabel = t('recipient_search.loading.string')
  const addressPlaceholder = t('search.address_placeholder.string')

  const makeRecipientFieldHandlers = (
    value: string[],
    onChange: (next: string[]) => void
  ) => ({
    tags: value.map((email) => ({ id: email, value: email })),
    remove: (index: number) => {
      onChange(value.filter((_, i) => i !== index))
    },
    handleAdd: (rawValue: string) => {
      // Search values don't have to be full email addresses — a partial
      // address or a name is a valid filter — so only trim/dedupe here.
      const trimmed = rawValue.trim()
      if (!trimmed) return
      if (value.some((entry) => entry.toLowerCase() === trimmed.toLowerCase()))
        return
      onChange([...value, trimmed])
    },
  })

  const [
    dateRangePreset,
    hasAttachment,
    sizeOperator,
    from,
    to,
    bcc,
    subject,
    text,
    operator,
  ] = useWatch({
    control: form.control,
    name: [
      'dateRangePreset',
      'hasAttachment',
      'sizeOperator',
      'from',
      'to',
      'bcc',
      'subject',
      'text',
      'operator',
    ],
  })

  // Bcc is rarely searched: shown on demand, or when the search has one.
  const [bccRequested, setBccRequested] = useState(false)
  const showBcc = bccRequested || bcc.length > 0
  const [moreRequested, setMoreRequested] = useState(false)
  const showMore = moreRequested || sizeOperator !== 'any'

  // The all/any choice is offered once there are two text criteria; the
  // server then applies it to the filters below too.
  const criteriaCount =
    from.length +
    to.length +
    bcc.length +
    (subject.trim() ? 1 : 0) +
    (text.trim() ? 1 : 0)

  const sizeOperatorOptions = [
    { value: 'any', label: t('search.size.any.string') },
    { value: '>', label: t('search.size.larger_than.string') },
    { value: '<', label: t('search.size.smaller_than.string') },
  ]

  const labelOptions = useMemo(
    () =>
      mergeLabelOptions(allCategories, toSearchableMailTags(mailboxTags)).map(
        (tag) => ({
          value: tag.name,
          label: tagDisplayName(tag),
          color: tagColor(tag),
        })
      ),
    [allCategories, mailboxTags, tagDisplayName]
  )

  const dateChoiceLabels: Record<DateChoice, string> = {
    anytime: t('search.date_range.anytime.string'),
    last_7_days: t('search.date_range.last_7_days.string'),
    last_30_days: t('search.date_range.last_30_days.string'),
    last_6_months: t('search.date_range.last_6_months.string'),
    custom: t('search.date_range.custom.string'),
  }

  const attachmentGroupLabels: Record<AttachmentTypeGroup, string> = {
    pdf: t('search.attachment_group.pdf.string'),
    documents: t('search.attachment_group.documents.string'),
    spreadsheets: t('search.attachment_group.spreadsheets.string'),
    presentations: t('search.attachment_group.presentations.string'),
    images: t('search.attachment_group.images.string'),
    archives: t('search.attachment_group.archives.string'),
  }

  const recipientField = (
    name: 'from' | 'to' | 'bcc',
    label: string
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <RecipientAutocompleteField
              {...makeRecipientFieldHandlers(field.value, field.onChange)}
              name={field.name}
              placeholder={addressPlaceholder}
              loadingLabel={loadingLabel}
              allowFreeText
            />
          </FormControl>
        </FormItem>
      )}
    />
  )

  return (
    <>
      <Section
        title={t('search.section.who.string')}
        action={
          !showBcc && (
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-6 px-0"
              onClick={() => setBccRequested(true)}
            >
              <Plus className="size-4" aria-hidden />
              {t('search.add_bcc.string')}
            </Button>
          )
        }
      >
        {/* Without tags, the tag field's own padding would indent its text
            past the plain inputs below: drop it so they line up. */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&_.input-with-tag:not(:has(.tag))]:px-0">
          {recipientField('from', t('from.string'))}
          {recipientField('to', t('search.to_or_cc.string'))}
          {showBcc && recipientField('bcc', t('bcc.string'))}
        </div>
      </Section>

      <Section title={t('search.section.what.string')}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="subject"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('subject.string')}</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder={t('search.subject_placeholder.string')}
                  />
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="text"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('search.full_text.string')}</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder={t('search.full_text_placeholder.string')}
                  />
                </FormControl>
              </FormItem>
            )}
          />
        </div>
        {criteriaCount >= 2 && (
          <FormField
            control={form.control}
            name="operator"
            render={({ field }) => (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span id="search-operator-label">
                  {t('search.operator.label.string')}
                </span>
                <ToggleGroup
                  type="single"
                  className={SEGMENTED_CLASS}
                  aria-labelledby="search-operator-label"
                  value={field.value}
                  onValueChange={(value) => value && field.onChange(value)}
                >
                  <ToggleGroupItem value="AND" className={SEGMENT_ITEM_CLASS}>
                    {t('search.operator.and.string')}
                  </ToggleGroupItem>
                  <ToggleGroupItem value="OR" className={SEGMENT_ITEM_CLASS}>
                    {t('search.operator.or.string')}
                  </ToggleGroupItem>
                </ToggleGroup>
                <span className="text-muted-foreground text-xs">
                  {t('search.operator.hint.string')}
                </span>
              </div>
            )}
          />
        )}
      </Section>

      <Section title={t('search.section.when.string')}>
        <ToggleGroup
          type="single"
          variant="outline"
          className="flex-wrap gap-2 data-[variant=outline]:shadow-none"
          aria-label={t('search.date_range.label.string')}
          value={toDateChoice(dateRangePreset)}
          onValueChange={(choice) => {
            if (!choice) return
            form.setValue(
              'dateRangePreset',
              choice === 'custom' ? 'between' : (choice as DateRangePreset),
              { shouldDirty: true }
            )
          }}
        >
          {DATE_CHOICES.map((choice) => (
            <ToggleGroupItem key={choice} value={choice} className={CHIP_CLASS}>
              {dateChoiceLabels[choice]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {toDateChoice(dateRangePreset) === 'custom' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(['dateFrom', 'dateTo'] as const).map((name) => (
              <FormField
                key={name}
                control={form.control}
                name={name}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {name === 'dateFrom'
                        ? t('search.date_from.string')
                        : t('search.date_to.string')}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        {...field}
                        onChange={(event) => {
                          field.onChange(event)
                          // Either bound may stay empty: "between" covers
                          // the before/after cases too.
                          form.setValue('dateRangePreset', 'between', {
                            shouldDirty: true,
                          })
                        }}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            ))}
          </div>
        )}
      </Section>

      <Section title={t('search.section.filters.string')}>
        <div className="flex flex-wrap items-center gap-2">
          <FormField
            control={form.control}
            name="isRead"
            render={({ field }) => (
              <ToggleGroup
                type="single"
                className={SEGMENTED_CLASS}
                aria-label={t('search.read_status.label.string')}
                value={field.value}
                onValueChange={(value) => value && field.onChange(value)}
              >
                <ToggleGroupItem value="any" className={SEGMENT_ITEM_CLASS}>
                  {t('search.read_status.any.string')}
                </ToggleGroupItem>
                <ToggleGroupItem value="unread" className={SEGMENT_ITEM_CLASS}>
                  {t('search.read_status.unread.string')}
                </ToggleGroupItem>
                <ToggleGroupItem value="read" className={SEGMENT_ITEM_CLASS}>
                  {t('search.read_status.read.string')}
                </ToggleGroupItem>
              </ToggleGroup>
            )}
          />
          <FormField
            control={form.control}
            name="isFlagged"
            render={({ field }) => (
              <Toggle
                variant="outline"
                className={CHIP_CLASS}
                pressed={field.value}
                onPressedChange={field.onChange}
              >
                <Star
                  className={cn('size-4', field.value && 'fill-current')}
                  aria-hidden
                />
                {t('search.important.string')}
              </Toggle>
            )}
          />
          <FormField
            control={form.control}
            name="hasAttachment"
            render={({ field }) => (
              <Toggle
                variant="outline"
                className={CHIP_CLASS}
                pressed={field.value}
                onPressedChange={(pressed) => {
                  field.onChange(pressed)
                  // Types only narrow an attachment search.
                  if (!pressed) {
                    form.setValue('attachmentType', [], { shouldDirty: true })
                  }
                }}
              >
                <Paperclip className="size-4" aria-hidden />
                {t('search.with_attachments.string')}
              </Toggle>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="labels"
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">
                  {t('search.labels.string')}
                </span>
                {/* With OR, the server also returns mails without any of the
                    labels that match another criterion. */}
                <span className="text-muted-foreground text-xs">
                  {operator === 'OR'
                    ? t('search.labels.hint_any.string')
                    : t('search.labels.hint_all.string')}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <div className="min-w-0 flex-1">
                  <MultiSelect
                    ariaLabel={t('search.labels.string')}
                    className="h-auto min-h-8 rounded-2xl px-3 py-1 font-normal"
                    options={labelOptions}
                    selected={toOptionValues(field.value, labelOptions)}
                    onChange={field.onChange}
                    placeholder={t('search.labels.placeholder.string')}
                    emptyText={t('search.labels.empty.string')}
                  />
                </div>
                {field.value.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 shrink-0 rounded-full"
                    aria-label={t('search.labels.clear.string')}
                    title={t('search.labels.clear.string')}
                    onClick={() => field.onChange([])}
                  >
                    <X className="size-4" aria-hidden />
                  </Button>
                )}
              </div>
            </div>
          )}
        />
        {hasAttachment && (
          <FormField
            control={form.control}
            name="attachmentType"
            render={({ field }) => (
              <div className="flex flex-wrap items-center gap-2">
                <span
                  id="search-attachment-type-label"
                  className="text-muted-foreground text-sm"
                >
                  {t('search.attachment_type.string')}
                </span>
                <ToggleGroup
                  type="multiple"
                  variant="outline"
                  className="flex-wrap gap-1.5 data-[variant=outline]:shadow-none"
                  aria-labelledby="search-attachment-type-label"
                  value={attachmentTypesToGroups(field.value)}
                  onValueChange={(groups) =>
                    field.onChange(groupsToAttachmentTypes(groups, field.value))
                  }
                >
                  {ATTACHMENT_TYPE_GROUP_KEYS.map((group) => (
                    <ToggleGroupItem
                      key={group}
                      value={group}
                      size="sm"
                      className={cn(CHIP_CLASS, 'h-7 text-xs')}
                    >
                      {attachmentGroupLabels[group]}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>
            )}
          />
        )}
      </Section>

      <section className="flex flex-col gap-3">
        <Button
          type="button"
          variant="link"
          size="sm"
          className="h-6 self-start px-0"
          aria-expanded={showMore}
          onClick={() => setMoreRequested(!showMore)}
        >
          <ChevronDown
            className={cn(
              'size-4 transition-transform',
              showMore && 'rotate-180'
            )}
            aria-hidden
          />
          {t('search.more_criteria.string')}
        </Button>
        {showMore && (
          <FormItem>
            <FormLabel>{t('search.size.label.string')}</FormLabel>
            <div className="flex gap-2">
              <FormField
                control={form.control}
                name="sizeOperator"
                render={({ field }) => (
                  <div className="w-44 shrink-0">
                    <SelectForm
                      options={sizeOperatorOptions}
                      value={field.value}
                      onValueChange={field.onChange}
                    />
                  </div>
                )}
              />
              <FormField
                control={form.control}
                name="sizeValue"
                render={({ field }) => (
                  <FormControl>
                    <Input
                      {...field}
                      type="number"
                      min="0"
                      disabled={sizeOperator === 'any'}
                      className="w-28"
                    />
                  </FormControl>
                )}
              />
              <FormField
                control={form.control}
                name="sizeUnit"
                render={({ field }) => (
                  <div className="w-24 shrink-0">
                    <SelectForm
                      options={SIZE_UNIT_OPTIONS}
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={sizeOperator === 'any'}
                    />
                  </div>
                )}
              />
            </div>
          </FormItem>
        )}
      </section>
    </>
  )
}

export default SearchMoreOptions
