import { nameSelector } from '../utils'

describe('nameSelector', () => {
  it('returns "folders.inbox.string" for "inbox" (case insensitive)', () => {
    expect(nameSelector('inbox')).toBe('folders.inbox.string')
    expect(nameSelector('INBOX')).toBe('folders.inbox.string')
    expect(nameSelector('Inbox')).toBe('folders.inbox.string')
  })

  it('returns "folders.sent.string" for "sent"', () => {
    expect(nameSelector('sent')).toBe('folders.sent.string')
    expect(nameSelector('SENT')).toBe('folders.sent.string')
  })

  it('returns "folders.drafts.string" for "drafts"', () => {
    expect(nameSelector('drafts')).toBe('folders.drafts.string')
  })

  it('returns "folders.trash.string" for "trash"', () => {
    expect(nameSelector('trash')).toBe('folders.trash.string')
  })

  it('returns "folders.junk.string" for "junk"', () => {
    expect(nameSelector('junk')).toBe('folders.junk.string')
  })

  it('returns undefined for unmatched names', () => {
    expect(nameSelector('Custom Folder')).toBeUndefined()
    expect(nameSelector('')).toBeUndefined()
  })
})
