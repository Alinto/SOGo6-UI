import { Form } from '@/components/ui/form'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect } from 'react'
import { useForm, type UseFormReturn } from 'react-hook-form'
import {
  FAKE_PASSWORD_SENTINEL,
  MODE_CREATE,
  MODE_EDIT,
} from '../../external-accounts-utils'
import type { MailboxSettings } from '../../store/mailboxes-form-types'
import type { schemaType } from '../external-accounts-schema'
import ExternalAccountSettingsTab from '../external-accounts-settings-tab'

// next-intl comes from the root __mocks__: t(key) returns the key.

jest.mock('@/components/ui/forms/select-form', () => {
  return function MockSelectForm({ value, onValueChange, options }: any) {
    return (
      <select value={value} onChange={(e) => onValueChange(e.target.value)}>
        {options?.map((opt: any) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    )
  }
})

// The identity card (and its signature editor) has its own tests.
jest.mock('@/features/user-settings/components/identity-card', () => ({
  IdentityCard: ({ index, children }: any) => (
    <div data-testid="identity-card" data-index={index}>
      {children}
    </div>
  ),
  SignaturesSection: () => null,
}))

const serverValues = (server: string, password = 'password123') => ({
  server,
  port: 993,
  encryption: 'StartTLS' as const,
  auth_mech: 'plain' as const,
  username: 'user',
  password,
})

const values = (overrides: Partial<schemaType> = {}): schemaType => ({
  name: 'Work',
  mail_server: serverValues('imap.example.com'),
  mail_outgoing: serverValues('smtp.example.com'),
  identities: [
    {
      name: 'Me',
      mail: 'me@example.com',
      replyTo: 'me@example.com',
      isDefault: true,
      signatures: {},
    },
  ],
  receipts: {
    enabled: false,
    not_to_cc: 'never',
    outside_domain: 'never',
    other: 'never',
  },
  ...overrides,
})

const formRef: { current?: UseFormReturn<schemaType> } = {}

function Harness({
  mode,
  defaults,
}: {
  mode: typeof MODE_CREATE | typeof MODE_EDIT
  defaults: schemaType
}) {
  const form = useForm<schemaType>({ defaultValues: defaults })
  useEffect(() => {
    formRef.current = form
  })
  return (
    <Form {...form}>
      <form>
        <ExternalAccountSettingsTab
          form={form}
          mode={mode}
          mailboxData={
            mode === MODE_EDIT
              ? ({ ...defaults, id: '1' } as MailboxSettings)
              : undefined
          }
        />
      </form>
    </Form>
  )
}

const renderTab = (
  mode: typeof MODE_CREATE | typeof MODE_EDIT = MODE_CREATE,
  defaults = values()
) => render(<Harness mode={mode} defaults={defaults} />)

const section = (title: string) => screen.getByRole('region', { name: title })

describe('ExternalAccountSettingsTab', () => {
  it('renders one card per group of settings', () => {
    renderTab()

    for (const title of [
      'sections.account.string',
      'sections.imap.string',
      'sections.smtp.string',
      'sections.identity.string',
      'sections.receipts.string',
    ]) {
      expect(section(title)).toBeInTheDocument()
    }
  })

  it('asks for the account name in create mode only', () => {
    const { unmount } = renderTab(MODE_CREATE)
    expect(screen.getByLabelText('labels.name')).toHaveValue('Work')
    unmount()

    renderTab(MODE_EDIT)
    expect(
      screen.queryByRole('region', { name: 'sections.account.string' })
    ).not.toBeInTheDocument()
    expect(screen.queryByLabelText('labels.name')).not.toBeInTheDocument()
  })

  it('shows the server fields of each server card', () => {
    renderTab()

    const imap = within(section('sections.imap.string'))
    expect(imap.getByLabelText('labels.server.string')).toHaveValue(
      'imap.example.com'
    )
    expect(imap.getByLabelText('labels.port.string')).toHaveValue(993)
    expect(imap.getByLabelText('labels.username.string')).toHaveValue('user')
    expect(imap.getByLabelText('labels.password.string')).toHaveAttribute(
      'type',
      'password'
    )

    const smtp = within(section('sections.smtp.string'))
    expect(smtp.getByLabelText('labels.server.string')).toHaveValue(
      'smtp.example.com'
    )
  })

  it('toggles the password visibility with an accessible button', async () => {
    const user = userEvent.setup()
    renderTab()

    const imap = within(section('sections.imap.string'))
    await user.click(
      imap.getByRole('button', { name: 'aria.show_password.string' })
    )
    expect(imap.getByLabelText('labels.password.string')).toHaveAttribute(
      'type',
      'text'
    )
    expect(
      imap.getByRole('button', { name: 'aria.hide_password.string' })
    ).toBeInTheDocument()
  })

  it('never reveals the stored password in edit mode', async () => {
    const user = userEvent.setup()
    renderTab(
      MODE_EDIT,
      values({
        mail_server: serverValues('imap.example.com', FAKE_PASSWORD_SENTINEL),
      })
    )

    const imap = within(section('sections.imap.string'))
    const password = imap.getByLabelText('labels.password.string')
    expect(password).toHaveValue('')
    expect(
      imap.queryByRole('button', { name: 'aria.show_password.string' })
    ).not.toBeInTheDocument()

    // Leaving it empty keeps the stored password
    await user.click(password)
    await user.tab()
    expect(formRef.current?.getValues('mail_server.password')).toBe(
      FAKE_PASSWORD_SENTINEL
    )
  })

  it('reuses the IMAP password for SMTP with a switch (create mode)', async () => {
    const user = userEvent.setup()
    renderTab(MODE_CREATE)

    const smtp = within(section('sections.smtp.string'))
    const sameAs = smtp.getByRole('switch', { name: 'labels.sameAsIncoming' })
    await user.click(sameAs)

    expect(sameAs).toBeChecked()
    expect(smtp.getByLabelText('labels.password.string')).toBeDisabled()
    expect(formRef.current?.getValues('mail_outgoing.password')).toBe(
      'password123'
    )
  })

  it('has no "same password" switch in edit mode', () => {
    renderTab(MODE_EDIT)

    expect(
      screen.queryByRole('switch', { name: 'labels.sameAsIncoming' })
    ).not.toBeInTheDocument()
  })

  it('renders one identity per entry and adds one', async () => {
    const user = userEvent.setup()
    renderTab()

    const identities = within(section('sections.identity.string'))
    expect(identities.getAllByTestId('identity-card')).toHaveLength(1)

    await user.click(
      identities.getByRole('button', { name: 'labels.addIdentity' })
    )
    expect(identities.getAllByTestId('identity-card')).toHaveLength(2)
  })

  it('hides the receipt policies while receipts are off', async () => {
    const user = userEvent.setup()
    renderTab()

    const receipts = within(section('sections.receipts.string'))
    expect(
      screen.queryByText('labels.receipts.notToCc')
    ).not.toBeInTheDocument()

    await user.click(
      receipts.getByRole('switch', { name: 'labels.receipts.allowSome' })
    )

    expect(receipts.getByText('labels.receipts.notToCc')).toBeInTheDocument()
    expect(
      receipts.getByText('labels.receipts.outsideDomain')
    ).toBeInTheDocument()
    expect(receipts.getByText('labels.receipts.other')).toBeInTheDocument()
    expect(formRef.current?.getValues('receipts.enabled')).toBe(true)
  })
})
