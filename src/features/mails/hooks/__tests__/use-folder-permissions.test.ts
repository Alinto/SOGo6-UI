import { renderHook } from '@testing-library/react'
import type { ImapFolder } from '../../mails-types'
import {
  FULL_FOLDER_PERMISSIONS,
  NO_FOLDER_PERMISSIONS,
} from '../../utils/folder-permissions'

const mockUseGetFoldersQuery = jest.fn()

jest.mock('../../store/mails-api', () => ({
  useGetFoldersQuery: (...args: unknown[]) => mockUseGetFoldersQuery(...args),
}))

import {
  useFolderPermissions,
  useFolderPermissionsResolver,
} from '../use-folder-permissions'

function folder(overrides: Partial<ImapFolder>): ImapFolder {
  return {
    name: 'INBOX',
    path: 'INBOX',
    unseen_count: 0,
    messages: 0,
    flags: [],
    delimiter: '/',
    readOnly: false,
    selectable: true,
    ...overrides,
  }
}

const readOnlyShared = folder({
  name: 'Shared',
  path: 'shared/bob/Shared',
  rights: { userCanViewFolder: 1, userCanReadMails: 1 },
})
const legacyFolder = folder({ name: 'Legacy', path: 'Legacy' })

describe('useFolderPermissionsResolver', () => {
  beforeEach(() => {
    mockUseGetFoldersQuery.mockReturnValue({
      data: [readOnlyShared, legacyFolder],
    })
  })

  it('grants no right while the folder tree is not loaded', () => {
    mockUseGetFoldersQuery.mockReturnValue({ data: undefined })
    const { result } = renderHook(() => useFolderPermissionsResolver('0'))

    expect(result.current.forFolder('shared/bob/Shared')).toEqual(
      NO_FOLDER_PERMISSIONS
    )
    expect(result.current.forFolders(['shared/bob/Shared'])).toEqual(
      NO_FOLDER_PERMISSIONS
    )
  })

  it('grants no right on a folder missing from the tree', () => {
    const { result } = renderHook(() => useFolderPermissionsResolver('0'))

    expect(result.current.forFolder('Unknown')).toEqual(NO_FOLDER_PERMISSIONS)
    expect(result.current.forFolder(undefined)).toEqual(NO_FOLDER_PERMISSIONS)
  })

  it('derives the rights of a known folder', () => {
    const { result } = renderHook(() => useFolderPermissionsResolver('0'))
    const permissions = result.current.forFolder('shared/bob/Shared')

    expect(permissions.canRead).toBe(true)
    expect(permissions.canDelete).toBe(false)
    expect(permissions.canMoveOut).toBe(false)
  })

  it('keeps full rights for a known folder sent without rights (legacy)', () => {
    const { result } = renderHook(() => useFolderPermissionsResolver('0'))

    expect(result.current.forFolder('Legacy')).toEqual(FULL_FOLDER_PERMISSIONS)
  })
})

describe('useFolderPermissions', () => {
  it('grants no right while the folder tree is not loaded', () => {
    mockUseGetFoldersQuery.mockReturnValue({ data: undefined })
    const { result } = renderHook(() => useFolderPermissions('0', 'INBOX'))

    expect(result.current).toEqual(NO_FOLDER_PERMISSIONS)
  })

  it('grants no right on a folder missing from the tree', () => {
    mockUseGetFoldersQuery.mockReturnValue({ data: [legacyFolder] })
    const { result } = renderHook(() => useFolderPermissions('0', 'Unknown'))

    expect(result.current).toEqual(NO_FOLDER_PERMISSIONS)
  })
})
