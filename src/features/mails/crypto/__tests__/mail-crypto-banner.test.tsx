import { render, screen } from '@testing-library/react'
import MailCryptoBanner from '../components/mail-crypto-banner'
import type { MailCryptoInfo } from '../crypto-types'

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(
    () => (key: string, values?: Record<string, string>) =>
      values ? `${key} ${JSON.stringify(values)}` : key
  ),
}))

const base: MailCryptoInfo = {
  protocol: 'smime',
  encrypted: false,
  decrypted: null,
  decrypt_error: null,
  signed: false,
  signature: null,
}

describe('MailCryptoBanner', () => {
  it('renders nothing for a plain mail', () => {
    const { container } = render(<MailCryptoBanner crypto={null} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows a decrypted and validly signed mail', () => {
    render(
      <MailCryptoBanner
        crypto={{
          ...base,
          encrypted: true,
          decrypted: true,
          signed: true,
          signature: {
            status: 'valid',
            signer: { email: 'a@x.org', name: 'A', fingerprint: 'abcd' },
            signed_at: null,
            reason: null,
          },
        }}
      />
    )
    expect(screen.getByText(/detail_encrypted/)).toBeInTheDocument()
    expect(screen.getByText(/detail_signed/)).toHaveTextContent('status_valid')
    expect(screen.getByText(/detail_signer/)).toHaveTextContent('abcd')
  })

  it('shows why a mail could not be decrypted', () => {
    render(
      <MailCryptoBanner
        crypto={{ ...base, encrypted: true, decrypted: false, decrypt_error: 'no_key' }}
      />
    )
    expect(screen.getByText(/detail_decrypt_failed/)).toHaveTextContent('no_key')
  })
})
