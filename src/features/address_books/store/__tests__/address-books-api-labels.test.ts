import { configureStore } from '@reduxjs/toolkit'

const mockBaseQuery = jest.fn()
const mockIsUsingFakeApi = jest.fn(() => false)

jest.mock('@/lib/env-service', () => ({
  ...jest.requireActual('@/lib/env-service'),
  isUsingFakeApi: () => mockIsUsingFakeApi(),
}))

// Replace the real apiSlice (env lookup, auth, semaphore) with one backed by a mocked base query.
jest.mock('@/lib/redux/api/api-slice', () => {
  const actual = jest.requireActual('@/lib/redux/api/api-slice')
  const { createApi } = jest.requireActual('@reduxjs/toolkit/query/react')
  return {
    ...actual,
    apiSlice: createApi({
      reducerPath: 'api',
      tagTypes: [
        actual.ADDRESS_BOOKS_SLICE,
        actual.ADDRESS_BOOK_SHARE_SLICE,
        actual.SHARED_ADDRESS_BOOKS_SLICE,
        actual.VCARD_SLICE,
      ],
      baseQuery: (...args: unknown[]) => mockBaseQuery(...args),
      endpoints: () => ({}),
    }),
  }
})

import { apiSlice } from '@/lib/redux/api/api-slice'

import '../address-books-api'

type Initiate = (arg: unknown) => { unwrap: () => Promise<unknown> }

const endpoints = apiSlice.endpoints as unknown as Record<
  string,
  { initiate: Initiate }
>

function setupStore() {
  return configureStore({
    reducer: { [apiSlice.reducerPath]: apiSlice.reducer },
    middleware: (getDefault) =>
      getDefault({ serializableCheck: false }).concat(apiSlice.middleware),
  })
}

/** Runs a query to its end. */
const load = (endpoint: string, arg: unknown) =>
  (
    setupStore().dispatch(
      endpoints[endpoint].initiate(arg) as never
    ) as unknown as ReturnType<Initiate>
  ).unwrap()

const requestedUrls = () =>
  mockBaseQuery.mock.calls.map(([args]) => (args as { url: string }).url)

describe('address book entries: label filter', () => {
  beforeEach(() => {
    mockBaseQuery.mockReset()
    mockBaseQuery.mockResolvedValue({ data: { data: { contacts: [] } } })
    mockIsUsingFakeApi.mockReturnValue(false)
  })

  it('sends one categories parameter per label and skips the lists', async () => {
    await load('getAddressBookVCards', {
      bookId: 'ab-1',
      params: { page: 1, categories: ['CONTACT_FRIEND', 'Perso'] },
    })

    // Distribution lists carry no label: only the contacts are requested.
    expect(requestedUrls()).toEqual([
      'addressbooks/ab-1/contacts?categories=CONTACT_FRIEND&categories=Perso',
    ])
  })

  it('requests the lists when no label is checked', async () => {
    await load('getAddressBookVCards', {
      bookId: 'ab-2',
      params: { page: 1 },
    })

    expect(requestedUrls()).toEqual([
      'addressbooks/ab-2/contacts',
      'addressbooks/ab-2/lists',
    ])
  })

  it('filters the transverse contact list by label', async () => {
    await load('searchAllContacts', {
      params: { page: 1, categories: ['CONTACT_VIP'] },
    })

    expect(requestedUrls()).toEqual(['contacts?categories=CONTACT_VIP'])
  })

  it('sends the labels to the fake API', async () => {
    mockIsUsingFakeApi.mockReturnValue(true)
    mockBaseQuery.mockResolvedValue({ data: [] })
    await load('getAddressBookVCards', {
      bookId: 'ab-3',
      params: { categories: ['CONTACT_FRIEND'] },
    })

    expect(requestedUrls()).toEqual([
      'address_books/ab-3?categories=CONTACT_FRIEND',
    ])
  })
})
