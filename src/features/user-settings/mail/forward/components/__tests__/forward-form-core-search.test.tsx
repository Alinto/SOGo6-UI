import { useSearchContactsAutocompleteQuery } from '@/features/address_books/store/address-books-api'
import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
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
    'data-testid': testId,
  }: {
    value: string
    'data-testid'?: string
  }) => <div data-testid={testId}>{value}</div>,
}))

// Only the request is mocked: the suggestions hook is the real one.
jest.mock('@/features/address_books/store/address-books-api', () => ({
  useSearchContactsAutocompleteQuery: jest.fn(),
}))

jest.mock(
  '@/features/address_books/hooks/use-contact-search-min-length',
  () => ({ useContactSearchMinLength: () => 2 })
)

const mockQuery = useSearchContactsAutocompleteQuery as jest.Mock

const JANE = [{ type: 'contact', name: 'Jane Doe', email: 'jane@example.com' }]
const LOADING = 'suggestions.loading.string'
const ERROR = 'suggestions.error.string'

type Props = React.ComponentProps<typeof MailForwardSettingsForm>

// Like RTK Query, `data` keeps the previous result while loading or on error.
const answer = (result: { isFetching?: boolean; isError?: boolean }) =>
  mockQuery.mockImplementation((_arg, { skip }: { skip: boolean }) => ({
    data: JANE,
    isFetching: !skip && !!result.isFetching,
    isError: !skip && !!result.isError,
  }))

function setup() {
  render(
    <MailForwardSettingsForm
      data={{
        enabled: true,
        addresses: [],
        alwaysSend: false,
        keepCopy: false,
      }}
      accountId="0"
      update={jest.fn() as unknown as Props['update']}
    />
  )
  return {
    user: userEvent.setup(),
    input: screen.getByTestId('email-input-field'),
  }
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 400))

describe('MailForwardSettingsForm (contact search)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    answer({})
  })

  it('shows the contacts found, without any status', async () => {
    const { user, input } = setup()
    await user.type(input, 'jan')

    expect(await screen.findByRole('option')).toHaveTextContent('Jane Doe')
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('tells that the search is running', async () => {
    answer({ isFetching: true })
    const { user, input } = setup()
    await user.type(input, 'jan')
    await settle()

    expect(screen.getByRole('status')).toHaveTextContent(LOADING)
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('tells that the search failed and hides the previous results', async () => {
    answer({ isError: true })
    const { user, input } = setup()
    await user.type(input, 'jan')
    await settle()

    expect(screen.getByRole('status')).toHaveTextContent(ERROR)
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('still adds a typed address when the search failed', async () => {
    answer({ isError: true })
    const { user, input } = setup()
    await user.type(input, 'other@else.org')
    await settle()
    await user.keyboard('{Enter}')

    expect(screen.getByTestId('email-tag-0')).toHaveTextContent(
      'other@else.org'
    )
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('closes the status on Escape', async () => {
    answer({ isError: true })
    const { user, input } = setup()
    await user.type(input, 'jan')
    await settle()
    await user.keyboard('{Escape}')

    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('searches the text completed by a paste', async () => {
    const { user, input } = setup()
    await user.type(input, 'jan')
    await screen.findByRole('listbox')
    await user.paste('et@example.com')

    expect(input).toHaveValue('janet@example.com')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    await settle()
    expect(mockQuery).toHaveBeenLastCalledWith(
      { q: 'janet@example.com' },
      { skip: false }
    )
  })

  it('does not mark the input as invalid while searching', async () => {
    const { user, input } = setup()
    await user.type(input, 'jan')
    await screen.findByRole('listbox')
    expect(input).toHaveAttribute('aria-invalid', 'false')

    await user.tab()
    expect(input).toHaveAttribute('aria-invalid', 'true')
  })
})
