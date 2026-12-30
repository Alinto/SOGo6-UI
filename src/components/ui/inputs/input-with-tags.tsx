import { getLastInput } from '@/lib/a11y/last-input'
import { cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'
import React, { useRef } from 'react'
import { FieldErrors } from 'react-hook-form'
import Tag from '../tag'
import InputWithError from './input-with-error'

interface InputWithTagsProps extends React.InputHTMLAttributes<HTMLInputElement> {
  // `label` is what the tag shows, `tooltip`/`details` what it reveals on
  // hover/tap.
  tags: {
    id: string
    value: string
    label?: string
    tooltip?: string
    details?: React.ReactNode
  }[]
  remove: (_index: number) => void
  handleAdd: (_value: string) => void
  errors?: FieldErrors
  name: string
  containerClassName?: string
}

const InputWithTags: React.FC<InputWithTagsProps> = ({
  tags,
  remove,
  handleAdd,
  errors,
  name,
  containerClassName,
  ...props
}) => {
  const t = useTranslations('COMMONS')
  const containerRef = useRef<HTMLDivElement>(null)

  return (
    <div
      ref={containerRef}
      className={cn(
        'input-with-tag border-input flex flex-wrap items-center gap-2 rounded-md border px-2',
        containerClassName
      )}
    >
      {tags.length > 0 && (
        // `contents`: the tags stay flex items of the container.
        <div role="list" className="contents">
          {tags.map((tag, i) => (
            <Tag
              key={tag.id}
              value={tag.label ?? tag.value}
              tooltip={tag.tooltip ?? tag.label ?? tag.value}
              details={tag.details}
              icon={'trash-2'}
              aria-label={t('remove_item.string', {
                name: tag.label ?? tag.value,
              })}
              action={() => {
                remove(i)
                // The pressed button goes away with its tag: keep the focus
                // in the field instead of losing it to the page.
                if (getLastInput() === 'other') {
                  containerRef.current?.querySelector('input')?.focus()
                }
              }}
            />
          ))}
        </div>
      )}
      <div className="min-w-32 flex-1">
        <InputWithError
          onKeyDown={(e) => {
            if (e.key === 'Enter' && e.currentTarget.value.length) {
              e.preventDefault()
              e.stopPropagation()
              handleAdd(e.currentTarget.value)
              e.currentTarget.value = ''
            }
          }}
          errors={errors}
          errorName={name}
          className="border-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
          {...props}
        />
      </div>
    </div>
  )
}

export default InputWithTags
