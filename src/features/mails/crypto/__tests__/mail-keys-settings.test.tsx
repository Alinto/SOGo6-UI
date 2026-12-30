import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MailKeysSettings from '../components/mail-keys-settings'
import {
  formatFingerprint,
  shortFingerprint,
} from '../components/mail-keys-table'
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
  useLocale: () => 'en',
  useTranslations: jest.fn(() => (key: string) => key),
}))
jest.mock('sonner', () => ({ toast: { success: jest.fn(), error: jest.fn() } }))
jest.mock('@/features/user-profile', () => ({
  useProfile: () => ({
    ...profile,
    allMailboxes: [
      { id: '0', name: 'Main', identities: [{ mail: 'me@example.org' }] },
    ],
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

/** Opens the "add a key" menu of the first account and picks a protocol */
async function chooseInMenu(
  user: ReturnType<typeof userEvent.setup>,
  label: string
) {
  await user.click(screen.getByRole('button', { name: /add_key.string/ }))
  await user.click(screen.getByRole('menuitem', { name: new RegExp(label) }))
}

function key(protocol: MailKey['protocol'], hash = protocol): MailKey {
  return {
    hash,
    scope: 'own',
    source: 'import',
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
    expect(formatFingerprint(fp)).toBe(
      '7BC7 5A30 7817 78EC D44A B6E2 A529 8CCF 470B 01BA'
    )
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
    expect(screen.getByText('source_import.string')).toBeInTheDocument()
  })

  it('offers one add button whose menu picks the protocol on an account without key', async () => {
    const user = userEvent.setup()
    render(<MailKeysSettings />)
    expect(screen.queryByRole('button', { name: /add_pgp.string/ })).toBeNull()
    expect(
      screen.getByText('account_protocol_choose.string')
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /add_key.string/ }))
    const items = screen.getAllByRole('menuitem')
    expect(items.map((item) => item.textContent)).toEqual([
      'add_key_pgp.stringadd_key_pgp_help.string',
      'add_key_smime.stringadd_key_smime_help.string',
    ])
  })

  it('imports an armored OpenPGP key with its passphrase', async () => {
    const user = userEvent.setup()
    render(<MailKeysSettings />)
    await chooseInMenu(user, 'add_key_pgp.string')
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('add_pgp_title.string')).toBeInTheDocument()
    // No tab, no S/MIME field: the dialog is about one protocol
    expect(within(dialog).queryByRole('tab')).toBeNull()
    expect(within(dialog).queryByLabelText('import_smime.string')).toBeNull()
    // First key of the account: it sets the protocol
    expect(
      within(dialog).getByText('account_protocol_first.string')
    ).toBeInTheDocument()
    const submit = within(dialog).getByRole('button', { name: 'import.string' })
    expect(submit).toBeDisabled()
    await user.type(
      within(dialog).getByLabelText('import_pgp.string'),
      'ARMORED'
    )
    await user.type(
      within(dialog).getByLabelText('passphrase.string'),
      'secret'
    )
    await user.click(submit)
    expect(addPgp).toHaveBeenCalledWith({
      accountId: '0',
      armored: 'ARMORED',
      passphrase: 'secret',
    })
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    )
  })

  it('imports a S/MIME certificate with its password', async () => {
    const user = userEvent.setup()
    render(<MailKeysSettings />)
    await chooseInMenu(user, 'add_key_smime.string')
    const dialog = screen.getByRole('dialog')
    expect(
      within(dialog).getByText('add_smime_title.string')
    ).toBeInTheDocument()
    expect(within(dialog).queryByLabelText('import_pgp.string')).toBeNull()
    const file = new File(['p12'], 'me.p12')
    await user.upload(
      within(dialog).getByLabelText('import_smime.string'),
      file
    )
    await user.type(within(dialog).getByLabelText('password.string'), 'test')
    await user.click(
      within(dialog).getByRole('button', { name: 'import.string' })
    )
    expect(importSmime).toHaveBeenCalledWith({
      accountId: '0',
      file,
      password: 'test',
    })
  })

  it('offers only the protocol already used by the account', async () => {
    const user = userEvent.setup()
    ownKeys = [key('pgp')]
    render(<MailKeysSettings />)
    expect(
      screen.queryByRole('button', { name: /add_smime.string/ })
    ).toBeNull()
    expect(screen.queryByText('account_protocol_choose.string')).toBeNull()
    await user.click(screen.getByRole('button', { name: /add_pgp.string/ }))
    expect(
      within(screen.getByRole('dialog')).queryByText(
        'account_protocol_first.string'
      )
    ).toBeNull()
  })

  it('offers only the protocol enabled for the domain', () => {
    profile = { smimeEnabled: true, pgpEnabled: false }
    render(<MailKeysSettings />)
    expect(screen.queryByRole('button', { name: /add_pgp.string/ })).toBeNull()
    expect(
      screen.getByRole('button', { name: /add_smime.string/ })
    ).toBeInTheDocument()
    expect(screen.queryByText('account_protocol_choose.string')).toBeNull()
  })

  it('hides the add button and warns when an account mixes protocols', () => {
    ownKeys = [key('pgp'), key('smime')]
    render(<MailKeysSettings />)
    expect(
      screen.queryByRole('button', {
        name: /add_key.string|add_pgp.string|add_smime.string/,
      })
    ).toBeNull()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'account_protocol_mixed.string'
    )
  })

  it('imports a correspondent key from its dialog', async () => {
    const user = userEvent.setup()
    render(<MailKeysSettings />)
    await user.click(
      screen.getByRole('button', { name: /import_contact_button.string/ })
    )
    const file = new File(['key'], 'bob.asc')
    await user.upload(screen.getByLabelText('import_contact.string'), file)
    await user.type(
      screen.getByLabelText('contact_email.string'),
      'bob@example.org'
    )
    await user.click(screen.getByRole('button', { name: 'import.string' }))
    expect(importContact).toHaveBeenCalledWith({
      file,
      email: 'bob@example.org',
    })
  })
})
