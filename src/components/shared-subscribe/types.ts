import type { ReactNode } from 'react'

/** A person of the directory the user can see, owner of the items to subscribe to. */
export type SharedSubscribeUser = {
  /** Owner uid, used to fetch the owner's items. */
  owner: string
  email: string
  name?: string
}

/** One shared item of an owner, with its subscription state. */
export type SharedSubscribeItem = {
  key: string
  name: string
  subscribed: boolean
  color?: string | null
}

/** Directory search: the people matching `search`, minLength characters typed. */
export type SharedSubscribeUsersResult = {
  users: SharedSubscribeUser[]
  isFetching: boolean
  isError: boolean
  minLength: number
}

export type SharedSubscribeOwnerItemsResult = {
  items?: SharedSubscribeItem[]
  isError: boolean
}

/** Every text of the dialog, already translated by the caller. */
export type SharedSubscribeLabels = {
  addTitle: string
  description: string
  searchLabel: string
  searchPlaceholder: string
  /** Shown until enough characters are typed. */
  searchHint: (minLength: number) => string
  loading: string
  error: string
  /** Nobody matches the search. */
  empty: string
  subscribe: string
  subscribed: string
  ownerItemsLoading: string
  ownerItemsError: string
  /** The owner shares nothing with the user. */
  ownerItemsEmpty: string
}

export type SharedSubscribeDialogProps = {
  labels: SharedSubscribeLabels
  /** People the user can see in the directory, matching the search. */
  useUsers: (search: string, skip: boolean) => SharedSubscribeUsersResult
  /** Items of one owner; only called while the owner is expanded. */
  useOwnerItems: (owner: string) => SharedSubscribeOwnerItemsResult
  onSubscribe: (key: string) => Promise<unknown>
  renderItemIcon: (item: SharedSubscribeItem) => ReactNode
}
