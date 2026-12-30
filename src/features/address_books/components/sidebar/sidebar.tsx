'use client'

import IconRail from '@/components/sidebar/icon-rail'
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { ALL_CONTACTS_BOOK_ID } from '@/features/address_books/address-books-constants'
import { useIsIconRail } from '@/hooks/use-is-icon-rail'
import { useIsOtherOwner } from '@/hooks/use-is-other-owner'
import { useListFocus } from '@/hooks/use-list-focus'
import { useRouter } from '@/lib/i18n/navigation'
import { useAppSelector } from '@/lib/redux/hooks'
import { sortByOwnerThenName } from '@/lib/utils/owner'
import { Contact2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { memo, useMemo } from 'react'
import type {
  AddressBook,
  AddressBookShareRights,
} from '../../address-books-types'
import { useAddressBookName } from '../../hooks/use-address-book-name'
import { useGetAddressBooksQuery } from '../../store/address-books-api'
import { selectRightsByBook } from '../../store/address-books-ui-slice'
import { getAddressBookPermissions } from '../../utils/address-book-permissions'
import { routeParam } from '../../utils/route-param'
import CreateContactOpener from './create-contact-opener'
import AddAddressBook from './forms/add'
import SubscribeSharedAddressBook from './forms/subscribe-shared'
import ContactLabelsFilter from './labels-filter'
import SidebarItem from './sidebar-item'
import SidebarSkeleton from './skeleton'

/**
 * Import needs the create right; export only needs to read the book. The
 * rights are known once the book's contacts have been loaded, until then the
 * book type decides.
 */
function getBookActionProps(
  book: AddressBook,
  rightsByBook: Record<string, AddressBookShareRights>
) {
  const { canCreate, canView } = getAddressBookPermissions(
    book,
    rightsByBook[book.id]
  )
  return { canImport: canCreate, canExport: canView }
}

function AllContactsItem() {
  const t = useTranslations('ADDRESS_BOOKS_SIDEBAR')
  const { push } = useRouter()
  const params = useParams()
  const activeBookId = routeParam(params?.book_id) ?? null

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        className="h-10 align-middle group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:rounded-none"
        isActive={activeBookId === ALL_CONTACTS_BOOK_ID}
        onClick={() => push(`/address_books/${ALL_CONTACTS_BOOK_ID}`)}
        tooltip={t('all_contacts.string')}
      >
        <Contact2 />
        <span className="truncate group-data-[collapsible=icon]:hidden">
          {t('all_contacts.string')}
        </span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function Sidebar() {
  const personalsRef = useListFocus<HTMLDivElement>()
  const sharedRef = useListFocus<HTMLDivElement>()
  const { data, isFetching, isError } = useGetAddressBooksQuery()
  const t = useTranslations('ADDRESS_BOOKS_SIDEBAR')
  const tForm = useTranslations('CONTACT_FORM')
  const bookName = useAddressBookName()
  const isOtherOwner = useIsOtherOwner()
  // Icon rail (desktop, collapsed): only "All contacts" and the global books.
  const isIconRail = useIsIconRail()
  const rightsByBook = useAppSelector(selectRightsByBook)

  // Shared = owned by someone else than the connected account
  const { personals, shared, subscriptions } = useMemo(() => {
    const all = [...(data?.personals ?? []), ...(data?.subscriptions ?? [])]
    const isShared = (book: AddressBook) => isOtherOwner(book.owner)
    return {
      personals: (data?.personals ?? []).filter((book) => !isShared(book)),
      shared: sortByOwnerThenName(all.filter(isShared)),
      subscriptions: (data?.subscriptions ?? []).filter(
        (book) => !isShared(book)
      ),
    }
  }, [data, isOtherOwner])

  // Skeleton on the first load only: a refetch (e.g. after subscribing to a
  // shared address book) must keep the sidebar, and its open dialogs, mounted.
  if (!data && isFetching) {
    return <SidebarSkeleton />
  }

  if (isError) {
    return (
      <div className="text-destructive p-4 text-sm">
        {tForm('load_error.list.string')}
      </div>
    )
  }

  const { globals = [] } = data || {}

  const createContactGroup = (
    <SidebarGroup className="sticky top-0 z-10 ml-0 px-2 pt-2 pb-1 group-data-[collapsible=icon]:p-0">
      <SidebarMenu>
        <SidebarMenuItem>
          <CreateContactOpener />
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  )

  const globalItems = globals.map((book) => (
    <SidebarItem
      key={book.id}
      icon="globe"
      name={book.name}
      id={book.id}
      onClick={() => {}}
      disableActions
    />
  ))

  if (isIconRail) {
    return (
      <>
        {createContactGroup}
        <IconRail
          sections={[[<AllContactsItem key="all-contacts" />, ...globalItems]]}
          moreLabel={(count) => t('railMore.string', { count })}
        />
      </>
    )
  }

  return (
    <>
      {createContactGroup}
      <SidebarGroup
        ref={personalsRef}
        className="group-data-[collapsible=icon]:p-0"
      >
        <SidebarGroupLabel>{t('personals.string')}</SidebarGroupLabel>
        <AddAddressBook type={'personals'} />
        <SidebarGroupContent>
          <SidebarMenu>
            <AllContactsItem />
            {personals.map((book) => (
              <SidebarItem
                key={book.id}
                icon="contact-2"
                isDefault={book.default}
                id={book.id}
                name={bookName(book)}
                {...getBookActionProps(book, rightsByBook)}
                onClick={() => {}}
              />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
      <SidebarGroup
        ref={sharedRef}
        className="group-data-[collapsible=icon]:p-0"
      >
        <SidebarGroupLabel>{t('shared.string')}</SidebarGroupLabel>
        <SubscribeSharedAddressBook />
        <SidebarMenu>
          {shared.map((book) => (
            <SidebarItem
              key={book.id}
              icon="contact-2"
              isDefault={book.default}
              isShared
              sharingAction={false}
              id={book.id}
              name={book.name}
              owner={book.owner}
              {...getBookActionProps(book, rightsByBook)}
              onClick={() => {}}
            />
          ))}
        </SidebarMenu>
      </SidebarGroup>
      {/* No action to add one here: the section only shows when it has books. */}
      {subscriptions.length > 0 && (
        <SidebarGroup className="group-data-[collapsible=icon]:p-0">
          <SidebarGroupLabel>{t('subscriptions.string')}</SidebarGroupLabel>
          <SidebarMenu>
            {subscriptions.map((book) => (
              <SidebarItem
                key={book.id}
                icon="contact-2"
                isDefault={book.default}
                writable={false}
                editAction={false}
                id={book.id}
                name={book.name}
                {...getBookActionProps(book, rightsByBook)}
                onClick={() => {}}
              />
            ))}
          </SidebarMenu>
        </SidebarGroup>
      )}
      {globalItems.length > 0 && (
        <SidebarGroup className="pb-4 group-data-[collapsible=icon]:p-0">
          <SidebarGroupLabel>{t('globals.string')}</SidebarGroupLabel>
          <SidebarMenu>{globalItems}</SidebarMenu>
        </SidebarGroup>
      )}
      <ContactLabelsFilter />
    </>
  )
}

export default memo(Sidebar)
