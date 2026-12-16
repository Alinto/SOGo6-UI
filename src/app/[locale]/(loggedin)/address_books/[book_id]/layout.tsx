'use client'

import { Button } from '@/components/ui/button'
import {
  AddressBookEntriesProvider,
  useAddressBookEntriesContext,
} from '@/features/address_books/hooks/address-book-entries-context'
import { setSearchQuery } from '@/features/address_books/store/address-books-ui-slice'
import {
  decodeRouteParam,
  routeParam,
} from '@/features/address_books/utils/route-param'
import { usePathname, useRouter } from '@/lib/i18n/navigation'
import { useAppDispatch } from '@/lib/redux/hooks'
import { cn } from '@/lib/utils'
import { ArrowLeft } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useParams, useSearchParams } from 'next/navigation'
import React, { useEffect } from 'react'

function AddressBookLayoutShell({
  children,
  visualization,
}: {
  children: React.ReactNode
  visualization: React.ReactNode
}) {
  const pathname = usePathname()
  const { push } = useRouter()
  const bookId = routeParam(useParams().book_id) ?? ''
  const t = useTranslations('CONTACT_FORM')

  const { contactTotal, listTotal, isFetching } = useAddressBookEntriesContext()
  const isBookEmpty = !isFetching && contactTotal === 0 && listTotal === 0

  const basePath = `/address_books/${bookId}`
  const decodedPathname = decodeRouteParam(pathname)
  const isContactSelected =
    decodedPathname !== basePath && decodedPathname.startsWith(`${basePath}/`)

  const isListSelected = useSearchParams()?.get('kind') === 'group'

  const handleBack = () => {
    push(basePath)
  }

  const showVisualizationPanel = !isBookEmpty

  return (
    <div className="flex h-full min-h-0 min-w-0 overflow-hidden">
      <div
        className={cn(
          'flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden md:rounded',
          showVisualizationPanel ? 'md:w-1/2 lg:w-2/5' : 'md:w-full lg:w-full',
          isContactSelected ? 'hidden md:flex' : 'flex'
        )}
      >
        {children}
      </div>

      {/* Mounted once (side panel on desktop, full screen on mobile), so ids stay unique. */}
      {(showVisualizationPanel || isContactSelected) && (
        <div
          className={cn(
            'min-h-0 min-w-0 flex-col overflow-hidden',
            isContactSelected
              ? 'bg-background fixed inset-0 z-50 flex md:static md:z-auto md:bg-transparent'
              : 'hidden',
            showVisualizationPanel
              ? 'md:flex md:h-full md:w-1/2 md:rounded lg:w-3/5'
              : 'md:hidden'
          )}
        >
          {isContactSelected && (
            <div className="flex shrink-0 items-center gap-2 border-b p-4 md:hidden">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleBack}
                aria-label={t('back_to_list.string')}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <h2 className="truncate text-lg font-semibold">
                {isListSelected
                  ? t('list_details.string')
                  : t('contact_details.string')}
              </h2>
            </div>
          )}
          <div className="flex min-h-0 min-w-0 flex-1 overflow-y-auto md:overflow-hidden">
            {visualization}
          </div>
        </div>
      )}
    </div>
  )
}

export default function Layout({
  children,
  visualization,
}: {
  children: React.ReactNode
  visualization: React.ReactNode
}) {
  const dispatch = useAppDispatch()
  const resolvedBookId = routeParam(useParams().book_id) ?? null

  useEffect(() => {
    if (resolvedBookId) {
      dispatch(setSearchQuery(''))
    }
  }, [resolvedBookId, dispatch])

  return (
    <AddressBookEntriesProvider bookId={resolvedBookId}>
      <AddressBookLayoutShell visualization={visualization}>
        {children}
      </AddressBookLayoutShell>
    </AddressBookEntriesProvider>
  )
}
