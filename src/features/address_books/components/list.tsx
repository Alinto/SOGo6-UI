'use client'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import Spinner from '@/components/ui/spinner'
import { useListFocus } from '@/hooks/use-list-focus'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { cn } from '@/lib/utils'
import {
  ArrowDownAZ,
  ArrowUpAZ,
  SlidersHorizontal,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import React, { memo, useEffect, useMemo, useState } from 'react'
import type { ContactSortField } from '../address-books-api-types'
import { VCard } from '../address-books-types'
import { useActiveAddressBookWritable } from '../hooks/use-active-address-book'
import { useAddressBookName } from '../hooks/use-address-book-name'
import { useContactLabelOptions } from '../hooks/use-contact-label-options'
import { useRetainContactLabelFilter } from '../hooks/use-retain-contact-label-filter'
import {
  useDeleteVCardFromAddressBookMutation,
  useGetAddressBooksQuery,
} from '../store/address-books-api'
import {
  openCreateListForm,
  selectAddressBooksUi,
  setSearchQuery,
  setSortBy,
  toggleSortOrder,
} from '../store/address-books-ui-slice'
import { partitionAddressBookEntries } from '../utils/contact-list'
import { contactListFocus } from '../utils/contact-list-focus'
import {
  isIndividualContact,
  membersFromContacts,
} from '../utils/distribution-list'
import { routeParam } from '../utils/route-param'
import AddressBookEmptyState from './address-book-empty-state'
import { ContactLabelsProvider } from './labels/contact-labels-context'
import AddressBookListPagination, { MIN_PAGE_SIZE } from './list-pagination'
import ListSection from './list-section'

interface AddressBookListProps {
  items: VCard[]
  isFetching?: boolean
  serverSide?: boolean
  totalPages?: number
  currentPage?: number
  contactTotal?: number
  listTotal?: number
  searchTooShort?: boolean
  allContactsView?: boolean
}

const SORT_FIELDS: ContactSortField[] = [
  'display_name',
  'last_name',
  'first_name',
  'organization',
  'created_at',
  'updated_at',
]

function EntriesSummary({
  listCount,
  contactCount,
}: {
  listCount: number
  contactCount: number
}) {
  const t = useTranslations('ADDRESS_BOOKS_LIST')
  const parts: string[] = []

  if (listCount > 0) {
    parts.push(t('lists_count.string', { number: listCount }))
  }
  if (contactCount > 0) {
    parts.push(t('contacts_number.string', { number: contactCount }))
  }

  return <span className="text-sm">{parts.join(' · ')}</span>
}

function AddressBookList({
  items,
  isFetching = false,
  serverSide = false,
  totalPages = 1,
  currentPage = 1,
  contactTotal,
  listTotal,
  searchTooShort = false,
  allContactsView = false,
}: AddressBookListProps) {
  const t = useTranslations('ADDRESS_BOOKS_LIST')
  const tForm = useTranslations('CONTACT_FORM')
  const { permissions, book: activeBook } = useActiveAddressBookWritable()
  const params = useParams()
  const dispatch = useAppDispatch()
  const contact_id = routeParam(params?.contact_id)
  const book_id = routeParam(params?.book_id) ?? ''

  // Closing or deleting the open contact brings the focus back to its row.
  useEffect(() => {
    if (!contact_id) return
    contactListFocus.key = contact_id
    contactListFocus.isOpen = true
  }, [contact_id])
  const listRef = useListFocus<HTMLDivElement>({
    memory: contactListFocus,
    hasOpenItem: Boolean(contact_id),
    target: 'a[href]',
  })

  const { searchQuery, sortOrder, sortBy, labelFilter } =
    useAppSelector(selectAddressBooksUi)
  const { labels: contactLabels } = useContactLabelOptions()
  useRetainContactLabelFilter()
  const [deleteContact, { isLoading: isDeleting }] =
    useDeleteVCardFromAddressBookMutation()
  const { data: addressBooks } = useGetAddressBooksQuery(undefined, {
    skip: !allContactsView,
  })

  const [rawSelectedItems, setSelectedItems] = React.useState<VCard[]>([])
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)

  // A selection only covers what is shown: another book, page, search, label
  // filter or sort starts a new one, so a bulk action never hits hidden entries.
  const selectionScope = [
    book_id,
    currentPage,
    searchQuery,
    sortBy,
    sortOrder,
    labelFilter.join('\n'),
  ]
    .map(String)
    .join('|')
  const [selectedScope, setSelectedScope] = useState(selectionScope)
  if (selectedScope !== selectionScope) {
    setSelectedScope(selectionScope)
    setSelectedItems([])
  }
  // Entries deleted or moved meanwhile drop out of the selection.
  const selectedItems = useMemo(
    () =>
      rawSelectedItems.filter((selected) =>
        items.some((item) => item.id === selected.id)
      ),
    [rawSelectedItems, items]
  )

  const tSidebar = useTranslations('ADDRESS_BOOKS_SIDEBAR')
  const bookName = useAddressBookName()
  const title = allContactsView
    ? tSidebar('all_contacts.string')
    : activeBook
      ? bookName(activeBook)
      : ''
  const sourceBookNamesById = useMemo(() => {
    if (!addressBooks) return {} as Record<string, string>
    const map: Record<string, string> = {}
    for (const book of [
      ...addressBooks.personals,
      ...addressBooks.subscriptions,
      ...addressBooks.globals,
    ]) {
      map[book.id] = bookName(book)
    }
    return map
  }, [addressBooks, bookName])

  const { distributionLists, contacts } = useMemo(
    () =>
      partitionAddressBookEntries(items, searchQuery, sortOrder, {
        serverSide,
      }),
    [items, searchQuery, sortOrder, serverSide]
  )

  const totalDisplayed = distributionLists.length + contacts.length
  const isSearchActive = searchQuery.trim().length > 0
  const isLabelFilterActive = labelFilter.length > 0
  const isBookEmpty = items.length === 0 && !isSearchActive && !searchTooShort
  const summaryListCount = serverSide
    ? (listTotal ?? distributionLists.length)
    : distributionLists.length
  const summaryContactCount = serverSide
    ? (contactTotal ?? contacts.length)
    : contacts.length
  const hasSummaryCounts = summaryListCount + summaryContactCount > 0
  const showPagination = totalDisplayed > 0
  const canCreateFromEmpty = permissions.canCreate && !allContactsView

  const canSelect =
    (permissions.canCreate || permissions.canErase) && !allContactsView

  const handleCheckboxClick = (e: React.MouseEvent, item: VCard) => {
    e.stopPropagation()
    if (!canSelect) return
    setSelectedItems((prev) =>
      prev.some((selected) => selected.id === item.id)
        ? prev.filter((selected) => selected.id !== item.id)
        : [...prev, item]
    )
  }

  const handleDeselectAll = () => {
    setSelectedItems([])
  }

  const handleSortOrderChange = (value: string) => {
    if (value !== sortOrder) dispatch(toggleSortOrder())
  }

  const handleSortByChange = (value: string) => {
    dispatch(setSortBy(value as ContactSortField))
  }

  const handleConfirmBulkDelete = async (event: React.MouseEvent) => {
    // Closed by hand below: it stays open to retry what failed.
    event.preventDefault()
    const results = await Promise.allSettled(
      selectedItems.map((item) =>
        deleteContact({
          id: book_id,
          vCardId: item.id,
          kind: item.kind,
        }).unwrap()
      )
    )
    const failedIds = new Set(
      selectedItems
        .filter((_, index) => results[index].status === 'rejected')
        .map((item) => item.id)
    )
    // The mutation handler shows a toast for each failure.
    setSelectedItems((prev) => prev.filter((item) => failedIds.has(item.id)))
    if (failedIds.size === 0) setBulkDeleteOpen(false)
  }

  const selectedIndividuals = selectedItems.filter(isIndividualContact)
  const canOfferList = permissions.canCreate && !allContactsView
  const canCreateList = canOfferList && selectedIndividuals.length >= 2
  const hasSelections = canSelect && selectedItems.length > 0
  const showCheckboxes = hasSelections
  // A label filter hides every distribution list (they carry no label): the
  // book is not without lists, so no "create your first list" hint.
  const showEmptyLists =
    canOfferList &&
    !isSearchActive &&
    !searchTooShort &&
    !isLabelFilterActive &&
    !isBookEmpty &&
    summaryListCount === 0 &&
    summaryContactCount > 0

  const handleCreateListFromSelection = () => {
    if (!canCreateList) return
    dispatch(
      openCreateListForm({
        bookId: book_id,
        members: membersFromContacts(selectedIndividuals),
      })
    )
    setSelectedItems([])
  }

  const handleCreateEmptyList = () => {
    dispatch(openCreateListForm({ bookId: book_id }))
    setSelectedItems([])
  }

  return (
    <ContactLabelsProvider labels={contactLabels}>
      <div className="animate-content-in flex h-full min-h-0 w-full flex-col overflow-hidden rounded p-4">
        <header className="flex min-w-0 shrink-0 items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <h1
              className="truncate text-xl font-semibold tracking-tight"
              data-testid="address-book-title"
            >
              {title}
            </h1>
            <p
              className="text-muted-foreground flex min-h-5 items-center gap-1.5 text-sm"
              data-testid="address-book-count"
            >
              {hasSummaryCounts && (
                <EntriesSummary
                  listCount={summaryListCount}
                  contactCount={summaryContactCount}
                />
              )}
              {isFetching && <Spinner className="h-3.5 w-3.5" />}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {/* The label filter hides the lists: no new list from there */}
            {canOfferList && !showEmptyLists && !isLabelFilterActive && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={handleCreateEmptyList}
                aria-label={t('new_list.string')}
                title={t('new_list.string')}
              >
                <Users className="h-4 w-4" aria-hidden />
                <span className="hidden 2xl:inline">
                  {t('new_list.string')}
                </span>
              </Button>
            )}
            {totalDisplayed > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    aria-label={t('filters.display.string')}
                    data-testid="address-book-display-menu"
                  >
                    <SlidersHorizontal className="h-4 w-4" aria-hidden />
                    <span className="hidden 2xl:inline">
                      {t('filters.display.string')}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  {serverSide && (
                    <>
                      <DropdownMenuLabel>
                        {t('filters.sort_by.string')}
                      </DropdownMenuLabel>
                      <DropdownMenuRadioGroup
                        value={sortBy}
                        onValueChange={handleSortByChange}
                      >
                        {SORT_FIELDS.map((field) => (
                          <DropdownMenuRadioItem key={field} value={field}>
                            {t(`filters.sort_options.${field}.string`)}
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  <DropdownMenuLabel>
                    {t('filters.order.string')}
                  </DropdownMenuLabel>
                  <DropdownMenuRadioGroup
                    value={sortOrder}
                    onValueChange={handleSortOrderChange}
                  >
                    <DropdownMenuRadioItem value="asc">
                      <ArrowDownAZ className="mr-2 h-4 w-4" aria-hidden />
                      {t('filters.ascending.string')}
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="desc">
                      <ArrowUpAZ className="mr-2 h-4 w-4" aria-hidden />
                      {t('filters.descending.string')}
                    </DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </header>

        {hasSelections && (
          <div
            className="bg-muted/60 text-muted-foreground mt-3 flex min-w-0 shrink-0 flex-wrap items-center gap-2 rounded-md px-2 py-1"
            role="toolbar"
            aria-label={t('selected_count.string', {
              number: selectedItems.length,
            })}
          >
            <>
              <span className="text-sm font-medium">
                {t('selected_count.string', {
                  number: selectedItems.length,
                })}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={handleDeselectAll}
                aria-label={t('deselect_all.string')}
              >
                <X className="h-4 w-4" />
              </Button>
              {canOfferList && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 gap-1.5 px-2 text-xs"
                  onClick={handleCreateListFromSelection}
                  disabled={!canCreateList}
                  aria-label={t('create_list.string')}
                  aria-describedby={
                    canCreateList ? undefined : 'address-book-create-list-hint'
                  }
                >
                  <Users className="h-3.5 w-3.5" aria-hidden />
                  {t('create_list.string')}
                </Button>
              )}
              {canOfferList && !canCreateList && (
                <span id="address-book-create-list-hint" className="text-xs">
                  {t('create_list_hint.string')}
                </span>
              )}
              {permissions.canErase && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-destructive hover:text-destructive h-7 w-7"
                  onClick={() => setBulkDeleteOpen(true)}
                  disabled={isDeleting}
                  aria-label={t('delete_selected.string')}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </>
          </div>
        )}

        <div
          ref={listRef}
          data-testid="address-book-list-scroll"
          className={cn(
            'scrollbar-thin-gray flex min-h-0 flex-1 flex-col space-y-5 overflow-y-auto',
            'mt-4'
          )}
        >
          {searchTooShort && (
            <p className="text-muted-foreground mt-3 flex h-14 items-center justify-center rounded-full text-center text-sm">
              {t('search_min_length.string')}
            </p>
          )}

          {totalDisplayed === 0 && isSearchActive && !searchTooShort && (
            <AddressBookEmptyState
              variant="search"
              onClearSearch={() => dispatch(setSearchQuery(''))}
            />
          )}

          {totalDisplayed === 0 && !isSearchActive && isLabelFilterActive && (
            <p className="text-muted-foreground mt-3 flex h-14 items-center justify-center rounded-full text-center text-sm">
              {t('labels_filter_empty.string')}
            </p>
          )}

          {totalDisplayed === 0 &&
            !isSearchActive &&
            !isLabelFilterActive &&
            isBookEmpty && (
              <AddressBookEmptyState
                variant="empty"
                bookId={book_id}
                showCreateAction={canCreateFromEmpty}
              />
            )}

          {totalDisplayed === 0 &&
            !isSearchActive &&
            !isLabelFilterActive &&
            !isBookEmpty && (
              <p className="text-muted-foreground mt-3 flex h-14 items-center justify-center rounded-full text-center text-sm">
                {t('no_items.string')}
              </p>
            )}

          <ListSection
            variant="lists"
            title={t('sections.distribution_lists.string')}
            items={allContactsView ? [] : distributionLists}
            bookId={book_id}
            contactId={contact_id}
            selectedItems={selectedItems}
            showCheckboxes={showCheckboxes}
            canSelect={canSelect}
            onHandleCheckboxClick={handleCheckboxClick}
            sourceBookNamesById={sourceBookNamesById}
            emptyHint={showEmptyLists ? t('lists_empty.string') : undefined}
            onCreate={showEmptyLists ? handleCreateEmptyList : undefined}
            createLabel={showEmptyLists ? t('new_list.string') : undefined}
          />

          <ListSection
            variant="contacts"
            title={t('sections.contacts.string')}
            items={contacts}
            bookId={book_id}
            contactId={contact_id}
            selectedItems={selectedItems}
            showCheckboxes={showCheckboxes}
            canSelect={canSelect}
            onHandleCheckboxClick={handleCheckboxClick}
            allContactsView={allContactsView}
            sourceBookNamesById={sourceBookNamesById}
            className={
              distributionLists.length > 0 || showEmptyLists
                ? 'border-t pt-4'
                : undefined
            }
          />
        </div>

        {showPagination && (
          <div className="shrink-0">
            <AddressBookListPagination
              totalPages={totalPages}
              currentPage={currentPage}
              // Only worth showing once a book has more than one small page.
              showPageSize={
                serverSide &&
                (totalPages > 1 || summaryContactCount > MIN_PAGE_SIZE)
              }
            />
          </div>
        )}
      </div>

      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {tForm('delete_dialog.title.string')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('bulk_delete_description.string', {
                number: selectedItems.length,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              {tForm('cancel.string')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmBulkDelete}
              disabled={isDeleting}
            >
              {tForm('delete_dialog.confirm.string')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ContactLabelsProvider>
  )
}

export default memo(AddressBookList)
