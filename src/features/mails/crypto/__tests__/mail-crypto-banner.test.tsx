import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import MailCryptoBanner from '../components/mail-crypto-banner'
import type { MailCryptoInfo, MailSigner } from '../crypto-types'

const translate = Object.assign(
  (key: string, values?: Record<string, string>) =>
    values ? `${key} ${JSON.stringify(values)}` : key,
  { has: (key: string) => key !== 'attr_1.2.3.4.string' }
)
jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => translate),
}))

const signer: MailSigner = {
  protocol: 'smime',
  status: 'valid',
  signed_at: null,
  reason: null,
  certificate: {
    emails: ['a@x.org'],
    name: 'A',
    subject: [
      { name: 'country_name', oid: '2.5.4.6', value: 'FR' },
      { name: '1.2.3.4', oid: '1.2.3.4', value: 'custom' },
    ],
    issuer: [{ name: 'organization_name', oid: '2.5.4.10', value: 'Some CA' }],
    serial_number: '1f2e',
    not_before: '2026-01-01T00:00:00+00:00',
    not_after: '2028-01-01T00:00:00+00:00',
    fingerprint: 'abcd',
    key_algorithm: 'RSA-4096',
    user_ids: [],
    revoked: null,
  },
}
const useGetMailSignerQuery = jest.fn()
const downloadCertificate = jest.fn()
jest.mock('../crypto-api', () => ({
  useGetMailSignerQuery: (...args: unknown[]) => useGetMailSignerQuery(...args),
  useLazyDownloadMailSignerCertificateQuery: () => [
    downloadCertificate,
    { isFetching: false },
  ],
}))

const base: MailCryptoInfo = {
  protocol: 'smime',
  encrypted: false,
  decrypted: null,
  decrypt_error: null,
  signed: false,
  signature: null,
}

const validlySigned: MailCryptoInfo = {
  ...base,
  signed: true,
  signature: {
    status: 'valid',
    signer: { email: 'a@x.org', name: 'A', fingerprint: 'abcd' },
    signed_at: null,
    reason: null,
  },
}

const ids = { accountId: '0', folder: 'INBOX', mailId: '12' }

beforeEach(() => {
  useGetMailSignerQuery.mockReset()
  useGetMailSignerQuery.mockReturnValue({
    data: { data: signer },
    isLoading: false,
  })
  downloadCertificate.mockReset()
})

describe('MailCryptoBanner', () => {
  it('renders nothing for a plain mail', () => {
    const { container } = render(<MailCryptoBanner crypto={null} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows a signed mail, and fetches its signer only when expanded', () => {
    render(<MailCryptoBanner crypto={validlySigned} {...ids} />)
    expect(screen.getByText('detail_signed_ok.string')).toBeInTheDocument()
    expect(useGetMailSignerQuery).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'signer_show.string' }))
    expect(useGetMailSignerQuery).toHaveBeenCalledWith(ids)
    const details = screen.getByTestId('mail-signer-details')
    expect(details).toHaveTextContent('a@x.org')
    expect(details).toHaveTextContent('attr_country_name.string')
    expect(details).toHaveTextContent('FR')
    // Unknown attribute: its OID as label
    expect(details).toHaveTextContent('1.2.3.4custom')
    expect(details).toHaveTextContent('Some CA')
    expect(details).toHaveTextContent('signer_not_after.string')
    expect(details).toHaveTextContent('ABCD')
  })

  it('downloads the S/MIME signer certificate', async () => {
    const blob = new Blob(['pem'])
    downloadCertificate.mockResolvedValue({ data: blob })
    URL.createObjectURL = jest.fn(() => 'blob:cert')
    URL.revokeObjectURL = jest.fn()
    const click = jest
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined)
    render(<MailCryptoBanner crypto={validlySigned} {...ids} />)
    fireEvent.click(screen.getByRole('button', { name: 'signer_show.string' }))
    fireEvent.click(screen.getByRole('button', { name: /signer_download/ }))
    expect(downloadCertificate).toHaveBeenCalledWith(ids)
    await waitFor(() => expect(click).toHaveBeenCalled())
    expect(URL.createObjectURL).toHaveBeenCalledWith(blob)
    click.mockRestore()
  })

  it('shows a PGP signer: identities and grouped fingerprint, no expiry when none', () => {
    useGetMailSignerQuery.mockReturnValue({
      data: {
        data: {
          ...signer,
          protocol: 'pgp',
          certificate: {
            ...signer.certificate,
            subject: [],
            issuer: [],
            serial_number: null,
            not_before: null,
            not_after: null,
            key_algorithm: null,
            user_ids: ['A <a@x.org>'],
            revoked: false,
            fingerprint: '7bc75a30781778ecd44ab6e2a5298ccf470b01ba',
          },
        },
      },
      isLoading: false,
    })
    render(<MailCryptoBanner crypto={validlySigned} {...ids} />)
    fireEvent.click(screen.getByRole('button', { name: 'signer_show.string' }))
    const details = screen.getByTestId('mail-signer-details')
    expect(details).toHaveTextContent('A <a@x.org>')
    expect(details).toHaveTextContent(
      '7BC7 5A30 7817 78EC D44A B6E2 A529 8CCF 470B 01BA'
    )
    expect(details).not.toHaveTextContent('signer_not_after.string')
    expect(details).not.toHaveTextContent('signer_issuer.string')
    // A PGP signature does not hold the key: nothing to download
    expect(
      screen.queryByRole('button', { name: /signer_download/ })
    ).not.toBeInTheDocument()
  })

  it('can not expand without the mail identifiers', () => {
    render(<MailCryptoBanner crypto={validlySigned} />)
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('shows a signature problem and its reason', () => {
    render(
      <MailCryptoBanner
        crypto={{
          ...base,
          signed: true,
          signature: {
            status: 'invalid',
            signer: {},
            signed_at: null,
            reason: 'bad_signature',
          },
        }}
        {...ids}
      />
    )
    expect(screen.getByText(/detail_signed/)).toHaveTextContent(
      'status_invalid'
    )
    expect(screen.getByText(/detail_reason/)).toHaveTextContent('bad_signature')
    // No known certificate: nothing to expand
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('shows why a mail could not be decrypted', () => {
    render(
      <MailCryptoBanner
        crypto={{
          ...base,
          encrypted: true,
          decrypted: false,
          decrypt_error: 'no_key',
        }}
      />
    )
    expect(screen.getByText(/detail_decrypt_failed/)).toHaveTextContent(
      'no_key'
    )
  })
})
