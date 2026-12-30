import { Form } from '@/components/ui/form'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { IdentitiesTab } from '../identities-tab'

// ── Mocks ─────────────────────────────────────────────────────────────────────

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

jest.mock('@/features/mails/components/compose/editor-core', () => ({
  CustomEditorCore: () => <textarea aria-label="editor" />,
}))

// ── Helpers ───────────────────────────────────────────────────────────────────

const DEFAULT_IDENTITY = {
  name: 'John Doe',
  mail: 'john@example.com',
  replyTo: 'john@example.com',
  isDefault: true,
  signatures: [],
}

const SECOND_IDENTITY = {
  name: 'Jane Doe',
  mail: 'jane@example.com',
  replyTo: 'jane@example.com',
  isDefault: false,
  signatures: [],
}

const formRef: { current?: any } = {}

function Wrapper({
  identities = [DEFAULT_IDENTITY],
  uiConfig = {},
}: {
  identities?: (typeof DEFAULT_IDENTITY)[]
  uiConfig?: Record<string, unknown>
}) {
  const form = useForm({
    defaultValues: { identities },
  })
  useEffect(() => {
    formRef.current = form
  })

  return (
    <Form {...form}>
      <IdentitiesTab form={form as any} uiConfig={uiConfig} />
    </Form>
  )
}

const rows = () => within(screen.getByRole('list')).getAllByRole('listitem')
const editButtons = () =>
  screen.getAllByRole('button', { name: /^labels\.editIdentity\.string: / })

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('IdentitiesTab', () => {
  it('is a titled card', () => {
    render(<Wrapper />)
    expect(
      screen.getByRole('heading', { name: 'sections.identities' })
    ).toBeInTheDocument()
    expect(
      screen.getByText('sections.identitiesDescription.string')
    ).toBeInTheDocument()
  })

  describe('rows', () => {
    it('shows one row per identity with its name and address', () => {
      render(<Wrapper identities={[DEFAULT_IDENTITY, SECOND_IDENTITY]} />)
      expect(rows()).toHaveLength(2)
      expect(within(rows()[0]).getByText('John Doe')).toBeInTheDocument()
      expect(
        within(rows()[0]).getByText('john@example.com')
      ).toBeInTheDocument()
      expect(within(rows()[1]).getByText('Jane Doe')).toBeInTheDocument()
    })

    it('marks the default identity with a badge', () => {
      render(<Wrapper identities={[DEFAULT_IDENTITY, SECOND_IDENTITY]} />)
      expect(within(rows()[0]).getByText('labels.default')).toBeInTheDocument()
      expect(
        within(rows()[1]).queryByText('labels.default')
      ).not.toBeInTheDocument()
    })

    it('shows an empty state when there are no identities', () => {
      render(<Wrapper identities={[]} />)
      expect(screen.queryByRole('list')).not.toBeInTheDocument()
      expect(screen.getByText('labels.noIdentities.string')).toBeInTheDocument()
    })
  })

  describe('editing', () => {
    it('starts with the rows closed', () => {
      render(<Wrapper />)
      expect(
        screen.queryByPlaceholderText('placeholders.name.string')
      ).not.toBeInTheDocument()
      expect(editButtons()[0]).toHaveAttribute('aria-expanded', 'false')
    })

    it('opens and closes the fields and signatures of a row', async () => {
      render(<Wrapper />)
      await userEvent.click(editButtons()[0])
      expect(editButtons()[0]).toHaveAttribute('aria-expanded', 'true')
      expect(
        screen.getByPlaceholderText('placeholders.name.string')
      ).toHaveValue('John Doe')
      expect(screen.getByText('labels.signatures')).toBeInTheDocument()

      await userEvent.click(editButtons()[0])
      expect(
        screen.queryByPlaceholderText('placeholders.name.string')
      ).not.toBeInTheDocument()
    })

    it('hides the default checkbox: the star button sets the default', async () => {
      render(<Wrapper identities={[DEFAULT_IDENTITY, SECOND_IDENTITY]} />)
      await userEvent.click(editButtons()[1])
      expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    })

    it('locks the fields the administrator does not allow to change', async () => {
      render(
        <Wrapper
          identities={[DEFAULT_IDENTITY, SECOND_IDENTITY]}
          uiConfig={{
            SOGO_D_IDENTITIES_CUSTOM_NAME_ENABLED: false,
            SOGO_D_IDENTITIES_CUSTOM_FROM_ENABLED: true,
            SOGO_D_IDENTITIES_CUSTOM_REPLY_TO_ENABLED: true,
          }}
        />
      )
      await userEvent.click(editButtons()[1])
      const row = rows()[1]
      expect(
        within(row).getByPlaceholderText('placeholders.name.string')
      ).toBeDisabled()
      expect(
        within(row).getByPlaceholderText('placeholders.email.string')
      ).toBeEnabled()
      expect(
        within(row).getByPlaceholderText('placeholders.replyTo.string')
      ).toBeEnabled()
    })

    it('never lets the main address be changed', async () => {
      render(
        <Wrapper uiConfig={{ SOGO_D_IDENTITIES_CUSTOM_FROM_ENABLED: true }} />
      )
      await userEvent.click(editButtons()[0])
      expect(
        screen.getByPlaceholderText('placeholders.email.string')
      ).toBeDisabled()
    })
  })

  describe('default identity', () => {
    it('offers "set as default" on the other identities only', () => {
      render(<Wrapper identities={[DEFAULT_IDENTITY, SECOND_IDENTITY]} />)
      expect(
        within(rows()[0]).queryByRole('button', {
          name: /^labels\.setAsDefault: /,
        })
      ).not.toBeInTheDocument()
      expect(
        within(rows()[1]).getByRole('button', {
          name: /^labels\.setAsDefault: /,
        })
      ).toBeInTheDocument()
    })

    it('moves the default to the chosen identity', async () => {
      render(<Wrapper identities={[DEFAULT_IDENTITY, SECOND_IDENTITY]} />)
      await userEvent.click(
        within(rows()[1]).getByRole('button', {
          name: /^labels\.setAsDefault: /,
        })
      )
      expect(within(rows()[1]).getByText('labels.default')).toBeInTheDocument()
      expect(
        within(rows()[0]).queryByText('labels.default')
      ).not.toBeInTheDocument()
      expect(formRef.current.getValues('identities.0.isDefault')).toBe(false)
      expect(formRef.current.getValues('identities.1.isDefault')).toBe(true)
    })

    it('makes the first identity default when none is', async () => {
      render(
        <Wrapper
          identities={[
            { ...DEFAULT_IDENTITY, isDefault: false },
            { ...SECOND_IDENTITY, isDefault: false },
          ]}
        />
      )
      await waitFor(() =>
        expect(formRef.current.getValues('identities.0.isDefault')).toBe(true)
      )
    })
  })

  describe('remove identity', () => {
    it('cannot remove the main identity', () => {
      render(<Wrapper identities={[DEFAULT_IDENTITY, SECOND_IDENTITY]} />)
      expect(
        within(rows()[0]).queryByRole('button', {
          name: /^labels\.removeIdentity: /,
        })
      ).not.toBeInTheDocument()
    })

    it('removes another identity', async () => {
      render(<Wrapper identities={[DEFAULT_IDENTITY, SECOND_IDENTITY]} />)
      await userEvent.click(
        within(rows()[1]).getByRole('button', {
          name: /^labels\.removeIdentity: /,
        })
      )
      expect(rows()).toHaveLength(1)
      expect(screen.queryByText('Jane Doe')).not.toBeInTheDocument()
    })
  })

  describe('add identity', () => {
    it('is not offered when custom identities are disabled', () => {
      render(<Wrapper uiConfig={{ SOGO_D_IDENTITIES_ENABLED: false }} />)
      expect(
        screen.queryByRole('button', { name: 'labels.addIdentity' })
      ).not.toBeInTheDocument()
    })

    it('adds a row and opens its fields', async () => {
      render(<Wrapper uiConfig={{ SOGO_D_IDENTITIES_ENABLED: true }} />)
      await userEvent.click(
        screen.getByRole('button', { name: 'labels.addIdentity' })
      )
      expect(rows()).toHaveLength(2)
      expect(
        within(rows()[1]).getByText('labels.newIdentity')
      ).toBeInTheDocument()
      await waitFor(() =>
        expect(
          within(rows()[1]).getByPlaceholderText('placeholders.name.string')
        ).toBeInTheDocument()
      )
      // The first row stays closed
      expect(editButtons()[0]).toHaveAttribute('aria-expanded', 'false')
    })
  })
})
