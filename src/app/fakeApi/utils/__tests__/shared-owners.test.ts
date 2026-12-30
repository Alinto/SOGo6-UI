import { decodeOwnerParam } from '../shared-owners'

describe('shared-owners', () => {
  it('decodes an encoded owner and keeps a decoded one', () => {
    expect(decodeOwnerParam('admin%40example.com')).toBe('admin@example.com')
    expect(decodeOwnerParam('admin@example.com')).toBe('admin@example.com')
    expect(decodeOwnerParam('100%')).toBe('100%')
  })
})
