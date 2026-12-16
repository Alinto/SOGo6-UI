import { apiSlice } from '@/lib/redux/api/api-slice'
import type { AppDispatch, RootState } from '@/lib/redux/store'
import type {
  BookEntriesQueryParams,
  BookEntriesResponse,
} from '../address-books-api-types'
import type { SharedAddressBook, VCard } from '../address-books-types'

type GetAddressBookVCardsArg =
  | { bookId: string; params?: BookEntriesQueryParams }
  | string

type PatchUndo = { undo: () => void }

function getBookIdFromArg(arg: GetAddressBookVCardsArg | string): string {
  return typeof arg === 'string' ? arg : arg.bookId
}

export function patchAllBookEntryCaches(
  dispatch: AppDispatch,
  getState: () => RootState,
  bookId: string,
  recipe: (draft: BookEntriesResponse) => void
): PatchUndo[] {
  const cachedArgs = apiSlice.util.selectCachedArgsForQuery(
    getState(),
    'getAddressBookVCards'
  ) as Array<GetAddressBookVCardsArg | string>

  const undos: PatchUndo[] = []
  for (const arg of cachedArgs) {
    if (getBookIdFromArg(arg) !== bookId) continue
    const patch = dispatch(
      apiSlice.util.updateQueryData('getAddressBookVCards', arg, recipe)
    ) as PatchUndo
    undos.push(patch)
  }
  return undos
}

export function undoEntryCachePatches(patches: PatchUndo[]): void {
  for (const patch of patches) {
    patch.undo()
  }
}

/**
 * Replaces an entry in the cached pages that already show it. A new entry is
 * not inserted: its place depends on the sort, the search and the page, so
 * the caller refetches the book's entries instead.
 */
export function upsertEntryInBookCaches(
  dispatch: AppDispatch,
  getState: () => RootState,
  bookId: string,
  entry: VCard
): PatchUndo[] {
  return patchAllBookEntryCaches(dispatch, getState, bookId, (draft) => {
    const index = draft.items.findIndex((item) => item.id === entry.id)
    if (index >= 0) {
      draft.items[index] = { ...draft.items[index], ...entry }
    }
  })
}

export function removeEntryFromBookCaches(
  dispatch: AppDispatch,
  getState: () => RootState,
  bookId: string,
  entryId: string,
  kind?: VCard['kind']
): PatchUndo[] {
  return patchAllBookEntryCaches(dispatch, getState, bookId, (draft) => {
    const index = draft.items.findIndex((item) => item.id === entryId)
    if (index < 0) return
    const removed = draft.items[index]
    draft.items.splice(index, 1)
    draft.total = Math.max(0, (draft.total ?? 1) - 1)
    if ((kind ?? removed.kind) === 'group') {
      draft.listTotal = Math.max(0, (draft.listTotal ?? 1) - 1)
    } else {
      draft.contactTotal = Math.max(0, (draft.contactTotal ?? 1) - 1)
    }
  })
}

/** apiSlice is typed with empty endpoints; injected names are not on its util. */
const selectCachedArgsByName = apiSlice.util
  .selectCachedArgsForQuery as unknown as (
  state: unknown,
  endpointName: string
) => unknown[]

const updateQueryDataByName = apiSlice.util.updateQueryData as unknown as <T>(
  endpointName: string,
  arg: unknown,
  updateRecipe: (draft: T) => void
) => Parameters<AppDispatch>[0]

/**
 * Shows the new subscription state in every cached owner's address book list
 * right away, so the dialog's button does not flip back while the list
 * refetches.
 */
export function patchSharedOwnerAddressBooks(
  dispatch: AppDispatch,
  getState: () => RootState,
  key: string,
  subscribed: boolean
): PatchUndo[] {
  const owners = selectCachedArgsByName(
    getState(),
    'getSharedAddressBooksByOwner'
  ) as string[]

  return owners.map(
    (owner) =>
      dispatch(
        updateQueryDataByName<SharedAddressBook[]>(
          'getSharedAddressBooksByOwner',
          owner,
          (draft) => {
            for (const book of draft) {
              if (book.key === key) book.subscribed = subscribed
            }
          }
        )
      ) as unknown as PatchUndo
  )
}

/**
 * Patches every cached detail of an entry, whatever `kind` the query was
 * called with (the list item and the URL do not always pass it).
 */
export function patchVCardDetailCache(
  dispatch: AppDispatch,
  getState: () => RootState,
  args: { book_id: string; id: string },
  recipe: (draft: VCard) => void
): PatchUndo[] {
  const cachedArgs = selectCachedArgsByName(getState(), 'getVCard') as Array<{
    book_id: string
    id: string
    kind?: VCard['kind']
  }>

  return cachedArgs
    .filter((arg) => arg.book_id === args.book_id && arg.id === args.id)
    .map(
      (arg) =>
        dispatch(
          apiSlice.util.updateQueryData('getVCard', arg, recipe)
        ) as PatchUndo
    )
}
