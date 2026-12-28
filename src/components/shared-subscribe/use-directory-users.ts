'use client'

import {
  SHARE_USER_SEARCH_MIN_LENGTH,
  useShareUserSuggestions,
} from '@/features/address_books/hooks/use-share-user-suggestions'
import { useMemo } from 'react'
import type { SharedSubscribeUser, SharedSubscribeUsersResult } from './types'

/**
 * People the user can see in the directory (global address books), the user
 * excluded: the owners whose shared items the subscribe dialogs can list.
 */
export function useDirectoryUsers(
  search: string,
  skip: boolean
): SharedSubscribeUsersResult {
  const { suggestions, isFetching, isError } = useShareUserSuggestions(
    search,
    skip
  )
  const users = useMemo(
    () =>
      suggestions.map(
        (suggestion): SharedSubscribeUser => ({
          owner: suggestion.uid,
          email: suggestion.email,
          name: suggestion.name,
        })
      ),
    [suggestions]
  )
  return {
    users,
    isFetching,
    isError,
    minLength: SHARE_USER_SEARCH_MIN_LENGTH,
  }
}
