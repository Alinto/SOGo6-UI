import type { BookEntriesResponse } from '../../address-books-api-types'
import type { VCard } from '../../address-books-types'

const mockSelectCachedArgsForQuery = jest.fn()
const mockUpdateQueryData = jest.fn()

jest.mock('@/lib/redux/api/api-slice', () => ({
  apiSlice: {
    util: {
      selectCachedArgsForQuery: (...args: unknown[]) =>
        mockSelectCachedArgsForQuery(...args),
      updateQueryData: (...args: unknown[]) => mockUpdateQueryData(...args),
    },
  },
}))

import {
  patchAllBookEntryCaches,
  patchVCardDetailCache,
  upsertEntryInBookCaches,
} from '../address-books-cache-updates'

const baseContact: VCard = {
  id: 'c1',
  version: '4.0',
  firstName: 'Alice',
  lastName: 'Martin',
  kind: 'individual',
}

function createDraft(): BookEntriesResponse {
  return {
    items: [{ ...baseContact }],
    total: 1,
    contactTotal: 1,
    listTotal: 0,
    page: 1,
    totalPages: 1,
  }
}

describe('address-books-cache-updates', () => {
  const mockDispatch = jest.fn()
  const mockGetState = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    mockDispatch.mockImplementation((action: unknown) => action)
    mockGetState.mockReturnValue({})
  })

  describe('patchAllBookEntryCaches', () => {
    it('patches only cached queries for the requested book', () => {
      mockSelectCachedArgsForQuery.mockReturnValue([
        { bookId: 'work', params: { page: 1 } },
        'other-book',
        'work',
      ])

      const undos = [{ undo: jest.fn() }, { undo: jest.fn() }]
      mockUpdateQueryData
        .mockReturnValueOnce(undos[0])
        .mockReturnValueOnce(undos[1])

      const recipe = jest.fn()
      const result = patchAllBookEntryCaches(
        mockDispatch,
        mockGetState,
        'work',
        recipe
      )

      expect(mockUpdateQueryData).toHaveBeenCalledTimes(2)
      expect(mockUpdateQueryData).toHaveBeenCalledWith(
        'getAddressBookVCards',
        { bookId: 'work', params: { page: 1 } },
        recipe
      )
      expect(mockUpdateQueryData).toHaveBeenCalledWith(
        'getAddressBookVCards',
        'work',
        recipe
      )
      expect(result).toEqual(undos)
    })
  })

  describe('upsertEntryInBookCaches', () => {
    it('updates an existing entry in place', () => {
      mockSelectCachedArgsForQuery.mockReturnValue(['work'])
      mockUpdateQueryData.mockImplementation((_endpoint, _arg, recipe) => {
        const draft = createDraft()
        recipe(draft)
        expect(draft.items[0].firstName).toBe('Alicia')
        expect(draft.total).toBe(1)
        return { undo: jest.fn() }
      })

      upsertEntryInBookCaches(mockDispatch, mockGetState, 'work', {
        ...baseContact,
        firstName: 'Alicia',
      })
    })

    it('does not insert a new entry nor change the totals (the list refetches)', () => {
      mockSelectCachedArgsForQuery.mockReturnValue(['work'])
      mockUpdateQueryData.mockImplementation((_endpoint, _arg, recipe) => {
        const draft = createDraft()
        recipe(draft)
        expect(draft.items).toHaveLength(1)
        expect(draft.items[0].id).toBe('c1')
        expect(draft.total).toBe(1)
        expect(draft.contactTotal).toBe(1)
        expect(draft.listTotal).toBe(0)
        return { undo: jest.fn() }
      })

      upsertEntryInBookCaches(mockDispatch, mockGetState, 'work', {
        id: 'c2',
        version: '4.0',
        firstName: 'Bob',
        lastName: 'Smith',
        kind: 'individual',
      })
      expect(mockUpdateQueryData).toHaveBeenCalledTimes(1)
    })
  })

  describe('patchVCardDetailCache', () => {
    it('patches every cached detail of the entry, whatever its kind arg', () => {
      const patch = { undo: jest.fn() }
      const recipe = jest.fn()
      mockSelectCachedArgsForQuery.mockReturnValue([
        { book_id: 'work', id: 'c1' },
        { book_id: 'work', id: 'c1', kind: 'individual' },
        { book_id: 'work', id: 'c2' },
        { book_id: 'home', id: 'c1' },
      ])
      mockUpdateQueryData.mockReturnValue(patch)

      const result = patchVCardDetailCache(
        mockDispatch,
        mockGetState,
        { book_id: 'work', id: 'c1' },
        recipe
      )

      expect(mockSelectCachedArgsForQuery).toHaveBeenCalledWith(
        expect.anything(),
        'getVCard'
      )
      expect(mockUpdateQueryData).toHaveBeenCalledTimes(2)
      expect(mockUpdateQueryData).toHaveBeenCalledWith(
        'getVCard',
        { book_id: 'work', id: 'c1', kind: 'individual' },
        recipe
      )
      expect(result).toEqual([patch, patch])
    })
  })
})
