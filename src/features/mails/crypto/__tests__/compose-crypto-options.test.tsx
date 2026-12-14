import { render, screen } from '@testing-library/react'
import ComposeCryptoOptions from '../components/compose-crypto-options'
import type { MailCryptoOptions, MailCryptoProtocol } from '../crypto-types'

const dispatch = jest.fn()
let ownKeys: { protocol: MailCryptoProtocol }[] = []

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => (key: string) => key),
}))
jest.mock('@/features/user-profile', () => ({
  useProfile: () => ({ smimeEnabled: true, pgpEnabled: true }),
}))
jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: () => dispatch,
}))
jest.mock('../crypto-api', () => ({
  useGetOwnMailKeysQuery: () => ({ data: { data: ownKeys } }),
  useLookupMailKeysQuery: () => ({ data: undefined }),
}))

function renderWith(crypto: MailCryptoOptions | null) {
  render(
    <ComposeCryptoOptions
      draftId="d1"
      accountId="0"
      crypto={crypto}
      recipients={[]}
      hasBcc={false}
    />
  )
}

beforeEach(() => {
  dispatch.mockClear()
  ownKeys = []
})

describe('ComposeCryptoOptions', () => {
  it('shows nothing when the account has no key', () => {
    renderWith(null)
    expect(
      screen.queryByTestId('compose-crypto-options')
    ).not.toBeInTheDocument()
  })

  it('asks to keep one protocol when the account has both', () => {
    ownKeys = [{ protocol: 'smime' }, { protocol: 'pgp' }]
    renderWith(null)
    expect(screen.getByText('compose_mixed_keys.string')).toBeInTheDocument()
  })

  it('shows the account protocol only once Sign or Encrypt is checked', () => {
    ownKeys = [{ protocol: 'pgp' }]
    renderWith(null)
    expect(
      screen.queryByTestId('compose-crypto-protocol')
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    screen.getByLabelText('compose_sign.string').click()
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: { draftId: 'd1', crypto: { sign: true, protocol: 'pgp' } },
      })
    )
  })

  it('labels a signed draft with the account protocol', () => {
    ownKeys = [{ protocol: 'pgp' }]
    renderWith({ protocol: 'pgp', sign: true, encrypt: false })
    expect(screen.getByTestId('compose-crypto-protocol')).toHaveTextContent(
      'OpenPGP'
    )
  })

  it('aligns a draft on the account protocol', () => {
    ownKeys = [{ protocol: 'smime' }]
    renderWith({ protocol: 'pgp', sign: true, encrypt: false })
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: { draftId: 'd1', crypto: { protocol: 'smime' } },
      })
    )
  })
})
