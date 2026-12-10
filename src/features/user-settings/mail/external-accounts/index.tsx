'use client'

import SettingsBlock from '@/features/user-settings/components/settings-block'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import {
  useCreateUserMailboxMutation,
  useDeleteUserMailboxMutation,
  useGetUserMailboxesQuery,
  useUpdateUserMailboxMutation,
} from '@/features/user-settings/mail/external-accounts/store/mailboxes-api'
import type {
  Mailbox,
  MailboxPOST,
} from '@/features/user-settings/mail/external-accounts/store/mailboxes-api-types'
import { mapApiToMailboxSettings } from '@/features/user-settings/mail/external-accounts/store/mailboxes-utils'
import { useCallback, useMemo, useState } from 'react'
import ExternalAccountForm from './components/external-accounts-edit-form'
import ExternalAccountsListView, {
  type ExternalAccountsListFocus,
} from './components/external-accounts-list-view'
import { MODE_CREATE, MODE_EDIT, MODE_LIST } from './external-accounts-utils'

type ViewMode = typeof MODE_LIST | typeof MODE_EDIT | typeof MODE_CREATE

/** One card of two rows while the accounts load. */
const SKELETON_SECTIONS = [2]

const MailExternalAccountSettings = () => {
  const [mode, setMode] = useState<ViewMode>(MODE_LIST)
  const [selectedAccountId, setSelectedAccountId] = useState<string>()
  const [listFocus, setListFocus] = useState<ExternalAccountsListFocus>()
  // isLoading, not isFetching: the refetch after a save must not unmount the view
  const { data, error, isLoading } = useGetUserMailboxesQuery()
  const [update] = useUpdateUserMailboxMutation()
  const [create] = useCreateUserMailboxMutation()
  const [deleteMailbox] = useDeleteUserMailboxMutation()

  const accounts = useMemo(
    () =>
      (data?.data ?? [])
        .filter((i) => i.id !== '0')
        .map((i) => mapApiToMailboxSettings(i)),
    [data]
  )
  const selectedAccount = accounts.find((i) => i.id === selectedAccountId)

  const saveUpdate = useCallback(
    (mailbox: Mailbox | MailboxPOST) => update(mailbox as Mailbox).unwrap(),
    [update]
  )
  const saveCreate = useCallback(
    (mailbox: Mailbox | MailboxPOST) => create(mailbox).unwrap(),
    [create]
  )
  const remove = useCallback(
    (args: { id: string }) => deleteMailbox(args).unwrap(),
    [deleteMailbox]
  )

  const handleEdit = useCallback((accountId: string) => {
    setSelectedAccountId(accountId)
    setMode(MODE_EDIT)
  }, [])

  const handleAdd = useCallback(() => {
    setMode(MODE_CREATE)
  }, [])

  // Back to the list, focusing the row that was edited or "Add account"
  const backToList = useCallback(() => {
    setListFocus(
      mode === MODE_EDIT && selectedAccountId
        ? { kind: 'edit', id: selectedAccountId }
        : { kind: 'add' }
    )
    setMode(MODE_LIST)
    setSelectedAccountId(undefined)
  }, [mode, selectedAccountId])

  let content
  if (mode === MODE_EDIT && selectedAccount) {
    content = (
      <ExternalAccountForm
        mode={MODE_EDIT}
        data={selectedAccount}
        onBack={backToList}
        onSuccess={backToList}
        manageData={saveUpdate}
      />
    )
  } else if (mode === MODE_CREATE) {
    content = (
      <ExternalAccountForm
        mode={MODE_CREATE}
        onBack={backToList}
        onSuccess={backToList}
        manageData={saveCreate}
      />
    )
  } else {
    content = (
      <ExternalAccountsListView
        data={accounts}
        onEdit={handleEdit}
        onAdd={handleAdd}
        deleteMailbox={remove}
        focusOnMount={listFocus}
      />
    )
  }

  return (
    <SettingsBlock
      error={error}
      isLoading={isLoading}
      skeleton={<SettingsSectionsSkeleton sections={SKELETON_SECTIONS} />}
    >
      {content}
    </SettingsBlock>
  )
}

export default MailExternalAccountSettings
