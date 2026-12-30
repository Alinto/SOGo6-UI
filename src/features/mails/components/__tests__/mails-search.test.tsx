import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { clearMailSearch } from '../../store/mail-search-slice'
import { MailsSearch } from '../mails-search'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

const mockPush = jest.fn()
const mockUseSearchParams = jest.fn(() => new URLSearchParams())
const mockUseParams = jest.fn(() => ({ account: '0', folder: 'INBOX' }))

jest.mock('next/navigation', () => ({
  useParams: () => mockUseParams(),
  useSearchParams: () => mockUseSearchParams(),
}))

jest.mock('@/lib/i18n/navigation', () => ({
  usePathname: () => '/en/u/0/INBOX',
  useRouter: () => ({ push: mockPush }),
}))

const mockDispatch = jest.fn()
const mockMailSearchState: {
  isActive: boolean
  accountId: string | null
  params: {
    text?: string
    subject?: string
    from?: string[]
    to?: string[]
    bcc?: string[]
    folders?: string[]
    labels?: string[]
    is_read?: boolean
    operator?: 'AND' | 'OR'
  } | null
} = { isActive: false, accountId: null, params: null }

jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: (selector: (state: unknown) => unknown) =>
    selector({ mailSearch: mockMailSearchState }),
}))

jest.mock('../../store/mails-api', () => ({
  useGetFoldersQuery: () => ({ data: [] }),
}))

jest.mock('../../hooks/use-mail-category-picker', () => ({
  useMailCategoryPicker: () => ({ allCategories: [] }),
}))

// The built-in label `$label2` is shown by its translation.
jest.mock('../../hooks/use-mail-label-query-names', () => {
  const { buildLabelQueryNames } = jest.requireActual(
    '../../utils/label-query-names'
  )
  const names = buildLabelQueryNames(
    [{ name: '$label2', is_default: true }],
    () => 'Travail'
  )
  return { useMailLabelQueryNames: () => names }
})

jest.mock('../search-folders', () => ({
  __esModule: true,
  default: ({ value }: { value: string }) => (
    <span data-testid="search-folders">{value}</span>
  ),
  ALL_FOLDERS: 'all',
}))

jest.mock('../search-more-options', () => ({
  __esModule: true,
  default: () => null,
}))

// The real MultiSelect drives a Radix popover + cmdk list, which doesn't
// reliably respond to interactions under jsdom; swap in a plain-DOM stand-in
// of checkboxes (one per option, toggled independently) for this test file.
jest.mock('@/components/ui/combomultiple', () => ({
  MultiSelect: ({
    selected,
    onChange,
    options,
  }: {
    selected: string[]
    onChange: (values: string[]) => void
    options: { value: string; label: string }[]
  }) => (
    <div data-testid="field-scope-multiselect">
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="checkbox"
            aria-label={option.label}
            checked={selected.includes(option.value)}
            onChange={() =>
              onChange(
                selected.includes(option.value)
                  ? selected.filter((v) => v !== option.value)
                  : [...selected, option.value]
              )
            }
          />
        </label>
      ))}
    </div>
  ),
}))

// The advanced bar shows chips: its whole query is in `data-query`, its free
// text in the input after the chips.
const advancedQuery = () =>
  screen.getByTestId('search-token-bar').getAttribute('data-query')
const advancedText = () =>
  screen.getByRole('textbox', { name: 'search.token.text.string' })
const clearAdvancedBar = async (user: ReturnType<typeof userEvent.setup>) => {
  for (const button of screen.queryAllByRole('button', {
    name: 'search.token.remove.string',
  })) {
    await user.click(button)
  }
  await user.clear(advancedText())
}

describe('MailsSearch', () => {
  beforeEach(() => {
    mockDispatch.mockClear()
    mockPush.mockClear()
    mockUseSearchParams.mockReturnValue(new URLSearchParams())
    mockUseParams.mockReturnValue({ account: '0', folder: 'INBOX' })
    mockMailSearchState.isActive = false
    mockMailSearchState.accountId = null
    mockMailSearchState.params = null
  })

  it('renders without crashing', () => {
    expect(() => render(<MailsSearch />)).not.toThrow()
  })

  it('memoizes correctly', () => {
    const { rerender } = render(<MailsSearch />)
    expect(() => rerender(<MailsSearch />)).not.toThrow()
  })

  it('does not show a clear button when no search is active', () => {
    render(<MailsSearch />)
    expect(
      screen.queryByRole('button', { name: 'search.clear.string' })
    ).not.toBeInTheDocument()
  })

  it('shows a clear button when a search is active for this account and clears it on click', async () => {
    mockMailSearchState.isActive = true
    mockMailSearchState.accountId = '0'
    mockMailSearchState.params = { text: 'invoice' }
    const user = userEvent.setup()
    render(<MailsSearch />)

    const clearButton = screen.getByRole('button', {
      name: 'search.clear.string',
    })
    await user.click(clearButton)

    expect(mockDispatch).toHaveBeenCalledWith(clearMailSearch())
  })

  it('clears the displayed query when the search is cleared externally (e.g. by a folder change)', () => {
    mockMailSearchState.isActive = true
    mockMailSearchState.accountId = '0'
    mockMailSearchState.params = {
      subject: 'invoice',
      from: ['invoice'],
      operator: 'OR',
    }

    const { rerender } = render(<MailsSearch />)
    const queryInput = screen.getByPlaceholderText(
      'search.placeholder.string'
    ) as HTMLInputElement
    expect(queryInput.value).toBe('invoice')

    // Simulate the search being cleared from outside this component, e.g.
    // useFolderMessages dispatching clearMailSearch on folder navigation.
    mockMailSearchState.isActive = false
    mockMailSearchState.accountId = null
    mockMailSearchState.params = null
    rerender(<MailsSearch />)

    expect(queryInput.value).toBe('')
  })

  it('does not show a clear button when the active search belongs to a different account', () => {
    mockMailSearchState.isActive = true
    mockMailSearchState.accountId = '1'
    mockMailSearchState.params = { text: 'invoice' }
    render(<MailsSearch />)

    expect(
      screen.queryByRole('button', { name: 'search.clear.string' })
    ).not.toBeInTheDocument()
  })

  it('shows the field scope selector directly next to the search bar, with no click needed', () => {
    render(<MailsSearch />)

    expect(
      screen.getByRole('checkbox', { name: 'subject.string' })
    ).toBeChecked()
    expect(
      screen.getByRole('checkbox', { name: 'search.scope.sender.string' })
    ).toBeChecked()
    expect(
      screen.getByRole('checkbox', { name: 'search.to_or_cc.string' })
    ).not.toBeChecked()
  })

  it('does not show the advanced search bar label in simple mode', () => {
    render(<MailsSearch />)

    expect(
      screen.queryByText('search.advanced_bar_label.string')
    ).not.toBeInTheDocument()
  })

  it('does not open the advanced search modal when clicking the search bar', async () => {
    const user = userEvent.setup()
    render(<MailsSearch />)

    await user.click(screen.getByPlaceholderText('search.placeholder.string'))

    expect(
      screen.queryByRole('button', { name: 'search.confirm.string' })
    ).not.toBeInTheDocument()
  })

  it('focuses the search field with the "/" key, except while typing elsewhere', () => {
    render(
      <>
        <MailsSearch />
        <textarea data-testid="other-field" />
      </>
    )
    const input = screen.getByPlaceholderText('search.placeholder.string')

    const other = screen.getByTestId('other-field')
    other.focus()
    fireEvent.keyDown(other, { key: '/' })
    expect(other).toHaveFocus()

    other.blur()
    fireEvent.keyDown(document.body, { key: '/' })
    expect(input).toHaveFocus()
  })

  it('opens the advanced search modal from the settings button, without the simple search field or scope selector', async () => {
    const user = userEvent.setup()
    render(<MailsSearch />)

    await user.click(
      screen.getByRole('button', { name: 'search.advanced.string' })
    )

    expect(
      screen.getByRole('button', { name: 'search.confirm.string' })
    ).toBeInTheDocument()
    // Only one field-scope selector and one query input exist (the ones in
    // the bar) — the modal doesn't duplicate them.
    expect(screen.getAllByTestId('field-scope-multiselect')).toHaveLength(1)
    expect(
      screen.getAllByPlaceholderText('search.placeholder.string')
    ).toHaveLength(1)
  })

  it('sends the typed query as both subject and from when "subject or sender" is selected, on Enter', async () => {
    const user = userEvent.setup()
    render(<MailsSearch />)

    const queryInput = screen.getByPlaceholderText('search.placeholder.string')
    await user.type(queryInput, 'invoice{Enter}')

    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          accountId: '0',
          params: expect.objectContaining({
            subject: 'invoice',
            from: ['invoice'],
            operator: 'OR',
            folders: ['INBOX'],
          }),
          folder: 'INBOX',
        }),
      })
    )
    const [{ payload }] = mockDispatch.mock.calls.at(-1)!
    expect(payload.params.text).toBeUndefined()
  })

  it('clears the URL page param when a new search is submitted', async () => {
    // A new search's result set has its own page count, unrelated to
    // whatever page the previous view was on.
    mockUseSearchParams.mockReturnValue(new URLSearchParams('page=3'))
    const user = userEvent.setup()
    render(<MailsSearch />)

    const queryInput = screen.getByPlaceholderText('search.placeholder.string')
    await user.type(queryInput, 'invoice{Enter}')

    expect(mockPush).toHaveBeenCalledWith('/en/u/0/INBOX')
  })

  it('leaves the URL alone when submitting a search with no page param', async () => {
    mockUseSearchParams.mockReturnValue(new URLSearchParams())
    const user = userEvent.setup()
    render(<MailsSearch />)

    const queryInput = screen.getByPlaceholderText('search.placeholder.string')
    await user.type(queryInput, 'invoice{Enter}')

    expect(mockPush).not.toHaveBeenCalled()
  })

  it('carries the typed query over to a newly selected scope instead of losing it', async () => {
    const user = userEvent.setup()
    render(<MailsSearch />)

    const queryInput = screen.getByPlaceholderText('search.placeholder.string')
    await user.type(queryInput, 'invoice')
    expect(queryInput).toHaveValue('invoice')

    // Add "to" then drop the default "subject"/"sender" scopes: the typed
    // value should follow the query box to the "to" field rather than
    // disappearing.
    await user.click(
      screen.getByRole('checkbox', { name: 'search.to_or_cc.string' })
    )
    await user.click(screen.getByRole('checkbox', { name: 'subject.string' }))
    await user.click(
      screen.getByRole('checkbox', { name: 'search.scope.sender.string' })
    )

    expect(queryInput).toHaveValue('invoice')
  })

  it('does not allow deselecting the last remaining scope', async () => {
    const user = userEvent.setup()
    render(<MailsSearch />)

    // Default is subject+sender: drop sender, then try to also drop subject.
    await user.click(
      screen.getByRole('checkbox', { name: 'search.scope.sender.string' })
    )
    await user.click(screen.getByRole('checkbox', { name: 'subject.string' }))

    expect(
      screen.getByRole('checkbox', { name: 'subject.string' })
    ).toBeChecked()
  })

  it('switches to the advanced query bar (hiding the field-scope selector) once a recognized operator is typed, and applies the search on Enter', async () => {
    const user = userEvent.setup()
    render(<MailsSearch />)

    const queryInput = screen.getByPlaceholderText('search.placeholder.string')
    await user.type(queryInput, 'to:jane')

    // The criterion became a chip, still being typed in its value.
    expect(advancedQuery()).toBe('to:jane')
    expect(
      screen.getByRole('textbox', { name: 'search.token.value.string' })
    ).toHaveFocus()
    expect(
      screen.queryByTestId('field-scope-multiselect')
    ).not.toBeInTheDocument()
    expect(
      screen.getByText('search.advanced_bar_label.string')
    ).toBeInTheDocument()

    await user.keyboard('{Enter}')

    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          accountId: '0',
          params: expect.objectContaining({ to: ['jane'] }),
          folder: 'INBOX',
        }),
      })
    )
  })

  it('switches to the advanced query bar on a key typed as shown, a space after its colon', async () => {
    const user = userEvent.setup()
    render(<MailsSearch />)

    const queryInput = screen.getByPlaceholderText('search.placeholder.string')
    await user.type(queryInput, 'search.token.label.string: tutu')

    expect(screen.getByTestId('search-token-chip')).toHaveTextContent(
      'search.token.label.string'
    )
    expect(
      screen.getByRole('textbox', { name: 'search.token.value.string' })
    ).toHaveValue('tutu')
    expect(advancedQuery()).toBe('label:tutu')
  })

  it('switches the top bar to the advanced query bar after submitting the advanced search modal', async () => {
    const user = userEvent.setup()
    render(<MailsSearch />)

    await user.click(
      screen.getByRole('button', { name: 'search.advanced.string' })
    )
    await user.click(
      screen.getByRole('button', { name: 'search.confirm.string' })
    )

    expect(
      screen.queryByRole('button', { name: 'search.confirm.string' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByTestId('field-scope-multiselect')
    ).not.toBeInTheDocument()
    expect(screen.getByTestId('search-token-bar')).toBeInTheDocument()
    expect(
      screen.getByText('search.advanced_bar_label.string')
    ).toBeInTheDocument()
  })

  it('shows the advanced query bar, formatted as key:value tokens, for an active search the simple bar cannot represent', () => {
    mockMailSearchState.isActive = true
    mockMailSearchState.accountId = '0'
    mockMailSearchState.params = {
      subject: 'invoice',
      bcc: ['jane@example.com'],
    }

    render(<MailsSearch />)

    expect(advancedQuery()).toBe('subject:invoice bcc:jane@example.com')
    expect(
      screen.queryByTestId('field-scope-multiselect')
    ).not.toBeInTheDocument()
    expect(
      screen.getByText('search.advanced_bar_label.string')
    ).toBeInTheDocument()
  })

  it('does not prefill the advanced modal with a search that came from the simple bar', async () => {
    // Regression test: typing "tutu" in the simple bar (default "subject or
    // sender" scope) produces a search with subject/from both set to "tutu",
    // scoped to the current folder. Opening the advanced modal afterwards
    // must not carry those simple-bar values into its fields.
    const user = userEvent.setup()
    mockMailSearchState.isActive = true
    mockMailSearchState.accountId = '0'
    mockMailSearchState.params = {
      subject: 'tutu',
      from: ['tutu'],
      operator: 'OR',
      folders: ['INBOX'],
    }

    render(<MailsSearch />)
    await user.click(
      screen.getByRole('button', { name: 'search.advanced.string' })
    )

    // The advanced modal's own "folder" field should stay at its default
    // (inbox), not the simple bar's current-folder scope.
    expect(screen.getByTestId('search-folders')).toHaveTextContent('INBOX')
  })

  describe('keyboard shortcut hint', () => {
    const originalMatchMedia = window.matchMedia
    const mockPointer = (hasMouse: boolean) => {
      window.matchMedia = ((query: string) => ({
        matches: hasMouse && query.includes('pointer: fine'),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      })) as unknown as typeof window.matchMedia
    }
    const input = () => screen.getByPlaceholderText('search.placeholder.string')

    afterEach(() => {
      window.matchMedia = originalMatchMedia
    })

    it('explains the shortcut on hover, until the field has the focus', async () => {
      mockPointer(true)
      const user = userEvent.setup()
      render(<MailsSearch />)
      expect(screen.getByText('/')).toBeInTheDocument()

      await user.hover(input())
      expect(await screen.findByRole('tooltip')).toHaveTextContent(
        'search.shortcut.string'
      )

      await user.keyboard('/')
      expect(input()).toHaveFocus()
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    it('does not open the tooltip when the field takes the focus', async () => {
      mockPointer(true)
      const user = userEvent.setup()
      render(<MailsSearch />)
      await user.tab()
      expect(input()).toHaveFocus()
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    it('shows neither the key nor the tooltip without a mouse (phone, tablet)', async () => {
      mockPointer(false)
      const user = userEvent.setup()
      render(<MailsSearch />)
      expect(screen.queryByText('/')).not.toBeInTheDocument()

      await user.hover(input())
      await new Promise((resolve) => setTimeout(resolve, 900))
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })
  })

  describe('advanced search route', () => {
    it('navigates to the /advanced-search route, dispatching with folder "advanced-search", when confirming the modal', async () => {
      const user = userEvent.setup()
      render(<MailsSearch />)

      await user.click(
        screen.getByRole('button', { name: 'search.advanced.string' })
      )
      await user.click(
        screen.getByRole('button', { name: 'search.confirm.string' })
      )

      // The modal's own fields (SearchMoreOptions) are mocked out above, so
      // this submits the default values — enough to check the URL and
      // dispatch target the advanced-search route; param encoding itself is
      // covered by buildAdvancedSearchPath's own unit tests. The default
      // folder scope is now the inbox, hence the `folder=INBOX` query param.
      expect(mockPush).toHaveBeenCalledWith('/u/0/advanced-search?folder=INBOX')
      expect(mockDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({
            accountId: '0',
            folder: 'advanced-search',
          }),
        })
      )
    })

    it('returns to the inbox when clearing a search from the advanced-search route', async () => {
      mockUseParams.mockReturnValue({ account: '0', folder: 'advanced-search' })
      mockMailSearchState.isActive = true
      mockMailSearchState.accountId = '0'
      mockMailSearchState.params = { from: ['jane'] }
      const user = userEvent.setup()
      render(<MailsSearch />)

      const clearButton = screen.getByRole('button', {
        name: 'search.clear.string',
      })
      await user.click(clearButton)

      expect(mockPush).toHaveBeenCalledWith('/u/0/INBOX')
    })

    it('does not navigate when clearing a search from a regular folder', async () => {
      mockMailSearchState.isActive = true
      mockMailSearchState.accountId = '0'
      mockMailSearchState.params = { text: 'invoice' }
      const user = userEvent.setup()
      render(<MailsSearch />)

      const clearButton = screen.getByRole('button', {
        name: 'search.clear.string',
      })
      await user.click(clearButton)

      expect(mockPush).not.toHaveBeenCalled()
    })

    it('regression: editing a simple-bar-compatible search from a fresh mount on /advanced-search keeps the real folder scope', async () => {
      // A single-criterion advanced search with operator OR is judged
      // "simple-bar compatible" (isSimpleBarCompatible never looks at
      // folders), so reloading/opening /advanced-search?... for one shows
      // the simple bar prefilled, while currentFolderPath is the pseudo
      // segment 'advanced-search' — that pseudo segment must never be sent
      // as the folder to search.
      mockUseParams.mockReturnValue({ account: '0', folder: 'advanced-search' })
      mockMailSearchState.isActive = true
      mockMailSearchState.accountId = '0'
      mockMailSearchState.params = {
        subject: 'invoice',
        operator: 'OR',
        folders: ['all'],
      }
      const user = userEvent.setup()
      render(<MailsSearch />)

      const queryInput = screen.getByPlaceholderText(
        'search.placeholder.string'
      )
      expect(queryInput).toHaveValue('invoice')
      await user.type(queryInput, ' urgent{Enter}')

      const [{ payload }] = mockDispatch.mock.calls.at(-1)!
      expect(payload.params.folders).toEqual(['all'])
      expect(mockPush).toHaveBeenCalledWith(
        '/u/0/advanced-search?subject=invoice+urgent&operator=OR'
      )
    })

    it('regression: preserves a specific real folder scope (not "all") when editing from a fresh mount on /advanced-search', async () => {
      mockUseParams.mockReturnValue({ account: '0', folder: 'advanced-search' })
      mockMailSearchState.isActive = true
      mockMailSearchState.accountId = '0'
      mockMailSearchState.params = {
        subject: 'invoice',
        operator: 'OR',
        folders: ['INBOX/Work'],
      }
      const user = userEvent.setup()
      render(<MailsSearch />)

      const queryInput = screen.getByPlaceholderText(
        'search.placeholder.string'
      )
      await user.type(queryInput, '{Enter}')

      const [{ payload }] = mockDispatch.mock.calls.at(-1)!
      expect(payload.params.folders).toEqual(['INBOX/Work'])
    })

    it('does not push an advanced-search URL when editing the simple bar on a regular folder', async () => {
      const user = userEvent.setup()
      render(<MailsSearch />)

      const queryInput = screen.getByPlaceholderText(
        'search.placeholder.string'
      )
      await user.type(queryInput, 'invoice{Enter}')

      expect(mockPush).not.toHaveBeenCalledWith(
        expect.stringContaining('advanced-search')
      )
    })

    it('follows the labels checked one after the other in the sidebar', () => {
      // Each sidebar click pushes a new advanced-search URL, synced into the
      // active search while it stays active: the bar must show every label.
      mockUseParams.mockReturnValue({ account: '0', folder: 'advanced-search' })
      mockMailSearchState.isActive = true
      mockMailSearchState.accountId = '0'
      mockMailSearchState.params = { labels: ['Work'] }
      const { rerender } = render(<MailsSearch />)
      expect(advancedQuery()).toBe('label:Work')

      mockMailSearchState.params = {
        labels: ['Work', 'Perso'],
      }
      rerender(<MailsSearch />)
      expect(advancedQuery()).toBe('label:Work label:Perso')
      expect(screen.getAllByTestId('search-token-chip')).toHaveLength(2)

      mockMailSearchState.params = { labels: ['Perso'] }
      rerender(<MailsSearch />)
      expect(advancedQuery()).toBe('label:Perso')
    })

    it('shows a built-in label by its translation and searches its keyword', async () => {
      mockUseParams.mockReturnValue({ account: '0', folder: 'advanced-search' })
      mockMailSearchState.isActive = true
      mockMailSearchState.accountId = '0'
      mockMailSearchState.params = { labels: ['$label2'] }
      const user = userEvent.setup()
      render(<MailsSearch />)
      expect(advancedQuery()).toBe('label:Travail')
      expect(
        screen.getByRole('textbox', { name: 'search.token.value.string' })
      ).toHaveValue('Travail')

      // Typed by its shown name (any case) or by its keyword: same label.
      await clearAdvancedBar(user)
      await user.type(
        advancedText(),
        'label:travail label:$label2 label:Perso{Enter}'
      )
      const [{ payload }] = mockDispatch.mock.calls.at(-1)!
      expect(payload.params.labels).toEqual(['$label2', '$label2', 'Perso'])
    })
  })

  describe('quick filters', () => {
    it.each([
      ['read', 'is:read'],
      ['unread', 'is:unread'],
      ['flagged', 'is:flagged'],
      ['attachments', 'has:attachment'],
    ])('shows the %s filter as "%s" in the bar', (filter, text) => {
      mockUseSearchParams.mockReturnValue(
        new URLSearchParams(`filter=${filter}`)
      )
      render(<MailsSearch />)
      expect(advancedQuery()).toBe(text)
      expect(
        screen.getByRole('button', { name: 'search.clear.string' })
      ).toBeInTheDocument()
    })

    it('shows the chosen labels next to the status filter', () => {
      mockUseSearchParams.mockReturnValue(
        new URLSearchParams('filter=unread&label=Work&label=To do')
      )
      render(<MailsSearch />)
      expect(advancedQuery()).toBe('is:unread label:Work label:"To do"')
    })

    it('follows the quick filter buttons', () => {
      mockUseSearchParams.mockReturnValue(new URLSearchParams('filter=read'))
      const { rerender } = render(<MailsSearch />)
      expect(advancedQuery()).toBe('is:read')

      mockUseSearchParams.mockReturnValue(new URLSearchParams())
      rerender(<MailsSearch />)
      expect(
        screen.getByPlaceholderText('search.placeholder.string')
      ).toHaveValue('')
      expect(screen.getByTestId('field-scope-multiselect')).toBeInTheDocument()
    })

    describe('during an active search', () => {
      const activateSearch = (
        params: NonNullable<typeof mockMailSearchState.params>
      ) => {
        mockMailSearchState.isActive = true
        mockMailSearchState.accountId = '0'
        mockMailSearchState.params = params
      }

      it('adds the quick filters to the search shown in the bar', () => {
        mockUseSearchParams.mockReturnValue(
          new URLSearchParams('filter=read&label=Work')
        )
        activateSearch({ subject: 'invoice', bcc: ['jane'] })
        render(<MailsSearch />)
        expect(advancedQuery()).toBe(
          'subject:invoice bcc:jane is:read label:Work'
        )
      })

      it('follows the quick filter buttons', () => {
        activateSearch({ subject: 'invoice', bcc: ['jane'] })
        const { rerender } = render(<MailsSearch />)
        expect(advancedQuery()).toBe('subject:invoice bcc:jane')

        mockUseSearchParams.mockReturnValue(new URLSearchParams('label=Work'))
        rerender(<MailsSearch />)
        expect(advancedQuery()).toBe('subject:invoice bcc:jane label:Work')

        mockUseSearchParams.mockReturnValue(new URLSearchParams())
        rerender(<MailsSearch />)
        expect(advancedQuery()).toBe('subject:invoice bcc:jane')
      })

      it('switches an OR simple-bar search to a match:all advanced one for a status filter', () => {
        activateSearch({ subject: 'tutu', from: ['tutu'], operator: 'OR' })
        mockUseSearchParams.mockReturnValue(
          new URLSearchParams('filter=unread')
        )
        render(<MailsSearch />)
        expect(advancedQuery()).toBe('subject:tutu from:tutu is:unread')
      })

      it('switches an OR simple-bar search to a match:all advanced one for a label', () => {
        activateSearch({ subject: 'tutu', from: ['tutu'], operator: 'OR' })
        mockUseSearchParams.mockReturnValue(new URLSearchParams('label=Work'))
        render(<MailsSearch />)
        expect(advancedQuery()).toBe('subject:tutu from:tutu label:Work')
      })

      it('submits the shown search and removes the quick filters from the URL', async () => {
        mockUseSearchParams.mockReturnValue(
          new URLSearchParams('filter=read&label=Work&sort=t_asc')
        )
        activateSearch({ subject: 'invoice', bcc: ['jane'] })
        const user = userEvent.setup()
        render(<MailsSearch />)

        await user.type(advancedText(), '{Enter}')

        expect(mockDispatch).toHaveBeenCalledWith(
          expect.objectContaining({
            payload: expect.objectContaining({
              params: expect.objectContaining({
                subject: 'invoice',
                is_read: true,
                labels: ['Work'],
              }),
            }),
          })
        )
        expect(mockPush).toHaveBeenCalledWith('/en/u/0/INBOX?sort=t_asc')
      })

      it('pushes the new search URL, without the quick filters, on the advanced-search route', async () => {
        mockUseParams.mockReturnValue({
          account: '0',
          folder: 'advanced-search',
        })
        mockUseSearchParams.mockReturnValue(
          new URLSearchParams('subject=invoice&folder=INBOX&label=Work')
        )
        activateSearch({ subject: 'invoice', folders: ['INBOX'] })
        const user = userEvent.setup()
        render(<MailsSearch />)

        expect(advancedQuery()).toBe('subject:invoice in:INBOX label:Work')
        await user.type(advancedText(), '{Enter}')

        expect(mockPush).toHaveBeenCalledWith(
          '/u/0/advanced-search?subject=invoice&folder=INBOX&labels=Work'
        )
      })

      it('removes the quick filters shown in the bar with the clear button', async () => {
        mockUseSearchParams.mockReturnValue(
          new URLSearchParams('filter=read&sort=t_asc')
        )
        activateSearch({ subject: 'invoice', bcc: ['jane'] })
        const user = userEvent.setup()
        render(<MailsSearch />)

        await user.click(
          screen.getByRole('button', { name: 'search.clear.string' })
        )

        expect(mockDispatch).toHaveBeenCalledWith(clearMailSearch())
        expect(mockPush).toHaveBeenCalledWith('/en/u/0/INBOX?sort=t_asc')
      })
    })

    it('removes the quick filters from the URL with the clear button', async () => {
      mockUseSearchParams.mockReturnValue(
        new URLSearchParams('filter=read&label=Work&sort=t_asc&page=2')
      )
      const user = userEvent.setup()
      render(<MailsSearch />)

      await user.click(
        screen.getByRole('button', { name: 'search.clear.string' })
      )

      expect(mockPush).toHaveBeenCalledWith('/en/u/0/INBOX?sort=t_asc')
    })

    it('updates the quick filters when the edited query only holds quick filters', async () => {
      mockUseSearchParams.mockReturnValue(new URLSearchParams('filter=read'))
      const user = userEvent.setup()
      render(<MailsSearch />)

      await clearAdvancedBar(user)
      await user.type(advancedText(), 'is:unread label:Work{Enter}')

      expect(mockPush).toHaveBeenCalledWith(
        '/en/u/0/INBOX?filter=unread&label=Work'
      )
      expect(mockDispatch).not.toHaveBeenCalled()
    })

    it('turns the query into a search, without the quick filters, once other criteria are added', async () => {
      mockUseSearchParams.mockReturnValue(
        new URLSearchParams('filter=read&sort=t_asc')
      )
      const user = userEvent.setup()
      render(<MailsSearch />)

      await user.type(advancedText(), ' from:jane{Enter}')

      expect(mockDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({
            params: expect.objectContaining({
              is_read: true,
              from: ['jane'],
              folders: ['INBOX'],
            }),
          }),
        })
      )
      expect(mockPush).toHaveBeenCalledWith('/en/u/0/INBOX?sort=t_asc')
    })
  })
})
