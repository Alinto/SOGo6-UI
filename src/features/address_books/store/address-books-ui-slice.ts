import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { ContactSortField } from '../address-books-api-types'
import type {
  AddressBookShareRights,
  ContactMember,
  VCard,
} from '../address-books-types'

export type ContactSortOrder = 'asc' | 'desc'

export const DEFAULT_BOOK_PAGE_SIZE = 50

export interface AddressBooksUiState {
  isFormOpen: boolean
  editingContactId: string | null
  formBookId: string | null
  prefillContact: Partial<VCard> | null
  // Go to the new contact page after creating it (off when the form is
  // opened from another screen, e.g. a compose recipient card).
  openContactAfterCreate: boolean
  isListFormOpen: boolean
  editingListId: string | null
  prefillListMembers: ContactMember[] | null
  searchQuery: string
  sortOrder: ContactSortOrder
  sortBy: ContactSortField
  page: number
  pageSize: number
  /** Checked labels of the sidebar filter: entries having any of them. */
  labelFilter: string[]
  rightsByBook: Record<string, AddressBookShareRights> //Rights of the connected user per address book
}

const initialState: AddressBooksUiState = {
  isFormOpen: false,
  editingContactId: null,
  formBookId: null,
  prefillContact: null,
  openContactAfterCreate: true,
  isListFormOpen: false,
  editingListId: null,
  prefillListMembers: null,
  searchQuery: '',
  sortOrder: 'asc',
  sortBy: 'display_name',
  page: 1,
  pageSize: DEFAULT_BOOK_PAGE_SIZE,
  labelFilter: [],
  rightsByBook: {},
}

const addressBooksUiSlice = createSlice({
  name: 'addressBooksUi',
  initialState,
  reducers: {
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload
      state.page = 1
    },
    toggleSortOrder: (state) => {
      state.sortOrder = state.sortOrder === 'asc' ? 'desc' : 'asc'
      state.page = 1
    },
    setSortBy: (state, action: PayloadAction<ContactSortField>) => {
      state.sortBy = action.payload
      state.page = 1
    },
    setPage: (state, action: PayloadAction<number>) => {
      state.page = Math.max(1, action.payload)
    },
    setPageSize: (state, action: PayloadAction<number>) => {
      state.pageSize = action.payload
      state.page = 1
    },
    toggleLabelFilter: (state, action: PayloadAction<string>) => {
      const name = action.payload
      state.labelFilter = state.labelFilter.includes(name)
        ? state.labelFilter.filter((label) => label !== name)
        : [...state.labelFilter, name]
      state.page = 1
    },
    clearLabelFilter: (state) => {
      state.labelFilter = []
      state.page = 1
    },
    /**
     * Keeps only the filtered labels that still exist (compared without
     * case): a label removed from the preferences can no longer be unchecked.
     */
    retainLabelFilter: (state, action: PayloadAction<string[]>) => {
      const existing = new Set(action.payload.map((name) => name.toLowerCase()))
      const kept = state.labelFilter.filter((name) =>
        existing.has(name.toLowerCase())
      )
      if (kept.length !== state.labelFilter.length) {
        state.labelFilter = kept
        state.page = 1
      }
    },
    setBookRights: (
      state,
      action: PayloadAction<{
        bookId: string
        rights?: AddressBookShareRights
      }>
    ) => {
      const { bookId, rights } = action.payload
      if (rights) {
        state.rightsByBook[bookId] = rights
      } else {
        delete state.rightsByBook[bookId]
      }
    },
    openCreateForm: (
      state,
      action: PayloadAction<
        | {
            bookId?: string
            prefill?: Partial<VCard>
            openContactAfterCreate?: boolean
          }
        | undefined
      >
    ) => {
      state.isFormOpen = true
      state.editingContactId = null
      state.prefillContact = action.payload?.prefill ?? null
      state.openContactAfterCreate =
        action.payload?.openContactAfterCreate ?? true
      if (action.payload?.bookId) {
        state.formBookId = action.payload.bookId
      }
    },
    openEditForm: (
      state,
      action: PayloadAction<{ contactId: string; bookId: string }>
    ) => {
      state.isFormOpen = true
      state.editingContactId = action.payload.contactId
      state.formBookId = action.payload.bookId
      state.prefillContact = null
    },
    closeForm: (state) => {
      state.isFormOpen = false
      state.editingContactId = null
      state.prefillContact = null
      state.openContactAfterCreate = true
    },
    setFormBookId: (state, action: PayloadAction<string | null>) => {
      state.formBookId = action.payload
    },
    openCreateListForm: (
      state,
      action: PayloadAction<
        { bookId?: string; members?: ContactMember[] } | undefined
      >
    ) => {
      state.isListFormOpen = true
      state.editingListId = null
      state.prefillListMembers = action.payload?.members ?? null
      if (action.payload?.bookId) {
        state.formBookId = action.payload.bookId
      }
    },
    openEditListForm: (
      state,
      action: PayloadAction<{ listId: string; bookId: string }>
    ) => {
      state.isListFormOpen = true
      state.editingListId = action.payload.listId
      state.formBookId = action.payload.bookId
      state.prefillListMembers = null
    },
    closeListForm: (state) => {
      state.isListFormOpen = false
      state.editingListId = null
      state.prefillListMembers = null
    },
  },
})

export const {
  setSearchQuery,
  toggleSortOrder,
  setSortBy,
  setPage,
  setPageSize,
  toggleLabelFilter,
  clearLabelFilter,
  retainLabelFilter,
  setBookRights,
  openCreateForm,
  openEditForm,
  closeForm,
  setFormBookId,
  openCreateListForm,
  openEditListForm,
  closeListForm,
} = addressBooksUiSlice.actions

export const selectAddressBooksUi = (state: {
  addressBooksUi: AddressBooksUiState
}) => state.addressBooksUi

export const selectBookRights = (
  state: { addressBooksUi: AddressBooksUiState },
  bookId: string | null | undefined
): AddressBookShareRights | undefined =>
  bookId ? state.addressBooksUi.rightsByBook[bookId] : undefined

export const selectRightsByBook = (state: {
  addressBooksUi: AddressBooksUiState
}) => state.addressBooksUi.rightsByBook

export default addressBooksUiSlice.reducer
