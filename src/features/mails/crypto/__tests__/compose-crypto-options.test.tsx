import { render, screen } from '@testing-library/react'
import ComposeCryptoOptions from '../components/compose-crypto-options'
import type {
  MailCryptoOptions,
  MailCryptoProtocol,
  MailKey,
} from '../crypto-types'

const dispatch = jest.fn()
let ownKeys: Partial<MailKey>[] = []
let ownKeysError = false
let lookup: Record<string, boolean> | undefined
const lookupArgs: { skip?: boolean }[] = []

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => (key: string) => key),
}))
let profile = { smimeEnabled: true, pgpEnabled: true }
jest.mock('@/features/user-profile', () => ({
  useProfile: () => profile,
}))
jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: () => dispatch,
}))
jest.mock('../crypto-api', () => ({
  useGetOwnMailKeysQuery: (_accountId: string, options: { skip?: boolean }) =>
    options.skip
      ? {}
      : ownKeysError
        ? { currentData: undefined, isError: true }
        : { currentData: { data: ownKeys } },
  useLookupMailKeysQuery: (_args: unknown, options: { skip?: boolean }) => {
    lookupArgs.push(options)
    return { currentData: lookup ? { data: lookup } : undefined }
  },
}))

function key(
  protocol: MailCryptoProtocol,
  emails = ['alice@example.org'],
  canEncrypt = true
): Partial<MailKey> {
  return {
    protocol,
    email: emails[0],
    emails,
    metadata: { can_encrypt: canEncrypt },
  }
}

function renderWith(
  crypto: MailCryptoOptions | null,
  {
    recipients = [] as string[],
    fromEmail = 'alice@example.org',
    encryptSetByUser = false,
    onPendingChange = undefined as ((pending: boolean) => void) | undefined,
  } = {}
) {
  return render(
    <ComposeCryptoOptions
      draftId="d1"
      accountId="0"
      fromEmail={fromEmail}
      crypto={crypto}
      encryptSetByUser={encryptSetByUser}
      recipients={recipients}
      onPendingChange={onPendingChange}
    />
  )
}

const encryptDispatched = (encrypt: boolean) =>
  dispatch.mock.calls.some(
    ([action]) => action.payload?.crypto?.encrypt === encrypt
  )

beforeEach(() => {
  dispatch.mockClear()
  ownKeys = []
  ownKeysError = false
  profile ={ smimeEnabled: true, pgpEnabled: true }
  lookup = undefined
  lookupArgs.length = 0
})

describe('ComposeCryptoOptions', () => {
  it('shows nothing when the account has no key', () => {
    renderWith(null)
    expect(
      screen.queryByTestId('compose-crypto-options')
    ).not.toBeInTheDocument()
  })

  it('shows nothing when the From address has no key', () => {
    ownKeys = [key('smime', ['alice@example.org'])]
    renderWith(null, { fromEmail: 'alias@example.org' })
    expect(
      screen.queryByTestId('compose-crypto-options')
    ).not.toBeInTheDocument()
  })

  it('asks to keep one protocol when the sender has both', () => {
    ownKeys = [key('smime'), key('pgp')]
    renderWith(null)
    expect(screen.getByText('compose_mixed_keys.string')).toBeInTheDocument()
  })

  it('shows the account protocol only once Sign or Encrypt is checked', () => {
    ownKeys = [key('pgp')]
    renderWith(null)
    expect(
      screen.queryByTestId('compose-crypto-protocol')
    ).not.toBeInTheDocument()
    screen.getByLabelText('compose_sign.string').click()
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: { draftId: 'd1', crypto: { sign: true, protocol: 'pgp' } },
      })
    )
  })

  it('labels a signed draft with the account protocol', () => {
    ownKeys = [key('pgp')]
    renderWith({ protocol: 'pgp', sign: true, encrypt: false })
    expect(screen.getByTestId('compose-crypto-protocol')).toHaveTextContent(
      'OpenPGP'
    )
  })

  it('aligns a draft on the account protocol', () => {
    ownKeys = [key('smime')]
    renderWith({ protocol: 'pgp', sign: true, encrypt: false })
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: { draftId: 'd1', crypto: { protocol: 'smime' } },
      })
    )
  })

  it('ticks Encrypt when every recipient has a key', () => {
    ownKeys = [key('smime')]
    lookup = { 'bob@example.org': true, 'carol@example.org': true }
    renderWith(null, { recipients: ['bob@example.org', 'carol@example.org'] })
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: {
          draftId: 'd1',
          crypto: { protocol: 'smime', encrypt: true },
        },
      })
    )
  })

  it('unticks Encrypt when a recipient has no key', () => {
    ownKeys = [key('smime')]
    lookup = { 'bob@example.org': true, 'x@external.net': false }
    renderWith(
      { protocol: 'smime', sign: false, encrypt: true },
      { recipients: ['bob@example.org', 'x@external.net'] }
    )
    expect(encryptDispatched(false)).toBe(true)
  })

  it('keeps the choice of the user', () => {
    ownKeys = [key('smime')]
    lookup = { 'bob@example.org': true }
    renderWith(
      { protocol: 'smime', sign: false, encrypt: false },
      { recipients: ['bob@example.org'], encryptSetByUser: true }
    )
    expect(encryptDispatched(true)).toBe(false)
  })

  it('records that the user set Encrypt', () => {
    ownKeys = [key('smime')]
    renderWith({ protocol: 'smime', sign: false, encrypt: false })
    screen.getByLabelText('compose_encrypt.string').click()
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: {
          draftId: 'd1',
          crypto: { encrypt: true, protocol: 'smime' },
          encryptSetByUser: true,
        },
      })
    )
  })

  it('waits for the lookup before changing Encrypt', () => {
    ownKeys = [key('smime')]
    renderWith(
      { protocol: 'smime', sign: false, encrypt: true },
      { recipients: ['bob@example.org'] }
    )
    expect(dispatch).not.toHaveBeenCalled()
  })

  it('offers no Encrypt when the sender key can not encrypt', () => {
    ownKeys = [key('smime', ['alice@example.org'], false)]
    renderWith(null, { recipients: ['bob@example.org'] })
    expect(screen.getByLabelText('compose_sign.string')).toBeInTheDocument()
    expect(
      screen.queryByLabelText('compose_encrypt.string')
    ).not.toBeInTheDocument()
    expect(lookupArgs.every((options) => options.skip)).toBe(true)
  })

  it('drops an Encrypt set by the user once the sender key can not encrypt', () => {
    ownKeys = [key('smime', ['alice@example.org'], false)]
    renderWith(
      { protocol: 'smime', sign: true, encrypt: true },
      { encryptSetByUser: true }
    )
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: { draftId: 'd1', crypto: { encrypt: false } },
      })
    )
  })

  it('drops Sign and Encrypt when the keys fail to load', () => {
    ownKeysError = true
    renderWith(
      { protocol: 'smime', sign: true, encrypt: true },
      { encryptSetByUser: true }
    )
    expect(
      screen.queryByTestId('compose-crypto-options')
    ).not.toBeInTheDocument()
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: { draftId: 'd1', crypto: { sign: false, encrypt: false } },
      })
    )
  })

  it('holds the send while the keys of new recipients are checked', () => {
    ownKeys = [key('smime')]
    const onPendingChange = jest.fn()
    renderWith(
      { protocol: 'smime', sign: false, encrypt: true },
      { recipients: ['bob@example.org'], onPendingChange }
    )
    expect(onPendingChange).toHaveBeenLastCalledWith(true)
    expect(screen.getByTestId('compose-crypto-checking')).toBeInTheDocument()
  })

  it('releases the send once the lookup answers', () => {
    ownKeys = [key('smime')]
    lookup = { 'bob@example.org': true }
    const onPendingChange = jest.fn()
    renderWith(
      { protocol: 'smime', sign: false, encrypt: true },
      { recipients: ['bob@example.org'], onPendingChange }
    )
    expect(onPendingChange).toHaveBeenLastCalledWith(false)
    expect(
      screen.queryByTestId('compose-crypto-checking')
    ).not.toBeInTheDocument()
  })

  it('does not hold a send that is not encrypted', () => {
    ownKeys = [key('smime')]
    const onPendingChange = jest.fn()
    renderWith(
      { protocol: 'smime', sign: true, encrypt: false },
      { recipients: ['bob@example.org'], encryptSetByUser: true, onPendingChange }
    )
    expect(onPendingChange).not.toHaveBeenCalledWith(true)
  })

  it('releases the send when it unmounts', () => {
    ownKeys = [key('smime')]
    const onPendingChange = jest.fn()
    const { unmount } = renderWith(
      { protocol: 'smime', sign: false, encrypt: true },
      { recipients: ['bob@example.org'], onPendingChange }
    )
    unmount()
    expect(onPendingChange).toHaveBeenLastCalledWith(false)
  })

  it('drops Sign and Encrypt when both protocols are disabled', () => {
    profile = { smimeEnabled: false, pgpEnabled: false }
    renderWith(
      { protocol: 'smime', sign: true, encrypt: true },
      { encryptSetByUser: true }
    )
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: { draftId: 'd1', crypto: { sign: false, encrypt: false } },
      })
    )
  })
})
