import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Link } from '@/lib/i18n/navigation'
import { Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import React, { memo, useState } from 'react'
import { ALL_CONTACTS_BOOK_ID } from '../address-books-constants'
import { VCard } from '../address-books-types'
import {
  getContactDisplayName,
  getContactInitials,
} from '../utils/contact-list'
import { getContactPhotoSrc } from '../utils/contact-photo'
import {
  getDistributionListMemberCount,
  isDistributionList,
} from '../utils/distribution-list'
import { routeParam } from '../utils/route-param'
import ContactLabelDots from './labels/contact-label-dots'

interface ListItemProps {
  data: VCard
  isSelected: boolean
  isActive?: boolean
  showCheckbox?: boolean
  /** False: never swap the avatar for a checkbox (selection not allowed). */
  selectable?: boolean
  allContactsView?: boolean
  sourceBookName?: string | null
  onHandleCheckboxClick: (_e: React.MouseEvent, _item: VCard) => void
}

function ListItem({
  data,
  isSelected,
  isActive = false,
  showCheckbox = false,
  selectable = true,
  allContactsView = false,
  sourceBookName = null,
  onHandleCheckboxClick,
}: ListItemProps) {
  const params = useParams()
  const book_id = routeParam(params.book_id)
  const { id } = data
  const t = useTranslations('ADDRESS_BOOKS_LIST')
  const [isHovered, setIsHovered] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const isList = isDistributionList(data)
  const displayName = getContactDisplayName(data)
  const photoSrc = getContactPhotoSrc(data)

  const shouldShowCheckbox =
    selectable && (showCheckbox || isHovered || isSelected || isFocused)
  const email = isList ? undefined : data.emails?.find((value) => value.trim())

  const getItemStyles = () => {
    const baseStyles =
      'my-1 flex cursor-pointer flex-row items-center gap-2 rounded-md p-2 transition-all duration-200'

    if (isActive && isSelected) {
      return `${baseStyles} bg-primary/10 border-l-4 border-primary`
    }
    if (isActive) {
      return `${baseStyles} bg-muted border-l-4 border-primary`
    }
    if (isSelected) {
      return `${baseStyles} bg-primary/10 hover:bg-primary/15`
    }
    return `${baseStyles} hover:bg-accent/50`
  }

  const targetBookId =
    book_id === ALL_CONTACTS_BOOK_ID
      ? (data.addressBookKey ?? book_id)
      : book_id
  const kindQuery = isList ? '?kind=group' : ''
  const href = `/address_books/${targetBookId}/${id}${kindQuery}`

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onHandleCheckboxClick(e, data)
  }

  return (
    <div
      className={getItemStyles()}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={(event) => {
        if (
          !(event.relatedTarget instanceof Node) ||
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setIsFocused(false)
        }
      }}
    >
      <Link
        href={href}
        aria-current={isActive ? 'true' : undefined}
        className="flex min-w-0 flex-1 flex-col truncate"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm">{displayName}</span>
          {!isList && <ContactLabelDots categories={data.categories} />}
        </span>
        {!allContactsView && email && email !== displayName && (
          <span className="text-muted-foreground truncate text-xs">
            {email}
          </span>
        )}
        {allContactsView && sourceBookName && (
          <span className="text-muted-foreground truncate text-xs">
            {t('source_address_book.string', { name: sourceBookName })}
          </span>
        )}
        {isList && (
          <span className="text-muted-foreground truncate text-xs">
            {t('list_member_count.string', {
              number: getDistributionListMemberCount(data),
            })}
          </span>
        )}
      </Link>
      {shouldShowCheckbox && (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="relative order-first flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden">
                <Checkbox
                  className="bg-background shrink-0 cursor-pointer"
                  checked={isSelected}
                  onClick={handleCheckboxClick}
                  aria-label={`${
                    isSelected ? t('deselect.string') : t('select.string')
                  }: ${displayName}`}
                />
              </span>
            </TooltipTrigger>
            <TooltipContent>
              <p>{isSelected ? t('deselect.string') : t('select.string')}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
      {!shouldShowCheckbox && (
        <Avatar className="order-first h-10 w-10 shrink-0">
          {isList ? (
            <AvatarFallback className="bg-primary/10 text-primary">
              <Users className="h-4 w-4" />
            </AvatarFallback>
          ) : (
            <>
              {photoSrc ? (
                <AvatarImage src={photoSrc} alt="" className="object-cover" />
              ) : null}
              <AvatarFallback>{getContactInitials(data)}</AvatarFallback>
            </>
          )}
        </Avatar>
      )}
    </div>
  )
}

export default memo(ListItem)
