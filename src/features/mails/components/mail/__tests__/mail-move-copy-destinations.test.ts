import type { ImapFolder } from '@/features/mails/mails-types'
import { flattenSelectableFolders } from '../mail-move-copy-destinations'

const t = (key: string) => `translated:${key}`

const folders = [
  {
    name: 'INBOX',
    path: 'INBOX',
    type: 'INBOX',
    subfolders: [
      {
        name: 'Work',
        path: 'INBOX/Work',
        type: 'NORMAL',
      },
    ],
  },
  {
    name: 'Corbeille',
    path: 'Corbeille',
    type: 'TRASH',
  },
] as unknown as ImapFolder[]

describe('flattenSelectableFolders', () => {
  it('labels special folders, and the chains they start, with their translation', () => {
    expect(flattenSelectableFolders(folders, '', t)).toEqual([
      { path: 'INBOX', label: 'translated:folders.inbox.string' },
      { path: 'INBOX/Work', label: 'translated:folders.inbox.string / Work' },
      { path: 'Corbeille', label: 'translated:folders.trash.string' },
    ])
  })
})
