'use client'
import { Button } from '@/components/ui/button'
import { TooltipButton } from '@/components/ui/buttons/tooltip-button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useIsMobile } from '@/hooks/use-mobile'
import { focusIfLost } from '@/lib/a11y/focus'
import { usePathname, useRouter } from '@/lib/i18n/navigation'
import { cn } from '@/lib/utils'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import React, { useEffect, useRef } from 'react'

interface ListPaginationProps {
  currentPage: number
  totalPages: number
  hasNextPage?: boolean
  hasPreviousPage?: boolean
  /** Classes of the "page / total" menu (e.g. to hide it when narrow). */
  pageMenuClassName?: string
}

const ListPagination: React.FC<ListPaginationProps> = ({
  currentPage,
  totalPages,
  hasNextPage,
  hasPreviousPage,
  pageMenuClassName,
}) => {
  const { push } = useRouter()
  const pathname = usePathname()
  const isMobile = useIsMobile()
  const searchParams = useSearchParams()
  const t = useTranslations('MAILS_LIST')
  const effectiveTotalPages = totalPages > 0 ? totalPages : 1
  const effectivePage = Math.min(Math.max(1, currentPage), effectiveTotalPages)

  // On the first or last page the button just used is disabled: the focus goes
  // to the other one instead of being lost.
  const pagerRef = useRef<HTMLDivElement>(null)
  const shownPageRef = useRef(effectivePage)
  useEffect(() => {
    if (shownPageRef.current === effectivePage) return
    shownPageRef.current = effectivePage
    return focusIfLost(() =>
      Array.from(
        pagerRef.current?.querySelectorAll<HTMLButtonElement>(
          'button:not(:disabled)'
        ) ?? []
      ).at(effectivePage === 1 ? -1 : 0)
    )
  }, [effectivePage])

  const handlePrev = () => {
    if (currentPage > 1) {
      const params = new URLSearchParams(searchParams.toString())
      if (currentPage - 1 === 1) {
        params.delete('page')
      } else {
        params.set('page', (currentPage - 1).toString())
      }
      const query = params.toString()
      push(query ? `${pathname}?${query}` : pathname)
    }
  }

  const onPageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString())
    if (page === 1) {
      params.delete('page')
    } else {
      params.set('page', page.toString())
    }
    const query = params.toString()
    push(query ? `${pathname}?${query}` : pathname)
  }

  // A single page: nothing to navigate, the controls would only be noise.
  const isSinglePage = effectiveTotalPages <= 1 && currentPage <= 1

  const handleNext = () => {
    if (currentPage < effectiveTotalPages) {
      const params = new URLSearchParams(searchParams.toString())
      params.set('page', (currentPage + 1).toString())
      push(`${pathname}?${params.toString()}`)
    }
  }

  if (isSinglePage) return null

  return (
    <div ref={pagerRef} className="flex items-center">
      <TooltipButton
        variant={'ghost'}
        size={'icon'}
        onClick={handlePrev}
        disabled={!hasPreviousPage || effectivePage === 1}
        aria-label={t('pagination.previous.string')}
        aria-disabled={effectivePage === 1}
        tooltip={t('pagination.previous.string')}
      >
        <ChevronLeft />
      </TooltipButton>
      {!isMobile && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size={'sm'}
              className={cn('tabular-nums', pageMenuClassName)}
              // eslint-disable-next-line react/jsx-no-literals
            >{`${effectivePage} / ${effectiveTotalPages}`}</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="scrollbar-thin-gray max-h-60 w-10 overflow-auto">
            <DropdownMenuRadioGroup
              value={effectivePage.toString()}
              onValueChange={(value) => {
                const page = parseInt(value, 10)
                if (!isNaN(page)) onPageChange(page)
              }}
            >
              {Array.from({ length: effectiveTotalPages }, (_, i) => (
                <DropdownMenuRadioItem
                  key={i + 1}
                  className="cursor-pointer"
                  value={(i + 1).toString()}
                >
                  {i + 1}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <TooltipButton
        size={'icon'}
        variant={'ghost'}
        onClick={handleNext}
        aria-label={t('pagination.next.string')}
        disabled={!hasNextPage || effectivePage === effectiveTotalPages}
        tooltip={t('pagination.next.string')}
      >
        <ChevronRight />
      </TooltipButton>
    </div>
  )
}

export default ListPagination
