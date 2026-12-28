import { decodeOwnerParam, paginationHeaders } from '../shared-owners'

describe('shared-owners', () => {
  it('serializes the pagination into the X-Pagination header', () => {
    expect(paginationHeaders({ total: 2, page: 1 })).toEqual({
      'X-Pagination': '{"total":2,"page":1}',
    })
  })

  it('decodes an encoded owner and keeps a decoded one', () => {
    expect(decodeOwnerParam('admin%40example.com')).toBe('admin@example.com')
    expect(decodeOwnerParam('admin@example.com')).toBe('admin@example.com')
    expect(decodeOwnerParam('100%')).toBe('100%')
  })
})
