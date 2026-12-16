'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { SearchIcon, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useEffect, useState } from 'react'
import {
  selectAddressBooksUi,
  setSearchQuery,
} from '../store/address-books-ui-slice'

function ContactsSearch() {
  const t = useTranslations('ADDRESS_BOOKS_LIST')
  const dispatch = useAppDispatch()
  const searchQuery = useAppSelector(
    (state) => selectAddressBooksUi(state).searchQuery
  )
  const [searchInput, setSearchInput] = useState(searchQuery)

  useEffect(() => {
    setSearchInput(searchQuery)
  }, [searchQuery])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      dispatch(setSearchQuery(searchInput))
    }, 300)
    return () => window.clearTimeout(timer)
  }, [dispatch, searchInput])

  const clearSearch = () => {
    setSearchInput('')
    // Right away, not after the debounce.
    dispatch(setSearchQuery(''))
  }

  return (
    <div className="relative w-full">
      <Input
        type="search"
        className="text-foreground caret-foreground pr-9 placeholder:text-transparent [&::-webkit-search-cancel-button]:hidden"
        placeholder={t('search_placeholder.string')}
        aria-label={t('search_placeholder.string')}
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && searchInput) {
            e.preventDefault()
            clearSearch()
          }
        }}
        data-testid="contacts-search"
        autoComplete="off"
      />
      {!searchInput && (
        <div className="text-muted-foreground pointer-events-none absolute inset-0 flex items-center gap-2 px-3 text-sm">
          <SearchIcon className="size-4 shrink-0 opacity-70" aria-hidden />
          {t('search_placeholder.string')}
        </div>
      )}
      {searchInput && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-muted-foreground absolute top-1/2 right-1 h-7 w-7 -translate-y-1/2"
          onClick={clearSearch}
          aria-label={t('clear_search.string')}
        >
          <X className="h-4 w-4" aria-hidden />
        </Button>
      )}
    </div>
  )
}

export default memo(ContactsSearch)
