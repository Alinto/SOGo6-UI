import { isUsingFakeApi } from '@/lib/env-service'
import { encodePathSegment } from './route-param'

export function isLegacyAddressBooksApi(): boolean {
  return isUsingFakeApi()
}

export const addressBooksCollectionPath = () =>
  isUsingFakeApi() ? 'address_books' : 'addressbooks'

export const addressBookPath = (key: string) =>
  `${addressBooksCollectionPath()}/${encodePathSegment(key)}`

export const addressBookContactsPath = (key: string) =>
  `${addressBookPath(key)}/contacts`

export const addressBookContactPath = (bookKey: string, contactKey: string) =>
  `${addressBookContactsPath(bookKey)}/${encodePathSegment(contactKey)}`

export const addressBookShareUrl = (key: string) =>
  `${addressBookPath(key)}/share`

export const addressBookShareSubscribeUrl = (key: string, uid: string) =>
  `${addressBookShareUrl(key)}/${encodePathSegment(uid)}/subscribe`

export const addressBookListsPath = (key: string) =>
  `${addressBookPath(key)}/lists`

export const addressBookListPath = (bookKey: string, listKey: string) =>
  `${addressBookListsPath(bookKey)}/${encodePathSegment(listKey)}`

export const contactsAutocompletePath = () => 'contacts/autocomplete'

export const contactsGabAutocompletePath = () => 'contacts/gab/autocomplete'

export const allContactsPath = () => 'contacts'

export const addressBookImportPath = () =>
  `${addressBooksCollectionPath()}/import`

export const addressBookExportPath = (key: string) =>
  `${addressBookPath(key)}/export`

export const addressBookContactsImportPath = (key: string) =>
  `${addressBookContactsPath(key)}/import`

export const addressBookListsImportPath = (key: string) =>
  `${addressBookListsPath(key)}/import`

export const addressBookContactExportPath = (
  bookKey: string,
  contactKey: string
) => `${addressBookContactPath(bookKey, contactKey)}/export`

export const addressBookListExportPath = (bookKey: string, listKey: string) =>
  `${addressBookListPath(bookKey, listKey)}/export`

export const legacyAddressBookEntriesPath = (bookId: string) =>
  `address_books/${encodePathSegment(bookId)}`

export const legacyVCardPath = (bookId: string, entryId: string) =>
  `address_books/${encodePathSegment(bookId)}/${encodePathSegment(entryId)}`

import type {
  ContactSortField,
  ListSortField,
} from '../address-books-api-types'

export function mapContactSortToListSort(
  sortBy?: ContactSortField | string
): ListSortField {
  if (sortBy === 'created_at' || sortBy === 'updated_at') return sortBy
  return 'name'
}

export function buildListQueryParams(
  params?: {
    search?: string
    page?: number
    page_size?: number
    sort_by?: string
    sort_order?: 'asc' | 'desc'
  },
  options?: { omitShortSearch?: boolean; minSearchLength?: number }
): Record<string, string | number> | undefined {
  if (!params) return undefined

  const query: Record<string, string | number> = {}
  const search = params.search?.trim()
  const minSearchLength = options?.minSearchLength ?? 2

  if (
    search &&
    (!options?.omitShortSearch || search.length >= minSearchLength)
  ) {
    query.search = search
  }
  if (params.page !== undefined) query.page = params.page
  if (params.page_size !== undefined) query.page_size = params.page_size
  if (params.sort_by) query.sort_by = params.sort_by
  if (params.sort_order) query.sort_order = params.sort_order

  return Object.keys(query).length ? query : undefined
}

/**
 * Adds the label filter to a list URL, one `categories` parameter per label
 * (the server reads a repeated parameter; query params would join them).
 */
export function withCategories(url: string, categories?: string[]): string {
  if (!categories?.length) return url
  const query = new URLSearchParams(
    categories.map((name) => ['categories', name])
  ).toString()
  return `${url}${url.includes('?') ? '&' : '?'}${query}`
}

export const sharedAddressBooksPath = () => 'shared-addressbooks'

export const sharedAddressBookPath = (key: string) =>
  `${sharedAddressBooksPath()}/${encodePathSegment(key)}`

export const sharedAddressBookUsersPath = () =>
  `${sharedAddressBooksPath()}/users`

export const sharedAddressBooksByOwnerPath = (owner: string) =>
  `${sharedAddressBooksPath()}/${encodePathSegment(owner)}`
