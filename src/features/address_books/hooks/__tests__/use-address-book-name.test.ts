import { renderHook } from '@testing-library/react'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => `t:${key}`,
}))

import {
  SERVER_DEFAULT_ADDRESS_BOOK_NAME,
  useAddressBookName,
} from '../use-address-book-name'

describe('useAddressBookName', () => {
  const bookName = () => renderHook(() => useAddressBookName()).result.current

  it('translates the default book while it keeps the server name', () => {
    expect(
      bookName()({ name: SERVER_DEFAULT_ADDRESS_BOOK_NAME, default: true })
    ).toBe('t:default_book_name.string')
  })

  it('keeps the name the user gave the default book', () => {
    expect(bookName()({ name: 'Mes contacts', default: true })).toBe(
      'Mes contacts'
    )
  })

  it('keeps the name of another book, even when it is the same', () => {
    expect(bookName()({ name: SERVER_DEFAULT_ADDRESS_BOOK_NAME })).toBe(
      SERVER_DEFAULT_ADDRESS_BOOK_NAME
    )
  })
})
