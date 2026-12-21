import { ANY_AUTHENTICATED_UID } from '@/features/address_books/utils/address-book-permission-mapping'
import type { ContactJobEnqueueResponse } from '@/features/jobs/jobs-api-types'
import { unwrapJobId } from '@/features/jobs/utils/unwrap-job-data'
import { USER_CLASS_ANY, USER_CLASS_USER } from '@/lib/constants/user-class'
import {
  ADDRESS_BOOKS_SLICE,
  ADDRESS_BOOK_SHARE_SLICE,
  CONTACTS_AUTOCOMPLETE_SLICE,
  GAB_AUTOCOMPLETE_SLICE,
  SHARED_ADDRESS_BOOKS_SLICE,
  VCARD_SLICE,
  apiSlice,
} from '@/lib/redux/api/api-slice'
import type { AppDispatch } from '@/lib/redux/store'
import type { BaseQueryFn } from '@reduxjs/toolkit/query'
import { EndpointBuilder } from '@reduxjs/toolkit/query'
import type {
  ApiDataResponse,
  ApiDistributionList,
  BookEntriesQueryParams,
  BookEntriesResponse,
  ContactSuggestion,
} from '../address-books-api-types'
import { ALL_CONTACTS_BOOK_ID } from '../address-books-constants'
import type {
  AddressBook,
  AddressBookShareData,
  AddressBookShareUser,
  AddressBooks,
  ApiSharedAddressBookUsersResponse,
  ContactKind,
  SharedAddressBook,
  SharedAddressBookSubscriptionArg,
  SharedAddressBookUser,
  SharedAddressBookUsersQueryArg,
  SharedAddressBookUsersResponse,
  SharedAddressBooksResponse,
  VCard,
} from '../address-books-types'
import {
  patchAllBookEntryCaches,
  patchSharedOwnerAddressBooks,
  patchVCardDetailCache,
  removeEntryFromBookCaches,
  undoEntryCachePatches,
  upsertEntryInBookCaches,
} from '../utils/address-books-cache-updates'
import {
  addressBookContactExportPath,
  addressBookContactPath,
  addressBookContactsImportPath,
  addressBookContactsPath,
  addressBookExportPath,
  addressBookImportPath,
  addressBookListExportPath,
  addressBookListPath,
  addressBookListsImportPath,
  addressBookListsPath,
  addressBookPath,
  addressBookShareSubscribeUrl,
  addressBookShareUrl,
  addressBooksCollectionPath,
  allContactsPath,
  buildListQueryParams,
  contactsAutocompletePath,
  contactsGabAutocompletePath,
  isLegacyAddressBooksApi,
  legacyAddressBookEntriesPath,
  legacyVCardPath,
  mapContactSortToListSort,
  sharedAddressBookPath,
  sharedAddressBookUsersPath,
  sharedAddressBooksByOwnerPath,
  withCategories,
} from '../utils/api-routes'
import { createContactApiNotificationHandler } from '../utils/contact-api-notification-handler'
import {
  CONTACT_EXPORT_ACCEPT,
  type ContactTransferFormat,
} from '../utils/contact-transfer-formats'
import {
  fetchContactLookupMap,
  fetchContactsByKeys,
} from '../utils/fetch-contact-lookup-map'
import { parseLegacyBookEntriesListResponse } from '../utils/legacy-book-entries-response'
import {
  listTagId,
  normalizeSingleEntry,
  parseContactsAndListsFromBackend,
} from '../utils/merge-book-entries'
import {
  normalizeAddressBooksResponse,
  normalizeSingleAddressBookResponse,
} from '../utils/normalize-address-book'
import { normalizeAutocompleteResponse } from '../utils/normalize-autocomplete'
import {
  normalizeContact,
  normalizeContactsList,
} from '../utils/normalize-contact'
import {
  type ParsedPagination,
  parseXPaginationFromMeta,
} from '../utils/parse-x-pagination'
import { resolveListsQueryResult } from '../utils/resolve-lists-query-result'
import {
  serializeAddressBookCreate,
  serializeAddressBookPatch,
  serializeContactCreate,
  serializeContactPatch,
} from '../utils/serialize-contact'
import {
  serializeListCreate,
  serializeListPatch,
} from '../utils/serialize-list'
import { unwrapApiData } from '../utils/unwrap-api-data'
import { setBookRights } from './address-books-ui-slice'

const vcardBookTag = (bookId: string) => ({
  type: VCARD_SLICE,
  id: `book:${bookId}`,
})

type AddressBookBaseQueryFn = (
  arg: Parameters<BaseQueryFn>[0]
) => ReturnType<BaseQueryFn>

async function normalizeListEntry(
  bookId: string,
  raw: unknown,
  baseQuery: AddressBookBaseQueryFn,
  signal?: AbortSignal
): Promise<VCard> {
  if (isLegacyAddressBooksApi()) {
    return normalizeSingleEntry(raw)
  }

  const value = unwrapApiData(raw)
  const memberKeys =
    value &&
    typeof value === 'object' &&
    'members' in value &&
    Array.isArray((value as ApiDistributionList).members)
      ? (value as ApiDistributionList).members
      : []

  const contactsByKey =
    memberKeys.length > 0
      ? await fetchContactsByKeys(bookId, memberKeys, baseQuery, { signal })
      : new Map<string, VCard>()

  return normalizeSingleEntry(raw, contactsByKey)
}

const notifyMutation =
  (options: {
    successTitle: string
    successMessage: string
    errorTitle: string
    errorMessage: string
  }) =>
  async (dispatch: AppDispatch, api: { queryFulfilled: Promise<unknown> }) => {
    await createContactApiNotificationHandler(dispatch, options)(undefined, api)
  }

const notifyEntryCreate = notifyMutation({
  successTitle: 'address_book_entry_create.success.title.string',
  successMessage: 'address_book_entry_create.success.message.string',
  errorTitle: 'address_book_entry_create.error.title.string',
  errorMessage: 'address_book_entry_create.error.message.string',
})

const notifyEntryUpdate = notifyMutation({
  successTitle: 'address_book_entry_update.success.title.string',
  successMessage: 'address_book_entry_update.success.message.string',
  errorTitle: 'address_book_entry_update.error.title.string',
  errorMessage: 'address_book_entry_update.error.message.string',
})

const notifyEntryDelete = notifyMutation({
  successTitle: 'address_book_entry_delete.success.title.string',
  successMessage: 'address_book_entry_delete.success.message.string',
  errorTitle: 'address_book_entry_delete.error.title.string',
  errorMessage: 'address_book_entry_delete.error.message.string',
})

const notifyListCreate = notifyMutation({
  successTitle: 'address_book_list_create.success.title.string',
  successMessage: 'address_book_list_create.success.message.string',
  errorTitle: 'address_book_list_create.error.title.string',
  errorMessage: 'address_book_list_create.error.message.string',
})

const notifyListUpdate = notifyMutation({
  successTitle: 'address_book_list_update.success.title.string',
  successMessage: 'address_book_list_update.success.message.string',
  errorTitle: 'address_book_list_update.error.title.string',
  errorMessage: 'address_book_list_update.error.message.string',
})

const notifyListDelete = notifyMutation({
  successTitle: 'address_book_list_delete.success.title.string',
  successMessage: 'address_book_list_delete.success.message.string',
  errorTitle: 'address_book_list_delete.error.title.string',
  errorMessage: 'address_book_list_delete.error.message.string',
})

const notifyBookCreate = notifyMutation({
  successTitle: 'address_book_create.success.title.string',
  successMessage: 'address_book_create.success.message.string',
  errorTitle: 'address_book_create.error.title.string',
  errorMessage: 'address_book_create.error.message.string',
})

const notifyBookUpdate = notifyMutation({
  successTitle: 'address_book_update.success.title.string',
  successMessage: 'address_book_update.success.message.string',
  errorTitle: 'address_book_update.error.title.string',
  errorMessage: 'address_book_update.error.message.string',
})

const notifyBookDelete = notifyMutation({
  successTitle: 'address_book_delete.success.title.string',
  successMessage: 'address_book_delete.success.message.string',
  errorTitle: 'address_book_delete.error.title.string',
  errorMessage: 'address_book_delete.error.message.string',
})

const notifyBookShare = notifyMutation({
  successTitle: 'address_book_share.success.title.string',
  successMessage: 'address_book_share.success.message.string',
  errorTitle: 'address_book_share.error.title.string',
  errorMessage: 'address_book_share.error.message.string',
})

const notifyBookSubscribeUser = notifyMutation({
  successTitle: 'address_book_subscribe_user.success.title.string',
  successMessage: 'address_book_subscribe_user.success.message.string',
  errorTitle: 'address_book_subscribe_user.error.title.string',
  errorMessage: 'address_book_subscribe_user.error.message.string',
})

const notifySubscribeSharedBook = notifyMutation({
  successTitle: 'shared_address_book_subscribe.success.title.string',
  successMessage: 'shared_address_book_subscribe.success.message.string',
  errorTitle: 'shared_address_book_subscribe.error.title.string',
  errorMessage: 'shared_address_book_subscribe.error.message.string',
})

const notifyUnsubscribeSharedBook = notifyMutation({
  successTitle: 'shared_address_book_unsubscribe.success.title.string',
  successMessage: 'shared_address_book_unsubscribe.success.message.string',
  errorTitle: 'shared_address_book_unsubscribe.error.title.string',
  errorMessage: 'shared_address_book_unsubscribe.error.message.string',
})

/** Cache entries of the shared address books dialog. */
const SHARED_ADDRESS_BOOK_USERS_TAG = {
  type: SHARED_ADDRESS_BOOKS_SLICE,
  id: 'USERS',
} as const
const SHARED_OWNER_ADDRESS_BOOKS_TAG = {
  type: SHARED_ADDRESS_BOOKS_SLICE,
  id: 'OWNER_ADDRESS_BOOKS',
} as const

export const getSharedAddressBookUsersQuery = ({
  page,
  page_size,
  search,
}: SharedAddressBookUsersQueryArg) => {
  const trimmedSearch = search?.trim()
  return {
    url: sharedAddressBookUsersPath(),
    params: {
      page,
      page_size,
      ...(trimmedSearch ? { search: trimmedSearch } : {}),
    },
  }
}

export const getSharedAddressBooksByOwnerQuery = (owner: string) =>
  sharedAddressBooksByOwnerPath(owner)

export const updateSharedAddressBookSubscriptionQuery = ({
  key,
  subscribe,
}: SharedAddressBookSubscriptionArg) => ({
  url: sharedAddressBookPath(key),
  method: 'PUT' as const,
  body: { subscribe: subscribe ? 1 : 0 },
})

/**
 * Normalizes GET /shared-addressbooks/users: the email comes as `mail` (or
 * `owner`) and users without one are dropped. The totals come from the
 * `X-Pagination` header, or from the body's `total_count`; they are left out
 * when neither is sent.
 */
export function normalizeSharedAddressBookUsersResponse(
  response:
    | ApiDataResponse<ApiSharedAddressBookUsersResponse>
    | ApiSharedAddressBookUsersResponse,
  pagination?: ParsedPagination | null
): SharedAddressBookUsersResponse {
  const data = unwrapApiData(response)
  const users = (data?.users ?? []).flatMap((user): SharedAddressBookUser[] => {
    const owner = user.mail || user.owner
    return owner ? [{ owner, username: user.username || owner }] : []
  })
  if (pagination) {
    return {
      users,
      total_count: pagination.total,
      total_pages: pagination.totalPages,
    }
  }
  return typeof data?.total_count === 'number'
    ? { users, total_count: data.total_count }
    : { users }
}

/**
 * Normalizes GET /shared-addressbooks/{owner}; `owner` fills in address books
 * the backend returns without their owner.
 */
export function normalizeSharedAddressBooksResponse(
  response:
    | ApiDataResponse<SharedAddressBooksResponse | SharedAddressBook[]>
    | SharedAddressBooksResponse
    | SharedAddressBook[],
  owner?: string
): SharedAddressBook[] {
  const data = unwrapApiData(response)
  const addressbooks = (Array.isArray(data) ? data : data?.addressbooks) ?? []
  return addressbooks.map(
    (book): SharedAddressBook => ({
      ...book,
      owner: book.owner || owner || '',
      name_owner: book.name_owner ?? null,
      subscribed: Boolean(book.subscribed),
    })
  )
}

function toWireAddressBookShareUserClass(
  userClass: AddressBookShareUser['userClass']
): string {
  return userClass === 'any-authenticated-user'
    ? USER_CLASS_ANY
    : USER_CLASS_USER
}

/**
 * The real backend sends the wire shape (`user_class`); the fakeApi mock
 * returns the already-normalized app shape (`userClass`) since it stores
 * what its own PUT handler built. Accept either.
 */
interface RawAddressBookShareUser {
  uid: string
  c_email?: string
  userClass?: AddressBookShareUser['userClass']
  user_class?: string
  rights: AddressBookShareUser['rights']
  subscribed?: boolean
}

function fromWireAddressBookShareUserClass(
  userClass?: string
): AddressBookShareUser['userClass'] {
  return userClass === USER_CLASS_ANY ? 'any-authenticated-user' : 'normal-user'
}

function normalizeAddressBookShareUser(
  raw: RawAddressBookShareUser
): AddressBookShareUser {
  const userClass =
    raw.userClass ?? fromWireAddressBookShareUserClass(raw.user_class)
  return {
    // The backend sends an empty uid/c_email for the "any authenticated
    // user" pseudo-entry; user_class is what actually identifies it, so
    // always key it by the sentinel uid rather than trusting the wire uid.
    uid:
      userClass === 'any-authenticated-user' ? ANY_AUTHENTICATED_UID : raw.uid,
    c_email: raw.c_email,
    userClass,
    rights: raw.rights,
    subscribed: raw.subscribed ?? false,
  }
}

// The real backend returns `data` as a bare array of share entries; the
// fakeApi mock returns `data.users` as a Record keyed by uid. Normalize both
// into the Record shape the rest of the app expects.
function normalizeAddressBookShareData(data: unknown): AddressBookShareData {
  if (Array.isArray(data)) {
    const users: AddressBookShareData['users'] = {}
    for (const u of data as RawAddressBookShareUser[]) {
      const normalized = normalizeAddressBookShareUser(u)
      users[normalized.uid] = normalized
    }
    return { users }
  }
  if (data && typeof data === 'object' && 'users' in data) {
    const users: AddressBookShareData['users'] = {}
    for (const [uid, u] of Object.entries(
      (data as { users: Record<string, RawAddressBookShareUser> }).users
    )) {
      users[uid] = normalizeAddressBookShareUser(u)
    }
    return { users }
  }
  return { users: {} }
}

const setAddressBookShareQuery = ({
  bookId,
  users,
}: {
  bookId: string
  users: AddressBookShareUser[]
}) => ({
  url: addressBookShareUrl(bookId),
  method: 'PUT' as const,
  body: users.map((u) => {
    const user_class = toWireAddressBookShareUserClass(u.userClass)
    return {
      c_email: u.c_email,
      ...(user_class === USER_CLASS_ANY ? {} : { uid: u.uid }),
      user_class,
      rights: u.rights,
    }
  }),
})

export type GetAddressBookVCardsArg = {
  bookId: string
  params?: BookEntriesQueryParams
}

function isListKind(kind?: ContactKind): boolean {
  return kind === 'group'
}

function buildListsPageParams(
  queryParams?: Record<string, string | number>
): Record<string, string | number> {
  const params: Record<string, string | number> = {
    page: queryParams?.page ?? 1,
    page_size: queryParams?.page_size ?? 50,
    sort_by: mapContactSortToListSort(
      queryParams?.sort_by as Parameters<typeof mapContactSortToListSort>[0]
    ),
    sort_order: queryParams?.sort_order ?? 'asc',
  }
  if (queryParams?.search) {
    params.search = queryParams.search
  }
  return params
}

const injectedEndpoints = apiSlice.injectEndpoints({
  endpoints: (builder: EndpointBuilder<BaseQueryFn, string, 'api'>) => ({
    getAddressBooks: builder.query<AddressBooks, void>({
      query: () => addressBooksCollectionPath(),
      transformResponse: (response: unknown) =>
        normalizeAddressBooksResponse(
          response as Parameters<typeof normalizeAddressBooksResponse>[0]
        ),
      providesTags: [ADDRESS_BOOKS_SLICE],
    }),

    getAddressBookVCards: builder.query<
      BookEntriesResponse,
      GetAddressBookVCardsArg | string
    >({
      async queryFn(arg, api, _extraOptions, baseQuery) {
        const bookId = typeof arg === 'string' ? arg : arg.bookId
        const params = typeof arg === 'string' ? undefined : arg.params
        const categories = params?.categories
        const queryParams = buildListQueryParams(params, {
          omitShortSearch: !isLegacyAddressBooksApi(),
        })
        const { signal } = api

        if (isLegacyAddressBooksApi()) {
          const result = await baseQuery({
            url: withCategories(
              legacyAddressBookEntriesPath(bookId),
              categories
            ),
            params: queryParams,
            signal,
          })
          if (result.error) return { error: result.error }
          return {
            data: parseLegacyBookEntriesListResponse(
              result.data,
              result.meta as { response?: Response },
              params
            ),
          }
        }

        const contactsUrl =
          bookId === ALL_CONTACTS_BOOK_ID
            ? allContactsPath()
            : addressBookContactsPath(bookId)

        const listsPageParams = buildListsPageParams(queryParams)

        const [contactsResult, listsResult] = await Promise.all([
          baseQuery({
            url: withCategories(contactsUrl, categories),
            params: queryParams,
            signal,
          }),
          // Distribution lists carry no label: none matches a label filter.
          bookId === ALL_CONTACTS_BOOK_ID || categories?.length
            ? Promise.resolve({
                data: { data: { lists: [] } },
                meta: undefined,
              })
            : baseQuery({
                url: addressBookListsPath(bookId),
                params: listsPageParams,
                signal,
              }),
        ])

        if (contactsResult.error) return { error: contactsResult.error }

        // A global (LDAP) book has no distribution lists. A lists failure must
        // not hide contacts that were loaded successfully.
        const lists = resolveListsQueryResult(listsResult)
        const contactsPagination = parseXPaginationFromMeta(
          contactsResult.meta as { response?: Response }
        )

        return {
          data: parseContactsAndListsFromBackend(
            contactsResult.data,
            lists.payload,
            contactsPagination,
            undefined,
            lists.pagination
          ),
        }
      },
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const bookId = typeof arg === 'string' ? arg : arg.bookId
        try {
          const { data } = await queryFulfilled
          dispatch(setBookRights({ bookId, rights: data.rights }))
        } catch {
          // the query error is surfaced by the consumers of the hook
        }
      },
      providesTags: (result, error, arg) => {
        const bookId = typeof arg === 'string' ? arg : arg.bookId
        return [{ type: ADDRESS_BOOKS_SLICE, id: bookId }]
      },
    }),

    getVCard: builder.query<
      VCard,
      { book_id: string; id: string; kind?: ContactKind }
    >({
      async queryFn({ book_id, id, kind }, api, _extraOptions, baseQuery) {
        const { signal } = api

        if (isLegacyAddressBooksApi()) {
          const result = await baseQuery({
            url: legacyVCardPath(book_id, id),
            signal,
          })
          if (result.error) return { error: result.error }
          return { data: normalizeContact(result.data as VCard) }
        }

        if (isListKind(kind)) {
          const listResult = await baseQuery({
            url: addressBookListPath(book_id, id),
            signal,
          })
          if (!listResult.error) {
            return {
              data: await normalizeListEntry(
                book_id,
                listResult.data,
                baseQuery,
                signal
              ),
            }
          }
        }

        const contactResult = await baseQuery({
          url: addressBookContactPath(book_id, id),
          signal,
        })
        if (!contactResult.error) {
          return { data: normalizeContact(unwrapApiData(contactResult.data)) }
        }

        const listResult = await baseQuery({
          url: addressBookListPath(book_id, id),
          signal,
        })
        if (listResult.error) return { error: listResult.error }
        return {
          data: await normalizeListEntry(
            book_id,
            listResult.data,
            baseQuery,
            signal
          ),
        }
      },
      providesTags: (result, error, { id, book_id }) => [
        {
          type: VCARD_SLICE,
          id: result?.kind === 'group' ? listTagId(id) : id,
        },
        { type: VCARD_SLICE, id },
        vcardBookTag(book_id),
      ],
    }),

    updateVCard: builder.mutation<
      VCard,
      Partial<VCard> & {
        book_id: string
        id: string
        kind?: ContactKind
        patchBody?: import('../address-books-api-types').ContactPatchBody
      }
    >({
      async queryFn(
        { book_id, id, kind, patchBody, ...patch },
        api,
        _extraOptions,
        baseQuery
      ) {
        const { signal } = api

        if (isLegacyAddressBooksApi()) {
          const result = await baseQuery({
            url: legacyVCardPath(book_id, id),
            method: 'PATCH',
            body: patch,
            signal,
          })
          if (result.error) return { error: result.error }
          return { data: normalizeContact(result.data as VCard) }
        }

        if (isListKind(kind ?? patch.kind)) {
          const body = serializeListPatch({
            name: patch.firstName,
            note: patch.note,
            memberContactIds: patch.members
              ?.map((member) => member.contactId)
              .filter((memberId): memberId is string => Boolean(memberId)),
          })
          const result = await baseQuery({
            url: addressBookListPath(book_id, id),
            method: 'PATCH',
            body,
            signal,
          })
          if (result.error) return { error: result.error }
          return {
            data: await normalizeListEntry(
              book_id,
              result.data,
              baseQuery,
              signal
            ),
          }
        }

        const result = await baseQuery({
          url: addressBookContactPath(book_id, id),
          method: 'PATCH',
          body: patchBody ?? serializeContactPatch(patch),
        })
        if (result.error) return { error: result.error }
        return { data: normalizeContact(unwrapApiData(result.data)) }
      },
      invalidatesTags: (result, error, { id, kind, book_id }) => {
        if (error) return []
        return [
          {
            type: VCARD_SLICE,
            id: isListKind(kind ?? result?.kind) ? listTagId(id) : id,
          },
          { type: VCARD_SLICE, id },
          // Names and emails shown elsewhere: list members, pickers, "All
          // contacts"; the book's entries for the sort order.
          vcardBookTag(book_id),
          { type: ADDRESS_BOOKS_SLICE, id: 'ALL_CONTACTS' },
          { type: ADDRESS_BOOKS_SLICE, id: book_id },
          CONTACTS_AUTOCOMPLETE_SLICE,
        ]
      },
      async onQueryStarted(arg, { dispatch, getState, queryFulfilled }) {
        // Only the entry's own fields: not the request plumbing.
        const { book_id: bookId, ...withBody } = arg
        const entryPatch: Partial<VCard> = Object.fromEntries(
          Object.entries(withBody).filter(([key]) => key !== 'patchBody')
        )
        const patches = patchAllBookEntryCaches(
          dispatch,
          getState,
          bookId,
          (draft) => {
            const item = draft.items.find((entry) => entry.id === arg.id)
            if (item) {
              Object.assign(item, entryPatch)
            }
          }
        )
        const detailPatches = patchVCardDetailCache(
          dispatch,
          getState,
          { book_id: bookId, id: arg.id },
          (draft) => {
            Object.assign(draft, entryPatch)
          }
        )
        try {
          const { data } = await queryFulfilled
          upsertEntryInBookCaches(dispatch, getState, bookId, data)
          patchVCardDetailCache(
            dispatch,
            getState,
            { book_id: bookId, id: arg.id },
            (draft) => {
              Object.assign(draft, data)
            }
          )
        } catch {
          undoEntryCachePatches(patches)
          undoEntryCachePatches(detailPatches)
        }
        await (isListKind(arg.kind) ? notifyListUpdate : notifyEntryUpdate)(
          dispatch,
          { queryFulfilled }
        )
      },
    }),

    addVCardToAddressBook: builder.mutation<
      VCard,
      {
        id: string
        vCard: Partial<VCard> & { kind?: ContactKind }
        createBody?: import('../address-books-api-types').ContactCreateBody
      }
    >({
      async queryFn(
        { id: bookId, vCard, createBody },
        api,
        _extraOptions,
        baseQuery
      ) {
        const { signal } = api

        if (isLegacyAddressBooksApi()) {
          const result = await baseQuery({
            url: legacyAddressBookEntriesPath(bookId),
            method: 'POST',
            body: vCard,
            signal,
          })
          if (result.error) return { error: result.error }
          return { data: normalizeContact(result.data as VCard) }
        }

        if (isListKind(vCard.kind)) {
          const members =
            vCard.members
              ?.map((member) => member.contactId)
              .filter((memberId): memberId is string => Boolean(memberId)) ?? []
          const result = await baseQuery({
            url: addressBookListsPath(bookId),
            method: 'POST',
            body: serializeListCreate({
              name: vCard.firstName ?? '',
              description: vCard.note,
              members,
            }),
            signal,
          })
          if (result.error) return { error: result.error }
          return {
            data: await normalizeListEntry(
              bookId,
              result.data,
              baseQuery,
              signal
            ),
          }
        }

        const result = await baseQuery({
          url: addressBookContactsPath(bookId),
          method: 'POST',
          body: createBody ?? serializeContactCreate(vCard),
        })
        if (result.error) return { error: result.error }
        return { data: normalizeContact(unwrapApiData(result.data)) }
      },
      // The new entry's place depends on the sort and the page: refetch.
      invalidatesTags: (result, error, { id: bookId }) =>
        error
          ? []
          : [
              CONTACTS_AUTOCOMPLETE_SLICE,
              vcardBookTag(bookId),
              { type: ADDRESS_BOOKS_SLICE, id: 'ALL_CONTACTS' },
              { type: ADDRESS_BOOKS_SLICE, id: bookId },
            ],
      async onQueryStarted({ vCard }, { dispatch, queryFulfilled }) {
        await (isListKind(vCard.kind) ? notifyListCreate : notifyEntryCreate)(
          dispatch,
          { queryFulfilled }
        )
      },
    }),

    deleteVCardFromAddressBook: builder.mutation<
      void,
      { id: string; vCardId: string; kind?: ContactKind }
    >({
      async queryFn(
        { id: bookId, vCardId, kind },
        _api,
        _extraOptions,
        baseQuery
      ) {
        if (isLegacyAddressBooksApi()) {
          const result = await baseQuery({
            url: legacyVCardPath(bookId, vCardId),
            method: 'DELETE',
          })
          if (result.error) return { error: result.error }
          return { data: undefined }
        }

        const url = isListKind(kind)
          ? addressBookListPath(bookId, vCardId)
          : addressBookContactPath(bookId, vCardId)
        const result = await baseQuery({ url, method: 'DELETE' })
        if (result.error) return { error: result.error }
        return { data: undefined }
      },
      invalidatesTags: (result, error, { id: bookId, vCardId, kind }) =>
        error
          ? []
          : [
              {
                type: VCARD_SLICE,
                id: isListKind(kind) ? listTagId(vCardId) : vCardId,
              },
              { type: VCARD_SLICE, id: vCardId },
              // Lists of the book lose the member; pickers, "All contacts"
              // and the pages after this one shift.
              vcardBookTag(bookId),
              { type: ADDRESS_BOOKS_SLICE, id: 'ALL_CONTACTS' },
              { type: ADDRESS_BOOKS_SLICE, id: bookId },
              CONTACTS_AUTOCOMPLETE_SLICE,
            ],
      async onQueryStarted(
        { id: bookId, vCardId, kind },
        { dispatch, getState, queryFulfilled }
      ) {
        const patches = removeEntryFromBookCaches(
          dispatch,
          getState,
          bookId,
          vCardId,
          kind
        )
        try {
          await queryFulfilled
        } catch {
          undoEntryCachePatches(patches)
        }
        await (isListKind(kind) ? notifyListDelete : notifyEntryDelete)(
          dispatch,
          { queryFulfilled }
        )
      },
    }),

    updateAddressBook: builder.mutation<
      AddressBook,
      Partial<AddressBook> & { id: string }
    >({
      query: ({ id, ...patch }) => ({
        url: addressBookPath(id),
        method: 'PATCH',
        body: serializeAddressBookPatch(patch),
      }),
      transformResponse: (response: unknown) =>
        normalizeSingleAddressBookResponse(
          response as Parameters<typeof normalizeSingleAddressBookResponse>[0]
        ),
      invalidatesTags: [ADDRESS_BOOKS_SLICE],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await notifyBookUpdate(dispatch, { queryFulfilled })
      },
    }),

    deleteAddressBook: builder.mutation<void, string>({
      query: (id) => ({
        url: addressBookPath(id),
        method: 'DELETE',
      }),
      invalidatesTags: [ADDRESS_BOOKS_SLICE],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await notifyBookDelete(dispatch, { queryFulfilled })
      },
    }),

    addAddressBook: builder.mutation<
      AddressBook,
      Omit<AddressBook, 'id' | 'default'>
    >({
      query: ({ name, description }) => ({
        url: addressBooksCollectionPath(),
        method: 'POST',
        body: serializeAddressBookCreate({ name, description }),
      }),
      transformResponse: (response: unknown) =>
        normalizeSingleAddressBookResponse(
          response as Parameters<typeof normalizeSingleAddressBookResponse>[0]
        ),
      invalidatesTags: [ADDRESS_BOOKS_SLICE],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await notifyBookCreate(dispatch, { queryFulfilled })
      },
    }),

    getAddressBookShare: builder.query<
      AddressBookShareData,
      { bookId: string }
    >({
      query: ({ bookId }) => ({
        url: addressBookShareUrl(bookId),
        method: 'GET',
      }),
      transformResponse: (response: { data: unknown } | unknown) =>
        normalizeAddressBookShareData(unwrapApiData(response)),
      providesTags: (_result, _error, { bookId }) => [
        { type: ADDRESS_BOOK_SHARE_SLICE, id: bookId },
      ],
    }),

    setAddressBookShare: builder.mutation<
      AddressBookShareData,
      { bookId: string; users: AddressBookShareUser[] }
    >({
      query: setAddressBookShareQuery,
      transformResponse: (response: { data: unknown } | unknown) =>
        normalizeAddressBookShareData(unwrapApiData(response)),
      invalidatesTags: (_result, _error, { bookId }) => [
        { type: ADDRESS_BOOK_SHARE_SLICE, id: bookId },
        ADDRESS_BOOK_SHARE_SLICE,
      ],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await notifyBookShare(dispatch, { queryFulfilled })
      },
    }),

    // Deliberately does NOT invalidate ADDRESS_BOOK_SHARE_SLICE: a refetch
    // here would reset the share dialog's local (possibly unsaved) rights
    // edits for other users. The caller patches `subscribed` into its local
    // state directly instead.
    subscribeAddressBookUser: builder.mutation<
      AddressBookShareUser,
      { bookId: string; uid: string }
    >({
      query: ({ bookId, uid }) => ({
        url: addressBookShareSubscribeUrl(bookId, uid),
        method: 'POST',
      }),
      transformResponse: (
        response: { data: AddressBookShareUser } | AddressBookShareUser
      ) => unwrapApiData(response),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await notifyBookSubscribeUser(dispatch, { queryFulfilled })
      },
    }),

    getSharedAddressBookUsers: builder.query<
      SharedAddressBookUsersResponse,
      SharedAddressBookUsersQueryArg
    >({
      query: getSharedAddressBookUsersQuery,
      transformResponse: (
        response:
          | ApiDataResponse<ApiSharedAddressBookUsersResponse>
          | ApiSharedAddressBookUsersResponse,
        meta
      ) =>
        normalizeSharedAddressBookUsersResponse(
          response,
          parseXPaginationFromMeta(meta)
        ),
      providesTags: [SHARED_ADDRESS_BOOK_USERS_TAG],
    }),

    getSharedAddressBooksByOwner: builder.query<SharedAddressBook[], string>({
      query: getSharedAddressBooksByOwnerQuery,
      transformResponse: (
        response:
          | ApiDataResponse<SharedAddressBooksResponse | SharedAddressBook[]>
          | SharedAddressBooksResponse
          | SharedAddressBook[],
        _meta,
        owner
      ) => normalizeSharedAddressBooksResponse(response, owner),
      providesTags: [SHARED_OWNER_ADDRESS_BOOKS_TAG],
    }),

    updateSharedAddressBookSubscription: builder.mutation<
      void,
      SharedAddressBookSubscriptionArg
    >({
      query: updateSharedAddressBookSubscriptionQuery,
      // Only the owners' address book lists show the subscription state; the
      // paginated list of users does not change.
      invalidatesTags: [ADDRESS_BOOKS_SLICE, SHARED_OWNER_ADDRESS_BOOKS_TAG],
      async onQueryStarted(
        { key, subscribe },
        { dispatch, getState, queryFulfilled }
      ) {
        const patches = patchSharedOwnerAddressBooks(
          dispatch,
          getState,
          key,
          subscribe
        )
        queryFulfilled.catch(() => undoEntryCachePatches(patches))
        const notify = subscribe
          ? notifySubscribeSharedBook
          : notifyUnsubscribeSharedBook
        await notify(dispatch, { queryFulfilled })
      },
    }),

    searchContactsAutocomplete: builder.query<
      ContactSuggestion[],
      { q: string }
    >({
      query: ({ q }) => ({
        url: contactsAutocompletePath(),
        params: { q },
      }),
      transformResponse: (response: unknown) =>
        normalizeAutocompleteResponse(response as never),
      keepUnusedDataFor: 30,
      providesTags: [CONTACTS_AUTOCOMPLETE_SLICE],
    }),

    searchGabAutocomplete: builder.query<ContactSuggestion[], { q: string }>({
      query: ({ q }) => ({
        url: contactsGabAutocompletePath(),
        params: { q },
      }),
      transformResponse: (response: unknown) =>
        normalizeAutocompleteResponse(response as never),
      keepUnusedDataFor: 30,
      providesTags: [GAB_AUTOCOMPLETE_SLICE],
    }),

    getAddressBookContactPicker: builder.query<VCard[], string>({
      async queryFn(bookId, api, _extraOptions, baseQuery) {
        const { signal } = api

        if (isLegacyAddressBooksApi()) {
          const result = await baseQuery({
            url: legacyAddressBookEntriesPath(bookId),
            signal,
          })
          if (result.error) return { error: result.error }
          const entries = normalizeContactsList(result.data as VCard[])
          return {
            data: entries.filter((entry) => entry.kind !== 'group'),
          }
        }

        const contactsByKey = await fetchContactLookupMap(bookId, baseQuery, {
          signal,
        })
        return {
          data: Array.from(contactsByKey.values()).filter(
            (entry, index, all) =>
              entry.kind !== 'group' &&
              all.findIndex((item) => item.id === entry.id) === index
          ),
        }
      },
      providesTags: (result, error, bookId) => [vcardBookTag(bookId)],
    }),

    searchAllContacts: builder.query<
      BookEntriesResponse,
      { params?: BookEntriesQueryParams; minSearchLength?: number }
    >({
      async queryFn(
        { params, minSearchLength = 2 },
        _api,
        _extraOptions,
        baseQuery
      ) {
        if (isLegacyAddressBooksApi()) {
          const result = await baseQuery({
            url: withCategories(
              legacyAddressBookEntriesPath('all'),
              params?.categories
            ),
            params: buildListQueryParams(params),
          })
          if (result.error) return { error: result.error }
          const applied = parseLegacyBookEntriesListResponse(
            result.data,
            result.meta as { response?: Response },
            params
          )
          return {
            data: {
              ...applied,
              listTotal: 0,
            },
          }
        }

        const queryParams = buildListQueryParams(params, {
          omitShortSearch: true,
          minSearchLength,
        })
        const result = await baseQuery({
          url: withCategories(allContactsPath(), params?.categories),
          params: queryParams,
        })
        if (result.error) return { error: result.error }

        const pagination = parseXPaginationFromMeta(
          result.meta as { response?: Response }
        )
        const contacts = normalizeContactsList(unwrapApiData(result.data))

        return {
          data: {
            items: contacts,
            total: pagination?.total ?? contacts.length,
            contactTotal: pagination?.total ?? contacts.length,
            listTotal: 0,
            page: pagination?.page ?? params?.page ?? 1,
            pageSize: params?.page_size ?? 20,
            totalPages: pagination?.totalPages ?? 1,
          },
        }
      },
      providesTags: [{ type: ADDRESS_BOOKS_SLICE, id: 'ALL_CONTACTS' }],
    }),

    importAddressBookDocument: builder.mutation<
      { job_id: string },
      { file: File; format: ContactTransferFormat }
    >({
      query: ({ file, format }) => {
        const body = new FormData()
        body.append('file', file)
        return {
          url: addressBookImportPath(),
          method: 'POST',
          params: { format },
          body,
        }
      },
      transformResponse: (response: ContactJobEnqueueResponse) => ({
        job_id: unwrapJobId(response),
      }),
      invalidatesTags: [ADDRESS_BOOKS_SLICE],
    }),

    importContactsDocument: builder.mutation<
      { job_id: string },
      { bookId: string; file: File; format: ContactTransferFormat }
    >({
      query: ({ bookId, file, format }) => {
        const body = new FormData()
        body.append('file', file)
        return {
          url: addressBookContactsImportPath(bookId),
          method: 'POST',
          params: { format },
          body,
        }
      },
      transformResponse: (response: ContactJobEnqueueResponse) => ({
        job_id: unwrapJobId(response),
      }),
      invalidatesTags: (result, error, { bookId }) => [
        { type: ADDRESS_BOOKS_SLICE, id: bookId },
        { type: ADDRESS_BOOKS_SLICE, id: 'ALL_CONTACTS' },
      ],
    }),

    importListsDocument: builder.mutation<
      { job_id: string },
      { bookId: string; file: File; format: ContactTransferFormat }
    >({
      query: ({ bookId, file, format }) => {
        const body = new FormData()
        body.append('file', file)
        return {
          url: addressBookListsImportPath(bookId),
          method: 'POST',
          params: { format },
          body,
        }
      },
      transformResponse: (response: ContactJobEnqueueResponse) => ({
        job_id: unwrapJobId(response),
      }),
      invalidatesTags: (result, error, { bookId }) => [
        { type: ADDRESS_BOOKS_SLICE, id: bookId },
      ],
    }),

    exportAddressBookDocument: builder.mutation<
      { job_id: string },
      { bookId: string; format: ContactTransferFormat }
    >({
      query: ({ bookId, format }) => ({
        url: addressBookExportPath(bookId),
        method: 'GET',
        headers: {
          Accept: CONTACT_EXPORT_ACCEPT[format],
        },
      }),
      transformResponse: (response: ContactJobEnqueueResponse) => ({
        job_id: unwrapJobId(response),
      }),
    }),

    exportContactDocument: builder.mutation<
      { job_id: string },
      { bookId: string; contactId: string; format: ContactTransferFormat }
    >({
      query: ({ bookId, contactId, format }) => ({
        url: addressBookContactExportPath(bookId, contactId),
        method: 'GET',
        headers: {
          Accept: CONTACT_EXPORT_ACCEPT[format],
        },
      }),
      transformResponse: (response: ContactJobEnqueueResponse) => ({
        job_id: unwrapJobId(response),
      }),
    }),

    exportListDocument: builder.mutation<
      { job_id: string },
      { bookId: string; listId: string; format: ContactTransferFormat }
    >({
      query: ({ bookId, listId, format }) => ({
        url: addressBookListExportPath(bookId, listId),
        method: 'GET',
        headers: {
          Accept: CONTACT_EXPORT_ACCEPT[format],
        },
      }),
      transformResponse: (response: ContactJobEnqueueResponse) => ({
        job_id: unwrapJobId(response),
      }),
    }),
  }),
  overrideExisting: false,
})

export const {
  useGetAddressBooksQuery,
  useUpdateAddressBookMutation,
  useGetAddressBookVCardsQuery,
  useGetVCardQuery,
  useUpdateVCardMutation,
  useAddVCardToAddressBookMutation,
  useDeleteVCardFromAddressBookMutation,
  useAddAddressBookMutation,
  useDeleteAddressBookMutation,
  useGetAddressBookShareQuery,
  useLazyGetAddressBookShareQuery,
  useSetAddressBookShareMutation,
  useSubscribeAddressBookUserMutation,
  useGetSharedAddressBookUsersQuery,
  useGetSharedAddressBooksByOwnerQuery,
  useUpdateSharedAddressBookSubscriptionMutation,
  useSearchContactsAutocompleteQuery,
  useLazySearchContactsAutocompleteQuery,
  useSearchGabAutocompleteQuery,
  useLazySearchGabAutocompleteQuery,
  useGetAddressBookContactPickerQuery,
  useSearchAllContactsQuery,
  useImportAddressBookDocumentMutation,
  useImportContactsDocumentMutation,
  useImportListsDocumentMutation,
  useExportAddressBookDocumentMutation,
  useExportContactDocumentMutation,
  useExportListDocumentMutation,
} = injectedEndpoints

export const addressBooksApiEndpoints = injectedEndpoints

export { setAddressBookShareQuery }
