import { useContactSearchMinLength } from '@/features/address_books/hooks/use-contact-search-min-length'
import { useRecipientSuggestions } from '@/features/address_books/hooks/use-recipient-suggestions'
import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type React from 'react'
import MailForwardSettingsForm from '../forward-form-core'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

jest.mock(
  '@/features/user-settings/components/settings-form-action-bar',
  () => ({ __esModule: true, default: () => null })
)

jest.mock('@/components/ui/tag', () => ({
  __esModule: true,
  default: ({
    value,
    action,
    'data-testid': testId,
  }: {
    value: string
    action: () => void
    'data-testid'?: string
  }) => (
    <div data-testid={testId}>
      <span>{value}</span>
      <button type="button" onClick={action}>
        Remove
      </button>
    </div>
  ),
}))

jest.mock('@/features/address_books/hooks/use-recipient-suggestions', () => ({
  useRecipientSuggestions: jest.fn(),
}))

jest.mock(
  '@/features/address_books/hooks/use-contact-search-min-length',
  () => ({ useContactSearchMinLength: jest.fn() })
)

const mockMinLength = useContactSearchMinLength as jest.Mock
const mockSuggestions = useRecipientSuggestions as jest.Mock

const CONTACTS = [
  { email: 'first@example.com', name: 'Already Added', source: 'contact' },
  { email: 'jane@example.com', name: 'Jane Doe', source: 'contact' },
  { email: 'janet@example.com', name: 'Janet Roe', source: 'contact' },
]

type Props = React.ComponentProps<typeof MailForwardSettingsForm>

function setup(addresses = ['first@example.com']) {
  render(
    <MailForwardSettingsForm
      data={{ enabled: true, addresses, alwaysSend: false, keepCopy: false }}
      accountId="0"
      update={jest.fn() as unknown as Props['update']}
    />
  )
  return {
    user: userEvent.setup(),
    input: screen.getByTestId('email-input-field'),
  }
}

const tagValues = () =>
  screen
    .queryAllByTestId(/^email-tag-/)
    .map((tag) => tag.querySelector('span')?.textContent)

describe('MailForwardSettingsForm (autocompletion)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockMinLength.mockReturnValue(2)
    const none = { suggestions: [], isFetching: false }
    const found = { suggestions: CONTACTS, isFetching: false }
    mockSuggestions.mockImplementation(
      (query: string, skip: boolean, minLength: number) =>
        !skip && query.length > 0 && query.length >= minLength ? found : none
    )
  })

  it('suggests contacts, without the addresses already added', async () => {
    const { user, input } = setup()
    await user.type(input, 'jan')

    const options = await screen.findAllByRole('option')
    expect(options).toHaveLength(2)
    expect(options[0]).toHaveTextContent('Jane Doe')
    expect(options[0]).toHaveTextContent('jane@example.com')
    expect(input).toHaveAttribute('aria-expanded', 'true')
  })

  it('suggests nothing below two characters', async () => {
    const { user, input } = setup()
    await user.type(input, 'j')
    await new Promise((resolve) => setTimeout(resolve, 400))

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('adds only the clicked suggestion, even when the text is a valid address', async () => {
    const { user, input } = setup()
    await user.type(input, 'jane@example.co')
    await user.click(await screen.findByText('Jane Doe'))

    expect(tagValues()).toEqual(['first@example.com', 'jane@example.com'])
    expect(input).toHaveValue('')
    expect(input).toHaveFocus()
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it.each(['{Enter}', '{Tab}'])(
    'adds the suggestion highlighted with the arrows on %s',
    async (key) => {
      const { user, input } = setup()
      await user.type(input, 'jan')
      await screen.findByRole('listbox')
      await user.keyboard('{ArrowDown}{ArrowDown}')
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getAllByRole('option')[1].id
      )
      await user.keyboard(key)

      expect(tagValues()).toEqual(['first@example.com', 'janet@example.com'])
    }
  )

  it.each(['{Enter}', '{Tab}', ',', ';'])(
    'adds the typed address, not the hovered suggestion, on %s',
    async (key) => {
      const { user, input } = setup()
      await user.type(input, 'jane@example.co')
      await user.hover(await screen.findByText('Janet Roe'))
      expect(input).not.toHaveAttribute('aria-activedescendant')
      await user.keyboard(key)

      expect(tagValues()).toEqual(['first@example.com', 'jane@example.co'])
    }
  )

  it('keeps the suggestion chosen with the arrows when another is hovered', async () => {
    const { user, input } = setup()
    await user.type(input, 'jan')
    await screen.findByRole('listbox')
    await user.keyboard('{ArrowDown}')
    await user.hover(screen.getByText('Janet Roe'))
    await user.keyboard('{Enter}')

    expect(tagValues()).toEqual(['first@example.com', 'jane@example.com'])
  })

  it('closes the list on Escape and keeps the text', async () => {
    const { user, input } = setup()
    await user.type(input, 'jan')
    await screen.findByRole('listbox')
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(input).toHaveValue('jan')
  })

  it('adds an address that is not a contact on Enter', async () => {
    const { user, input } = setup()
    await user.type(input, 'other@else.org')
    await screen.findByText('Jane Doe')
    await user.keyboard('{Enter}')

    expect(tagValues()).toEqual(['first@example.com', 'other@else.org'])
  })

  it('only suggests contacts, never the typed address', async () => {
    const { user, input } = setup()
    await user.type(input, 'other@else.org')

    const options = await screen.findAllByRole('option')
    expect(options).toHaveLength(2)
    options.forEach((option) =>
      expect(option).not.toHaveTextContent('other@else.org')
    )
  })

  it('shows no list when the typed address matches no contact', async () => {
    mockSuggestions.mockReturnValue({ suggestions: [], isFetching: false })
    const { user, input } = setup()
    await user.type(input, 'other@else.org')
    await new Promise((resolve) => setTimeout(resolve, 400))

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    await user.keyboard('{Enter}')
    expect(tagValues()).toEqual(['first@example.com', 'other@else.org'])
  })

  it('hides the results of the previous search while the text changes', async () => {
    const { user, input } = setup()
    await user.type(input, 'jan')
    await screen.findByRole('listbox')
    await user.type(input, 'x')

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(await screen.findByRole('listbox')).toBeInTheDocument()
  })

  it('adds a suggestion after the last address was removed', async () => {
    const { user, input } = setup()
    await user.click(screen.getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(tagValues()).toEqual([]))

    await user.type(input, 'jan')
    await user.click(await screen.findByText('Jane Doe'))

    expect(tagValues()).toEqual(['jane@example.com'])
  })

  it('suggests nothing when the address limit is reached', async () => {
    const { user, input } = setup(
      Array.from({ length: 10 }, (_, i) => `a${i}@example.com`)
    )
    await user.type(input, 'jan')
    await new Promise((resolve) => setTimeout(resolve, 400))

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it.each([
    [1, 'j'],
    [4, 'jane'],
  ])(
    'searches from the minimum length of the domain (%i)',
    async (min, text) => {
      mockMinLength.mockReturnValue(min)
      const { user, input } = setup()
      await user.type(input, text.slice(0, -1) || ' ')
      await new Promise((resolve) => setTimeout(resolve, 400))
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument()

      await user.clear(input)
      await user.type(input, text)
      expect(await screen.findByRole('listbox')).toBeInTheDocument()
    }
  )

  it('suggests nothing on an empty field when the minimum length is zero', async () => {
    mockMinLength.mockReturnValue(0)
    const { user, input } = setup()
    await user.click(input)
    await user.keyboard('{ArrowDown}')

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('suggests an address once, with a name when one is known', async () => {
    mockSuggestions.mockReturnValue({
      suggestions: [
        { email: 'jane@example.com', source: 'contact', uid: 'directory' },
        {
          email: 'Jane@Example.com',
          name: 'Jane Doe',
          source: 'contact',
          uid: 'card',
        },
      ],
      isFetching: false,
    })
    const { user, input } = setup()
    await user.type(input, 'jan')

    const options = await screen.findAllByRole('option')
    expect(options).toHaveLength(1)
    expect(options[0]).toHaveTextContent('Jane Doe')
    expect(options[0]).toHaveTextContent('jane@example.com')
  })

  it('does not search when the address limit is reached', async () => {
    const { user, input } = setup(
      Array.from({ length: 10 }, (_, i) => `a${i}@example.com`)
    )
    await user.type(input, 'jan')
    await new Promise((resolve) => setTimeout(resolve, 400))

    expect(mockSuggestions).toHaveBeenCalledWith('jan', true, 2)
    expect(mockSuggestions).not.toHaveBeenCalledWith('jan', false, 2)
  })
})
