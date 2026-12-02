import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MailKeysSettings from '../components/mail-keys-settings'
import { formatFingerprint, shortFingerprint } from '../components/mail-keys-table'
import type { MailKey } from '../crypto-types'

const ok = () => ({ unwrap: () => Promise.resolve({}) })
const addPgp = jest.fn(ok)
const importSmime = jest.fn(ok)
const importContact = jest.fn(ok)
const deleteOwn = jest.fn(ok)
let ownKeys: MailKey[] = []
let contactKeys: MailKey[] = []
let profile = { smimeEnabled: true, pgpEnabled: true }

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => (key: string) => key),
}))
jest.mock('sonner', () => ({ toast: { success: jest.fn(), error: jest.fn() } }))
jest.mock('@/features/user-profile', () => ({
  useProfile: () => ({
    ...profile,
    allMailboxes: [{ id: '0', name: 'Main', identities: [{ mail: 'me@example.org' }] }],
  }),
}))
jest.mock('../crypto-api', () => ({
  apiErrorMessage: (error: unknown) => String(error),
  useGetOwnMailKeysQuery: () => ({ data: { data: ownKeys } }),
  useGetContactMailKeysQuery: () => ({ data: { data: contactKeys } }),
  useAddPgpKeyMutation: () => [addPgp, { isLoading: false }],
  useImportSmimeKeyMutation: () => [importSmime, { isLoading: false }],
  useImportContactMailKeyMutation: () => [importContact, { isLoading: false }],
  useDeleteOwnMailKeyMutation: () => [deleteOwn, { isLoading: false }],
  useDeleteContactMailKeyMutation: () => [jest.fn(ok), { isLoading: false }],
  useLazyDownloadPublicMailKeyQuery: () => [jest.fn()],
}))

function key(protocol: MailKey['protocol'], hash = protocol): MailKey {
  return {
    hash,
    scope: 'own',
    source: 'generated',
    protocol,
    account_id: '0',
    email: 'me@example.org',
    emails: ['me@example.org'],
    fingerprint: '7bc75a30781778ecd44ab6e2a5298ccf470b01ba',
    expires_at: null,
    created_at: 0,
    metadata: {},
  }
}

beforeEach(() => {
  jest.clearAllMocks()
  ownKeys = []
  contactKeys = []
  profile = { smimeEnabled: true, pgpEnabled: true }
})

describe('fingerprint formatting', () => {
  it('groups and shortens a fingerprint', () => {
    const fp = '7bc75a30781778ecd44ab6e2a5298ccf470b01ba'
    expect(formatFingerprint(fp)).toBe('7BC7 5A30 7817 78EC D44A B6E2 A529 8CCF 470B 01BA')
    expect(shortFingerprint(fp)).toBe('7BC7 5A30 … 470B 01BA')
  })
})

describe('MailKeysSettings', () => {
  it('shows empty states for both lists', () => {
    render(<MailKeysSettings />)
    expect(screen.getByText('no_own_keys.string')).toBeInTheDocument()
    expect(screen.getByText('no_contact_keys.string')).toBeInTheDocument()
  })

  it('lists an own key with its protocol and short fingerprint', () => {
    ownKeys = [key('pgp')]
    render(<MailKeysSettings />)
    expect(screen.getByText('7BC7 5A30 … 470B 01BA')).toBeInTheDocument()
    expect(screen.getByText('account_protocol_used.string')).toBeInTheDocument()
    expect(screen.getByText('source_generated.string')).toBeInTheDocument()
  })

  it('generates an OpenPGP key from the add dialog', async () => {
    const user = userEvent.setup()
    render(<MailKeysSettings />)
    await user.click(screen.getByRole('button', { name: /add_key.string/ }))
    const dialog = screen.getByRole('dialog')
    // Both protocols are possible on an account without key
    expect(within(dialog).getByText('account_protocol_choose.string')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'generate.string' }))
    expect(addPgp).toHaveBeenCalledWith({ accountId: '0', generate: true })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('imports an armored OpenPGP key with its passphrase', async () => {
    const user = userEvent.setup()
    render(<MailKeysSettings />)
    await user.click(screen.getByRole('button', { name: /add_key.string/ }))
    await user.click(screen.getByRole('tab', { name: 'mode_import_pgp.string' }))
    const submit = screen.getByRole('button', { name: 'import.string' })
    expect(submit).toBeDisabled()
    await user.type(screen.getByLabelText('import_pgp.string'), 'ARMORED')
    await user.type(screen.getByLabelText('passphrase.string'), 'secret')
    await user.click(submit)
    expect(addPgp).toHaveBeenCalledWith({
      accountId: '0',
      armored: 'ARMORED',
      passphrase: 'secret',
    })
  })

  it('offers only the protocol already used by the account', async () => {
    const user = userEvent.setup()
    ownKeys = [key('pgp')]
    render(<MailKeysSettings />)
    await user.click(screen.getByRole('button', { name: /add_key.string/ }))
    expect(screen.queryByRole('tab', { name: 'mode_import_smime.string' })).toBeNull()
    expect(screen.queryByText('account_protocol_choose.string')).toBeNull()
  })

  it('hides the add button and warns when an account mixes protocols', () => {
    ownKeys = [key('pgp'), key('smime')]
    render(<MailKeysSettings />)
    expect(screen.queryByRole('button', { name: /add_key.string/ })).toBeNull()
    expect(screen.getByRole('alert')).toHaveTextContent('account_protocol_mixed.string')
  })

  it('imports a correspondent key from its dialog', async () => {
    const user = userEvent.setup()
    render(<MailKeysSettings />)
    await user.click(screen.getByRole('button', { name: /import_contact_button.string/ }))
    const file = new File(['key'], 'bob.asc')
    await user.upload(screen.getByLabelText('import_contact.string'), file)
    await user.type(screen.getByLabelText('contact_email.string'), 'bob@example.org')
    await user.click(screen.getByRole('button', { name: 'import.string' }))
    expect(importContact).toHaveBeenCalledWith({ file, email: 'bob@example.org' })
  })
})
