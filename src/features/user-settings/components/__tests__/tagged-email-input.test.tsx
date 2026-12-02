import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TaggedEmailInput from '../tagged-email-input'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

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

describe('TaggedEmailInput', () => {
  const defaultProps = {
    translationNamespace: 'US_MAIL_FORWARD',
    tags: [] as { id: string; value: string }[],
    remove: jest.fn(),
    handleAdd: jest.fn(),
    name: 'emails',
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders input and existing tags', () => {
    render(
      <TaggedEmailInput
        {...defaultProps}
        tags={[
          { id: '1', value: 'a@example.com' },
          { id: '2', value: 'b@example.com' },
        ]}
      />
    )

    expect(screen.getByTestId('tagged-email-input')).toBeInTheDocument()
    expect(screen.getByTestId('email-tag-0')).toHaveTextContent('a@example.com')
    expect(screen.getByTestId('email-tag-1')).toHaveTextContent('b@example.com')
    expect(screen.getByTestId('email-input-field')).toBeInTheDocument()
  })

  it('adds a valid email on Enter', async () => {
    const user = userEvent.setup()
    const handleAdd = jest.fn()

    render(<TaggedEmailInput {...defaultProps} handleAdd={handleAdd} />)

    await user.type(screen.getByTestId('email-input-field'), 'new@example.com')
    await user.keyboard('{Enter}')

    expect(handleAdd).toHaveBeenCalledWith('new@example.com')
    expect(screen.getByTestId('email-input-field')).toHaveValue('')
  })

  it.each([',', ';'])('adds the whole email on "%s"', async (separator) => {
    const user = userEvent.setup()
    const handleAdd = jest.fn()

    render(<TaggedEmailInput {...defaultProps} handleAdd={handleAdd} />)

    const input = screen.getByTestId('email-input-field')
    await user.type(input, `new@example.com${separator}`)

    expect(handleAdd).toHaveBeenCalledTimes(1)
    expect(handleAdd).toHaveBeenCalledWith('new@example.com')
    expect(input).toHaveValue('')
  })

  it.each([',', ';'])(
    'does not add an invalid email on "%s"',
    async (separator) => {
      const user = userEvent.setup()
      const handleAdd = jest.fn()

      render(<TaggedEmailInput {...defaultProps} handleAdd={handleAdd} />)

      const input = screen.getByTestId('email-input-field')
      await user.type(input, `not-an-email${separator}`)

      expect(handleAdd).not.toHaveBeenCalled()
      expect(input).toHaveValue('not-an-email')
      expect(
        screen.getByText('errors.email.invalid.string')
      ).toBeInTheDocument()
    }
  )

  it('keeps the email in the input when handleAdd rejects it', async () => {
    const user = userEvent.setup()
    const handleAdd = jest.fn(() => false)

    render(<TaggedEmailInput {...defaultProps} handleAdd={handleAdd} />)

    const input = screen.getByTestId('email-input-field')
    await user.type(input, 'kept@example.com')
    await user.keyboard('{Enter}')

    expect(handleAdd).toHaveBeenCalledWith('kept@example.com')
    expect(input).toHaveValue('kept@example.com')
  })

  it('stops adding pasted emails at maxTags and keeps the rest in the input', async () => {
    const user = userEvent.setup()
    const handleAdd = jest.fn()

    render(
      <TaggedEmailInput
        {...defaultProps}
        handleAdd={handleAdd}
        maxTags={3}
        tags={[{ id: '1', value: 'a@example.com' }]}
      />
    )

    const input = screen.getByTestId('email-input-field')
    await user.click(input)
    await user.paste('b@example.com, c@example.com, d@example.com')

    expect(handleAdd).toHaveBeenCalledTimes(2)
    expect(handleAdd).toHaveBeenNthCalledWith(1, 'b@example.com')
    expect(handleAdd).toHaveBeenNthCalledWith(2, 'c@example.com')
    expect(input).toHaveValue('d@example.com')
  })

  it('adds an email only once when it is pasted twice', async () => {
    const user = userEvent.setup()
    const handleAdd = jest.fn()

    render(<TaggedEmailInput {...defaultProps} handleAdd={handleAdd} />)

    const input = screen.getByTestId('email-input-field')
    await user.click(input)
    await user.paste('b@example.com, B@example.com, c@example.com')

    expect(handleAdd).toHaveBeenCalledTimes(2)
    expect(handleAdd).toHaveBeenNthCalledWith(1, 'b@example.com')
    expect(handleAdd).toHaveBeenNthCalledWith(2, 'c@example.com')
    expect(input).toHaveValue('')
  })

  it('shows invalid email error for malformed input', async () => {
    const user = userEvent.setup()

    render(<TaggedEmailInput {...defaultProps} />)

    await user.type(screen.getByTestId('email-input-field'), 'not-an-email')
    await user.keyboard('{Enter}')

    expect(screen.getByText('errors.email.invalid.string')).toBeInTheDocument()
    expect(defaultProps.handleAdd).not.toHaveBeenCalled()
  })

  it.each([
    ['an incomplete address', 'jan', false],
    ['an address already added', 'a@example.com', false],
    ['an incomplete address, backwards', 'jan', true],
  ])('lets Tab leave the input on %s', async (_, text, shift) => {
    const user = userEvent.setup()
    const handleAdd = jest.fn()

    render(
      <>
        <TaggedEmailInput
          {...defaultProps}
          handleAdd={handleAdd}
          tags={[{ id: '1', value: 'a@example.com' }]}
        />
        <button type="button">next</button>
      </>
    )

    const input = screen.getByTestId('email-input-field')
    await user.type(input, text)
    await user.tab({ shift })

    expect(input).not.toHaveFocus()
    expect(input).toHaveValue(text)
    expect(handleAdd).not.toHaveBeenCalled()
  })

  it('adds a valid email on Tab and keeps the focus', async () => {
    const user = userEvent.setup()
    const handleAdd = jest.fn()

    render(<TaggedEmailInput {...defaultProps} handleAdd={handleAdd} />)

    const input = screen.getByTestId('email-input-field')
    await user.type(input, 'new@example.com')
    await user.tab()

    expect(handleAdd).toHaveBeenCalledTimes(1)
    expect(input).toHaveValue('')
    expect(input).toHaveFocus()
  })

  it.each([
    ['one email', 'b@example.com', 'b@example.com'],
    ['too many emails', 'b@example.com, c@example.com', 'c@example.com'],
  ])('reports the text left after pasting %s', async (_, pasted, left) => {
    const user = userEvent.setup()
    const onChange = jest.fn()

    render(
      <TaggedEmailInput
        {...defaultProps}
        onChange={onChange}
        maxTags={2}
        tags={[{ id: '1', value: 'a@example.com' }]}
      />
    )

    await user.click(screen.getByTestId('email-input-field'))
    await user.paste(pasted)

    expect(onChange).toHaveBeenLastCalledWith(left)
  })

  it.each([
    ['completes the typed text', 'jane', '@example.com', 'jane@example.com'],
    ['fills an empty input', '', 'jane@example.com', 'jane@example.com'],
    ['drops the separator', 'jane', '@example.com;\n', 'jane@example.com'],
    ['ignores lone separators', 'jane', ', ;', 'jane'],
  ])('%s when one email is pasted', async (_, typed, pasted, expected) => {
    const user = userEvent.setup()
    const onChange = jest.fn()

    render(<TaggedEmailInput {...defaultProps} onChange={onChange} />)

    const input = screen.getByTestId('email-input-field')
    await user.click(input)
    if (typed) await user.type(input, typed)
    await user.paste(pasted)

    expect(input).toHaveValue(expected)
    expect(onChange).toHaveBeenLastCalledWith(expected)
    expect(defaultProps.handleAdd).not.toHaveBeenCalled()
  })

  it('replaces the selected text when one email is pasted', async () => {
    const user = userEvent.setup()

    render(<TaggedEmailInput {...defaultProps} />)

    const input = screen.getByTestId<HTMLInputElement>('email-input-field')
    await user.type(input, 'old@example.com')
    await user.tripleClick(input)
    await user.paste('new@example.com')

    expect(input).toHaveValue('new@example.com')
  })

  it.each([
    ['typed text', 'jan', 10, 'jan'],
    ['a typed address', 'c@example.com', 10, 'c@example.com'],
    [
      'typed text before the emails over the limit',
      'jan',
      1,
      'jan, b@example.com',
    ],
    ['nothing when the typed address was pasted too', 'A@example.com', 10, ''],
  ])('keeps %s when several emails are pasted', async (_, typed, max, left) => {
    const user = userEvent.setup()
    const onChange = jest.fn()
    const handleAdd = jest.fn()

    render(
      <TaggedEmailInput
        {...defaultProps}
        onChange={onChange}
        handleAdd={handleAdd}
        maxTags={max}
      />
    )

    const input = screen.getByTestId('email-input-field')
    await user.type(input, typed)
    await user.paste('a@example.com, b@example.com')

    expect(handleAdd).toHaveBeenCalledTimes(Math.min(max, 2))
    expect(input).toHaveValue(left)
    expect(onChange).toHaveBeenLastCalledWith(left)
  })

  it('removes a tag when remove action is clicked', async () => {
    const user = userEvent.setup()
    const remove = jest.fn()

    render(
      <TaggedEmailInput
        {...defaultProps}
        remove={remove}
        tags={[{ id: '1', value: 'a@example.com' }]}
      />
    )

    await user.click(screen.getByRole('button', { name: 'Remove' }))

    expect(remove).toHaveBeenCalledWith(0)
  })

  it('shows max reached message when tag limit is hit', () => {
    render(
      <TaggedEmailInput
        {...defaultProps}
        maxTags={1}
        tags={[{ id: '1', value: 'a@example.com' }]}
      />
    )

    expect(screen.getByText('errors.max_reached.string')).toBeInTheDocument()
    expect(screen.getByRole('group')).toHaveAttribute(
      'data-max-reached',
      'true'
    )
  })

  it('adds valid email on blur', async () => {
    const user = userEvent.setup()
    const handleAdd = jest.fn()

    render(<TaggedEmailInput {...defaultProps} handleAdd={handleAdd} />)

    const input = screen.getByTestId('email-input-field')
    await user.type(input, 'blur@example.com')
    await user.tab()

    await waitFor(() =>
      expect(handleAdd).toHaveBeenCalledWith('blur@example.com')
    )
  })
})

describe('TaggedEmailInput without autocomplete', () => {
  it('stays a plain input', async () => {
    const user = userEvent.setup()
    render(
      <TaggedEmailInput
        translationNamespace="US_MAIL_NOTIFICATIONS"
        tags={[]}
        remove={jest.fn()}
        handleAdd={jest.fn()}
        name="emails"
      />
    )

    const input = screen.getByTestId('email-input-field')
    await user.type(input, 'a@example.com')

    expect(input).not.toHaveAttribute('role')
    expect(input).toHaveAttribute('autocomplete', 'email')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})
