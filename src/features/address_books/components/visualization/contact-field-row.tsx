import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { Copy, type LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import React from 'react'
import { useCopyToClipboard } from './hooks/use-copy-to-clipboard'

/** Shared by every value row of the contact view (emails included). */
export const fieldRowClassName =
  'group hover:bg-accent/50 flex min-h-10 items-center gap-3 rounded-md px-2 py-1.5 transition-colors'

export const fieldRowIconClassName = 'text-muted-foreground h-4 w-4 shrink-0'

/** Actions hidden until hover only where there is hover: always shown on touch screens. */
export const fieldRowActionsClassName =
  'flex shrink-0 items-center gap-0.5 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-within:opacity-100'

const linkClassName =
  'hover:text-primary focus-visible:ring-ring focus-visible:rounded focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden'

interface ContactFieldRowProps {
  label?: string
  value: string | string[] | null | undefined
  type?: 'email' | 'phone' | 'url' | 'text'
  icon?: LucideIcon
  /** Shown instead of the raw value (formatted dates…); the raw value is still what is copied. */
  displayValue?: string
  showCopy?: boolean
  className?: string
}

export function ContactFieldRow({
  label,
  value,
  type = 'text',
  icon: Icon,
  displayValue,
  showCopy = true,
  className,
}: ContactFieldRowProps) {
  const { copyToClipboard } = useCopyToClipboard()
  const t = useTranslations('CONTACT_FORM')

  if (!value || (Array.isArray(value) && value.length === 0)) {
    return null
  }

  const values = Array.isArray(value) ? value : [value]
  const shownValues = displayValue ? [displayValue] : values
  const copyValue = displayValue ?? values.join(', ')
  const shouldShowLabel = label && label !== copyValue
  const copyLabel = label || copyValue
  const tooltipText = t('copy_value.string', { value: label || copyValue })

  const handleCopy = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    copyToClipboard(copyValue, copyLabel)
  }

  const getHref = (val: string) => {
    switch (type) {
      case 'email':
        return `mailto:${val}`
      case 'phone':
        return `tel:${val.replace(/[^\d+#*,;]/g, '')}`
      case 'url':
        return val.startsWith('http') ? val : `https://${val}`
      default:
        return undefined
    }
  }

  const renderValue = (val: string) => {
    const href = getHref(val)
    return href ? (
      <a
        href={href}
        className={linkClassName}
        {...(type === 'url' ? { target: '_blank', rel: 'noreferrer' } : {})}
      >
        {val}
      </a>
    ) : (
      <span className="whitespace-pre-line">{val}</span>
    )
  }

  return (
    <div className={cn(fieldRowClassName, className)}>
      {Icon && <Icon className={fieldRowIconClassName} aria-hidden />}
      <div className="flex min-w-0 flex-1 flex-col">
        {shouldShowLabel && (
          <span className="text-muted-foreground text-xs font-medium">
            {label}
          </span>
        )}
        <div className="text-foreground min-w-0 text-sm break-words">
          {shownValues.length === 1 ? (
            renderValue(shownValues[0])
          ) : (
            <ul className="flex flex-col gap-1">
              {shownValues.map((val, index) => (
                <li key={index}>{renderValue(val)}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {showCopy && (
        <div className={fieldRowActionsClassName}>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0"
                  onClick={handleCopy}
                  aria-label={tooltipText}
                >
                  <Copy className="h-4 w-4" aria-hidden />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('copy.string')}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      )}
    </div>
  )
}
