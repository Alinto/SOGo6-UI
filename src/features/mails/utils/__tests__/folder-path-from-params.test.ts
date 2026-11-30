import {
  folderPathFromParams,
  getFolderDisplayName,
  getFolderLabel,
} from '../folder-path-from-params'

describe('folderPathFromParams', () => {
  it('decodes encoded subfolder paths', () => {
    expect(folderPathFromParams('INBOX%2Fnewsub')).toBe('INBOX/newsub')
  })

  it('joins array segments', () => {
    expect(folderPathFromParams(['Archive', 'Old'])).toBe('Archive/Old')
  })

  it('returns empty string when folder is undefined', () => {
    expect(folderPathFromParams(undefined)).toBe('')
  })
})

describe('getFolderDisplayName', () => {
  const t = (key: string) => `translated:${key}`

  it('translates system folders', () => {
    expect(getFolderDisplayName('INBOX', t)).toBe(
      'translated:folders.inbox.string'
    )
  })

  it('shows leaf name for subfolders', () => {
    expect(getFolderDisplayName('INBOX/newsub', t)).toBe('newsub')
  })

  it('shows custom top-level folder name as-is', () => {
    expect(getFolderDisplayName('My Projects', t)).toBe('My Projects')
  })
})

describe('getFolderLabel', () => {
  const t = (key: string) => `translated:${key}`

  it('translates special folders by type, whatever their IMAP name', () => {
    expect(getFolderLabel({ name: 'Sent Items', type: 'SENT' }, t)).toBe(
      'translated:folders.sent.string'
    )
    expect(getFolderLabel({ name: 'Brouillons', type: 'DRAFTS' }, t)).toBe(
      'translated:folders.drafts.string'
    )
    expect(getFolderLabel({ name: 'Modèles', type: 'TEMPLATE' }, t)).toBe(
      'translated:folders.template.string'
    )
  })

  it('keeps the name of a normal folder, even when it looks special', () => {
    expect(getFolderLabel({ name: 'Trash', type: 'NORMAL' }, t)).toBe('Trash')
    expect(getFolderLabel({ name: 'Work' }, t)).toBe('Work')
  })
})
