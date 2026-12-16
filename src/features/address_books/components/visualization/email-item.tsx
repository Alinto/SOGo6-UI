import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { createDraft } from '@/features/mails/store'
import { useAppDispatch } from '@/lib/redux/hooks'
import { Copy, Mail, Send } from 'lucide-react'
import { useTranslations } from 'next-intl'
import React from 'react'
import {
  fieldRowActionsClassName,
  fieldRowClassName,
  fieldRowIconClassName,
} from './contact-field-row'
import { useCopyToClipboard } from './hooks/use-copy-to-clipboard'

interface EmailItemProps {
  email: string
  displayName?: string
}

export function EmailItem({ email, displayName }: EmailItemProps) {
  const dispatch = useAppDispatch()
  const { copyToClipboard } = useCopyToClipboard()
  const t = useTranslations('CONTACT_FORM')

  const handleCopy = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    copyToClipboard(email, email)
  }

  const handleCompose = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dispatch(
      createDraft({
        id: `compose-${Date.now()}`,
        initialData: {
          to: [{ email, name: displayName }],
        },
      })
    )
  }

  return (
    <div className={fieldRowClassName}>
      <Mail className={fieldRowIconClassName} aria-hidden />
      <a
        href={`mailto:${email}`}
        className="text-foreground hover:text-primary focus-visible:ring-ring min-w-0 flex-1 truncate text-sm focus-visible:rounded focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden"
      >
        {email}
      </a>
      <div className={fieldRowActionsClassName}>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={handleCompose}
                aria-label={t('compose_to.string', { value: email })}
                data-testid={`compose-email-${email}`}
              >
                <Send className="h-4 w-4" aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{t('compose_email.string')}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={handleCopy}
                aria-label={t('copy_value.string', { value: email })}
              >
                <Copy className="h-4 w-4" aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{t('copy_email.string')}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  )
}
