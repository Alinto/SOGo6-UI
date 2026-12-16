import { useTranslations } from 'next-intl'
import { useCallback } from 'react'

/** Name the server gives the default address book (`DEFAULT_ADDRESSBOOK_NAME`). */
export const SERVER_DEFAULT_ADDRESS_BOOK_NAME = 'Personal contacts'

type NamedBook = { name: string; default?: boolean }

/**
 * Display name of an address book: the server default name is translated,
 * a name the user chose is shown as is.
 */
export function useAddressBookName() {
  const t = useTranslations('ADDRESS_BOOKS_SIDEBAR')
  const defaultName = t('default_book_name.string')
  return useCallback(
    (book: NamedBook) =>
      book.default && book.name === SERVER_DEFAULT_ADDRESS_BOOK_NAME
        ? defaultName
        : book.name,
    [defaultName]
  )
}
