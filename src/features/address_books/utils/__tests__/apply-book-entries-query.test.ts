import type { VCard } from '../../address-books-types'
import {
  applyBookEntriesQuery,
  parseBookEntriesQueryFromSearchParams,
} from '../apply-book-entries-query'

const baseContact = (overrides: Partial<VCard> = {}): VCard => ({
  id: '1',
  version: '4.0',
  firstName: 'Alice',
  lastName: 'Martin',
  emails: ['alice@example.com'],
  ...overrides,
})

describe('applyBookEntriesQuery', () => {
  const roster = [
    baseContact({ id: '1', firstName: 'John', lastName: 'Doe' }),
    baseContact({
      id: '2',
      firstName: 'Jane',
      lastName: 'Smith',
      emails: ['jane@example.com'],
    }),
    baseContact({
      id: 'list-1',
      kind: 'group',
      firstName: 'Team John',
      lastName: '',
      members: [],
    }),
  ]

  it('filters contacts by search term', () => {
    const result = applyBookEntriesQuery(roster, { search: 'joh' })

    expect(result.items).toHaveLength(2)
    expect(result.items.map((item) => item.id)).toEqual(['list-1', '1'])
    expect(result.contactTotal).toBe(1)
    expect(result.listTotal).toBe(1)
  })

  it('paginates contacts and lists with the same page window', () => {
    const manyContacts = Array.from({ length: 3 }, (_, index) =>
      baseContact({
        id: `c-${index}`,
        firstName: `User${index}`,
        lastName: 'Test',
      })
    )

    const result = applyBookEntriesQuery([...manyContacts, roster[2]], {
      page: 2,
      page_size: 2,
    })

    expect(result.contactTotal).toBe(3)
    expect(result.totalPages).toBe(2)
    expect(result.page).toBe(2)
    expect(result.items.filter((item) => item.kind !== 'group')).toHaveLength(1)
  })

  it('sorts contacts by last name descending', () => {
    const result = applyBookEntriesQuery(roster, {
      sort_by: 'last_name',
      sort_order: 'desc',
    })

    expect(
      result.items.filter((item) => item.kind !== 'group').map((item) => item.lastName)
    ).toEqual(['Smith', 'Doe'])
  })
})

describe('parseBookEntriesQueryFromSearchParams', () => {
  it('maps URL search params to query args', () => {
    const params = parseBookEntriesQueryFromSearchParams(
      new URLSearchParams(
        'search=joh&page=2&page_size=25&sort_by=last_name&sort_order=desc'
      )
    )

    expect(params).toEqual({
      search: 'joh',
      page: 2,
      page_size: 25,
      sort_by: 'last_name',
      sort_order: 'desc',
    })
  })
})

describe('label filter', () => {
  const entries: VCard[] = [
    baseContact({ id: '1', firstName: 'John', categories: ['CONTACT_FRIEND'] }),
    baseContact({ id: '2', firstName: 'Jane', categories: ['Perso', 'CONTACT_VIP'] }),
    baseContact({ id: '3', firstName: 'Joe' }),
    baseContact({ id: 'list-1', kind: 'group', firstName: 'Team', members: [] }),
  ]

  it('keeps the entries having any of the labels, lists excluded', () => {
    const result = applyBookEntriesQuery(entries, {
      categories: ['CONTACT_FRIEND', 'CONTACT_VIP'],
    })
    expect(result.items.map((item) => item.id).sort()).toEqual(['1', '2'])
    expect(result.contactTotal).toBe(2)
    expect(result.listTotal).toBe(0)
  })

  it('compares the labels exactly', () => {
    const result = applyBookEntriesQuery(entries, { categories: ['perso'] })
    expect(result.items).toEqual([])
  })

  it('combines the labels with the search', () => {
    const result = applyBookEntriesQuery(entries, {
      search: 'jane',
      categories: ['CONTACT_FRIEND', 'CONTACT_VIP'],
    })
    expect(result.items.map((item) => item.id)).toEqual(['2'])
  })

  it('reads the repeated categories parameter', () => {
    const params = parseBookEntriesQueryFromSearchParams(
      new URLSearchParams('categories=CONTACT_FRIEND&categories=Perso&categories=')
    )
    expect(params.categories).toEqual(['CONTACT_FRIEND', 'Perso'])
  })
})

describe('applyBookEntriesQuery: labels', () => {
  const entries = [
    baseContact({ id: '1', firstName: 'John', categories: ['CONTACT_FRIEND'] }),
    baseContact({ id: '2', firstName: 'Jane', categories: ['Perso', 'X'] }),
    baseContact({ id: '3', firstName: 'Joe' }),
    baseContact({ id: 'list-1', kind: 'group', firstName: 'Team', members: [] }),
  ]

  it('keeps the contacts having any of the labels, and no list', () => {
    const result = applyBookEntriesQuery(entries, {
      categories: ['CONTACT_FRIEND', 'Perso'],
    })
    expect(result.items.map((item) => item.id).sort()).toEqual(['1', '2'])
    expect(result.contactTotal).toBe(2)
    expect(result.listTotal).toBe(0)
  })

  it('compares the labels exactly', () => {
    const result = applyBookEntriesQuery(entries, { categories: ['perso'] })
    expect(result.items).toHaveLength(0)
  })

  it('combines the labels with the search', () => {
    const result = applyBookEntriesQuery(entries, {
      search: 'jane',
      categories: ['CONTACT_FRIEND', 'Perso'],
    })
    expect(result.items.map((item) => item.id)).toEqual(['2'])
  })

  it('reads repeated categories parameters', () => {
    const params = parseBookEntriesQueryFromSearchParams(
      new URLSearchParams('categories=CONTACT_FRIEND&categories=Perso&page=2')
    )
    expect(params.categories).toEqual(['CONTACT_FRIEND', 'Perso'])
    expect(
      parseBookEntriesQueryFromSearchParams(new URLSearchParams('page=1'))
        .categories
    ).toBeUndefined()
  })
})
