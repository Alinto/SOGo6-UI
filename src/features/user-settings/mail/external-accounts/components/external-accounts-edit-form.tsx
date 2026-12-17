'use client'

import { Button } from '@/components/ui/button'
import { Form } from '@/components/ui/form'
import Spinner from '@/components/ui/spinner'
import { MailboxSettings } from '@/features/user-settings/mail/external-accounts/store/mailboxes-form-types'
import {
  mapMailboxSettingsToApi,
  mapMailboxSettingsToApiCreate,
} from '@/features/user-settings/mail/external-accounts/store/mailboxes-utils'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useEffect, useRef } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { MODE_CREATE, MODE_EDIT } from '../external-accounts-utils'
import {
  AUTHMECH_LOGIN,
  AUTHMECH_PLAIN,
  Mailbox,
  MailboxPOST,
  SOCKET_ENC_EXPLICIT_TLS,
} from '../store/mailboxes-api-types'
import { schema, schemaType } from './external-accounts-schema'
import ImapSecurityTab from './external-accounts-security-tab'
import ExternalAccountSettingsTab from './external-accounts-settings-tab'

const EMPTY_ACCOUNT: schemaType = {
  name: '',
  mail_server: {
    server: '',
    port: 993,
    encryption: SOCKET_ENC_EXPLICIT_TLS,
    auth_mech: AUTHMECH_PLAIN,
    username: '',
    password: '',
  },
  mail_outgoing: {
    server: '',
    port: 587,
    encryption: SOCKET_ENC_EXPLICIT_TLS,
    auth_mech: AUTHMECH_LOGIN,
    username: '',
    password: '',
  },
  identities: [
    { name: '', mail: '', replyTo: '', isDefault: true, signatures: [] },
  ],
  receipts: {
    enabled: false,
    not_to_cc: 'never',
    outside_domain: 'never',
    other: 'never',
  },
}

interface ExternalAccountFormProps {
  data?: MailboxSettings
  /** Leaves the form without saving. */
  onBack: () => void
  /** Creates or updates the account; rejects when the server refuses it. */
  manageData: (data: Mailbox | MailboxPOST) => Promise<unknown>
  mode: typeof MODE_EDIT | typeof MODE_CREATE
  /** Called once the account is saved. */
  onSuccess?: () => void
  /** Inside a dialog, which shows its own title: no header row. */
  embedded?: boolean
}

/**
 * Create / edit form of an external account. On the settings page it replaces
 * the account list as a sub-view (back button, title, its own Cancel / Save);
 * it is not a dirty-tracked preference, so it does not use the page save bar.
 */
function ExternalAccountForm({
  data,
  manageData,
  onBack,
  mode,
  onSuccess,
  embedded = false,
}: ExternalAccountFormProps) {
  const t = useTranslations('US_MAIL_EXTERNAL_ACCOUNTS')
  const t_commons = useTranslations('FORM_COMMONS')
  const settingsT = useTranslations('US_USER_SETTINGS')
  const titleRef = useRef<HTMLHeadingElement>(null)

  const mailboxSchema = schema(t, t_commons)

  const form = useForm<schemaType>({
    // The schema output (defaults applied) is the form type
    resolver: zodResolver(mailboxSchema) as unknown as Resolver<schemaType>,
    mode: 'onBlur',
    defaultValues: data ?? EMPTY_ACCOUNT,
  })
  const { reset } = form

  useEffect(() => {
    if (data) {
      reset(data)
    }
  }, [data, reset])

  // The sub-view replaces the list: move the focus to its title
  useEffect(() => {
    if (!embedded) {
      titleRef.current?.focus()
    }
  }, [embedded])

  const { isSubmitting } = form.formState

  async function onSubmit(values: schemaType) {
    try {
      const settings = values as MailboxSettings
      if (mode === MODE_EDIT && settings.id) {
        await manageData(mapMailboxSettingsToApi(settings))
      } else if (mode === MODE_CREATE) {
        await manageData(mapMailboxSettingsToApiCreate(settings))
      }
      onSuccess?.()
    } catch {
      // The error notification is shown by the API layer; keep the values.
    }
  }

  const title =
    mode === MODE_EDIT ? t('edit.title.string') : t('new.title.string')

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-8"
        aria-label={title}
        noValidate
      >
        {!embedded && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="-ml-2 shrink-0"
              onClick={onBack}
              aria-label={t('edit.back_button.string')}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="min-w-0">
              <h3
                ref={titleRef}
                tabIndex={-1}
                className="text-sm font-semibold outline-none"
              >
                {title}
              </h3>
              {mode === MODE_EDIT && data?.name ? (
                <p className="text-muted-foreground truncate text-sm">
                  {data.name}
                </p>
              ) : null}
            </div>
          </div>
        )}

        <ExternalAccountSettingsTab
          form={form}
          mode={mode}
          mailboxData={data}
        />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            disabled={isSubmitting}
          >
            {t('new.back_button.string')}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Spinner /> : null}
            {mode === MODE_CREATE
              ? t('new.create_button.string')
              : settingsT('actions.save.string')}
          </Button>
        </div>
      </form>
      {/* Outside the form: keys are saved on their own, and their buttons must not submit it */}
      <ImapSecurityTab accountId={mode === MODE_EDIT ? data?.id : undefined} />
    </Form>
  )
}

export default memo(ExternalAccountForm)
