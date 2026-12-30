import '@testing-library/jest-dom'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en',
}))

let mockPreferences: unknown = undefined

jest.mock('@/features/user-settings/store/user-preferences-api', () => ({
  useGetUserPreferencesQuery: () => ({ data: mockPreferences }),
}))

jest.mock('@/components/ui/dialog', () => ({
  Dialog: ({
    children,
    open,
  }: {
    children: React.ReactNode
    open?: boolean
  }) => (open ? <div data-testid="contact-form-dialog">{children}</div> : null),
  DialogContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DialogHeader: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DialogTitle: ({ children }: { children: React.ReactNode }) => (
    <h2>{children}</h2>
  ),
  DialogFooter: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}))

import type { VCard } from '../../address-books-types'
import ContactForm from '../contact-form'

const contact: VCard = {
  id: 'c1',
  version: '4.0',
  firstName: 'John',
  lastName: 'Doe',
  emails: ['john@example.com'],
  phoneNumbers: ['+33123456789'],
}

describe('ContactForm', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('basic rendering', () => {
    it('renders create form when open', () => {
      render(<ContactForm open onClose={jest.fn()} onSubmit={jest.fn()} />)
      expect(screen.getByTestId('contact-form-dialog')).toBeInTheDocument()
      expect(screen.getByText('new_contact.string')).toBeInTheDocument()
    })

    it('puts each "Add …" button facing the title of its fields', () => {
      render(<ContactForm open onClose={jest.fn()} onSubmit={jest.fn()} />)
      for (const [title, add] of [
        ['emails.string', 'add_email.string'],
        ['phone_numbers.string', 'add_phone.string'],
      ]) {
        expect(screen.getByText(title).parentElement).toContainElement(
          screen.getByRole('button', { name: add })
        )
      }
    })

    it('shows the address book field when creating', () => {
      render(
        <ContactForm
          open
          defaultBookId="home"
          addressBooks={[
            { id: 'home', name: 'Home' },
            { id: 'work', name: 'Work' },
          ]}
          onClose={jest.fn()}
          onSubmit={jest.fn()}
        />
      )

      expect(screen.getByText('fields.address_book.string')).toBeInTheDocument()
      expect(screen.getByTestId('contact-book-select')).toBeInTheDocument()
    })

    it('hides the address book field when editing', () => {
      render(
        <ContactForm
          open
          contact={contact}
          defaultBookId="home"
          addressBooks={[
            { id: 'home', name: 'Home' },
            { id: 'work', name: 'Work' },
          ]}
          onClose={jest.fn()}
          onSubmit={jest.fn()}
        />
      )

      expect(
        screen.queryByText('fields.address_book.string')
      ).not.toBeInTheDocument()
    })

    it('does not render when closed', () => {
      render(
        <ContactForm open={false} onClose={jest.fn()} onSubmit={jest.fn()} />
      )
      expect(
        screen.queryByTestId('contact-form-dialog')
      ).not.toBeInTheDocument()
    })

    it('shows loading state', () => {
      render(
        <ContactForm open isLoading onClose={jest.fn()} onSubmit={jest.fn()} />
      )
      expect(screen.getByTestId('contact-form-loading')).toBeInTheDocument()
    })

    it('shows load error state', () => {
      render(
        <ContactForm open loadError onClose={jest.fn()} onSubmit={jest.fn()} />
      )
      expect(screen.getByTestId('contact-form-load-error')).toBeInTheDocument()
      expect(screen.getByText('load_error.title.string')).toBeInTheDocument()
    })
  })

  describe('configuration', () => {
    it('shows edit title and prefills contact data', async () => {
      render(
        <ContactForm
          open
          contact={contact}
          onClose={jest.fn()}
          onSubmit={jest.fn()}
        />
      )

      expect(screen.getByText('edit_contact.string')).toBeInTheDocument()
      await waitFor(() => {
        expect(screen.getByDisplayValue('John Doe')).toBeInTheDocument()
      })
      expect(
        screen.queryByTestId('contact-kind-select')
      ).not.toBeInTheDocument()
    })
  })

  describe('identity', () => {
    it('asks for an identity when every field is empty', async () => {
      const user = userEvent.setup()
      const onSubmit = jest.fn()
      render(<ContactForm open onClose={jest.fn()} onSubmit={onSubmit} />)

      await user.click(screen.getByRole('button', { name: 'create.string' }))

      expect(
        await screen.findByText('identity_required.string')
      ).toBeInTheDocument()
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('saves an email without a name', async () => {
      const user = userEvent.setup()
      const onSubmit = jest.fn().mockResolvedValue(undefined)
      render(<ContactForm open onClose={jest.fn()} onSubmit={onSubmit} />)

      await user.type(
        screen.getByRole('textbox', { name: 'emails.string' }),
        'jean@example.com'
      )
      await user.click(screen.getByRole('button', { name: 'create.string' }))

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            name: '',
            firstName: 'jean@example.com',
            lastName: '',
          }),
          undefined
        )
      })
    })
  })

  describe('labels', () => {
    afterEach(() => {
      mockPreferences = undefined
    })

    const follows = (a: HTMLElement, b: HTMLElement) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

    it('shows the labels right after the organization when creating', () => {
      render(
        <ContactForm
          open
          defaultBookId="home"
          addressBooks={[{ id: 'home', name: 'Home' }]}
          onClose={jest.fn()}
          onSubmit={jest.fn()}
        />
      )
      const choose = screen.getByRole('button', {
        name: 'label_picker.choose.string',
      })
      expect(
        follows(
          screen.getByRole('textbox', { name: 'fields.organization.string' }),
          choose
        )
      ).toBe(true)
      expect(
        follows(
          choose,
          screen.getByRole('button', { name: 'more_details.string' })
        )
      ).toBe(true)
    })

    it('opens the labels from an "Add label" button facing the field label', () => {
      render(<ContactForm open onClose={jest.fn()} onSubmit={jest.fn()} />)
      const choose = screen.getByRole('button', {
        name: 'label_picker.choose.string',
      })
      expect(choose).toHaveTextContent('label_picker.choose.string')
      expect(follows(screen.getByText('labels.string'), choose)).toBe(true)
    })

    it('shows the labels right after the organization when editing', () => {
      render(
        <ContactForm
          open
          contact={contact}
          onClose={jest.fn()}
          onSubmit={jest.fn()}
        />
      )
      const choose = screen.getByRole('button', {
        name: 'label_picker.choose.string',
      })
      expect(
        follows(
          screen.getByRole('textbox', { name: 'fields.organization.string' }),
          choose
        )
      ).toBe(true)
      expect(
        follows(
          choose,
          screen.getByRole('button', { name: 'more_details.string' })
        )
      ).toBe(true)
    })

    it('chooses labels among the preferences and saves them by name', async () => {
      mockPreferences = {
        data: {
          USER_CONTACT_CATEGORY: {
            SOGO_U_CONTACT_CATEGORIES: [
              { name: 'CONTACT_FRIEND', color: '#eab308', is_default: true },
              { name: 'Perso', color: null, is_default: false },
            ],
          },
        },
      }
      const user = userEvent.setup()
      const onSubmit = jest.fn().mockResolvedValue(undefined)
      render(<ContactForm open onClose={jest.fn()} onSubmit={onSubmit} />)

      await user.type(
        screen.getByRole('textbox', { name: 'emails.string' }),
        'jean@example.com'
      )
      await user.click(
        screen.getByRole('button', { name: 'label_picker.choose.string' })
      )
      await user.click(
        screen.getByRole('checkbox', { name: 'labels.CONTACT_FRIEND' })
      )
      await user.click(screen.getByRole('button', { name: 'create.string' }))

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledWith(
          expect.objectContaining({ categories: ['CONTACT_FRIEND'] }),
          undefined
        )
      })
    })
  })

  describe('save result and validation', () => {
    it('stays open when the save fails, closes when it succeeds', async () => {
      const user = userEvent.setup()
      const onClose = jest.fn()
      const onSubmit = jest.fn().mockResolvedValueOnce(false)
      render(<ContactForm open onClose={onClose} onSubmit={onSubmit} />)

      await user.type(
        screen.getByRole('textbox', { name: 'emails.string' }),
        'jean@example.com'
      )
      await user.click(screen.getByRole('button', { name: 'create.string' }))
      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      expect(onClose).not.toHaveBeenCalled()

      onSubmit.mockResolvedValueOnce(true)
      await user.click(screen.getByRole('button', { name: 'create.string' }))
      await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
    })

    it('rejects a phone number made of letters with a translated message', async () => {
      const user = userEvent.setup()
      const onSubmit = jest.fn()
      render(<ContactForm open onClose={jest.fn()} onSubmit={onSubmit} />)

      await user.type(
        screen.getByRole('textbox', { name: 'phone_numbers.string' }),
        'abc'
      )
      await user.click(screen.getByRole('button', { name: 'create.string' }))

      expect(
        await screen.findByText('validation.invalid_phone.string')
      ).toBeInTheDocument()
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('asks before discarding typed changes', async () => {
      const user = userEvent.setup()
      const onClose = jest.fn()
      render(<ContactForm open onClose={onClose} onSubmit={jest.fn()} />)

      await user.type(
        screen.getByRole('textbox', { name: 'emails.string' }),
        'jean@example.com'
      )
      await user.click(screen.getByRole('button', { name: 'cancel.string' }))
      expect(onClose).not.toHaveBeenCalled()

      await user.click(
        await screen.findByRole('button', {
          name: 'discard_dialog.discard.string',
        })
      )
      expect(onClose).toHaveBeenCalledTimes(1)
    })
  })

  describe('contact with a display name (FN) only', () => {
    const fnOnly: VCard = {
      id: 'fn',
      version: '4.0',
      firstName: '',
      lastName: '',
      displayName: 'Support ACME',
      emails: ['support@acme.example'],
    }

    it('shows the display name in the name field', async () => {
      render(
        <ContactForm
          open
          contact={fnOnly}
          onClose={jest.fn()}
          onSubmit={jest.fn()}
        />
      )

      expect(
        await screen.findByDisplayValue('Support ACME')
      ).toBeInTheDocument()
    })

    it('keeps the structured name empty when the name is untouched', async () => {
      const user = userEvent.setup()
      const onSubmit = jest.fn().mockResolvedValue(undefined)
      render(
        <ContactForm
          open
          contact={fnOnly}
          onClose={jest.fn()}
          onSubmit={onSubmit}
        />
      )
      await screen.findByDisplayValue('Support ACME')

      await user.type(
        screen.getByRole('textbox', { name: 'phone_numbers.string' }),
        '+33123456789'
      )
      await user.click(screen.getByRole('button', { name: 'save.string' }))

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'Support ACME',
            firstName: '',
            lastName: '',
          }),
          'fn'
        )
      })
    })
  })

  describe('accessibility', () => {
    it('calls onClose when cancel is clicked', async () => {
      const user = userEvent.setup()
      const onClose = jest.fn()
      render(<ContactForm open onClose={onClose} onSubmit={jest.fn()} />)

      await user.click(screen.getByRole('button', { name: 'cancel.string' }))
      expect(onClose).toHaveBeenCalledTimes(1)
    })
  })

  describe('photo upload', () => {
    beforeEach(() => {
      global.URL.createObjectURL = jest.fn(() => 'blob:mock-preview')
      global.URL.revokeObjectURL = jest.fn()

      class MockFileReader {
        result: string | null = null
        onload: (() => void) | null = null
        onerror: (() => void) | null = null

        readAsDataURL() {
          this.result = 'data:image/png;base64,ZmFrZS1pbWFnZQ=='
          this.onload?.()
        }
      }

      jest
        .spyOn(global, 'FileReader')
        .mockImplementation(() => new MockFileReader() as unknown as FileReader)
    })

    it('shows a preview after selecting an image without crashing the form', async () => {
      const user = userEvent.setup()
      const file = new File(['fake-image'], 'avatar.png', { type: 'image/png' })

      render(<ContactForm open onClose={jest.fn()} onSubmit={jest.fn()} />)

      expect(screen.getByTestId('contact-photo-input')).toBeInTheDocument()

      await user.upload(screen.getByTestId('contact-photo-input'), file)

      await waitFor(() => {
        expect(screen.getByTestId('contact-photo-preview')).toBeInTheDocument()
      })
      expect(screen.getByText('new_contact.string')).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'create.string' })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('textbox', { name: 'fields.name.string' })
      ).toBeInTheDocument()
    })

    it('passes the encoded photo on submit', async () => {
      const user = userEvent.setup()
      const onSubmit = jest.fn().mockResolvedValue(undefined)
      const file = new File(['fake-image'], 'avatar.png', { type: 'image/png' })

      render(<ContactForm open onClose={jest.fn()} onSubmit={onSubmit} />)

      await user.type(
        screen.getByRole('textbox', { name: 'fields.name.string' }),
        'Jane Doe'
      )
      await user.upload(screen.getByTestId('contact-photo-input'), file)

      await waitFor(() => {
        expect(screen.getByTestId('contact-photo-preview')).toBeInTheDocument()
      })

      await user.click(screen.getByRole('button', { name: 'create.string' }))

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            firstName: 'Jane',
            lastName: 'Doe',
            clearPhoto: false,
            photoDataUri: 'data:image/png;base64,ZmFrZS1pbWFnZQ==',
          }),
          undefined
        )
      })
    })
  })

  describe('accessible names', () => {
    it('tells the rows of a list apart', async () => {
      render(
        <ContactForm
          open
          contact={{
            ...contact,
            emails: ['john@example.com', 'doe@example.com'],
          }}
          onClose={jest.fn()}
          onSubmit={jest.fn()}
        />
      )
      const emails = await screen.findByRole('group', { name: 'emails.string' })
      expect(
        await within(emails).findByRole('textbox', { name: 'emails.string 2' })
      ).toHaveValue('doe@example.com')
      expect(
        within(emails).getByRole('button', { name: 'remove_email.string 2' })
      ).toBeInTheDocument()
      expect(
        within(emails).getByRole('combobox', { name: 'fields.type.string 1' })
      ).toBeInTheDocument()

      // A single row needs no number.
      const phones = screen.getByRole('group', { name: 'phone_numbers.string' })
      expect(
        within(phones).getByRole('textbox', { name: 'phone_numbers.string' })
      ).toBeInTheDocument()
    })
  })
})
