import { useIsMobile } from '@/hooks/use-mobile'
import React, { memo } from 'react'
import { ImapMessagesList } from '../mails-types'
import ListItemDesktop from './list-item-desktop'
import ListItemMobile from './list-item-mobile'

interface ListItemProps {
  data: ImapMessagesList
  isSelected: boolean
  /** Of the link and the buttons: only the current row is a tab stop. */
  tabIndex?: number
  onHandleCheckboxClick: (_e: React.MouseEvent, _item: ImapMessagesList) => void
  onToggleRead?: (id: string) => void
  onToggleFlag?: (id: string) => void
  onDelete?: (id: string) => void
  onArchive?: (id: string) => void
  onSpam?: (id: string) => void
  onMoveToInbox?: (id: string) => void
  onOpenMail?: (id: string, folder: string) => void | Promise<void>
}

const ListItem: React.FC<ListItemProps> = (props) => {
  const isMobile = useIsMobile()

  return isMobile ? (
    <ListItemMobile
      data={props.data}
      isSelected={props.isSelected}
      tabIndex={props.tabIndex}
      onHandleCheckboxClick={props.onHandleCheckboxClick}
      onOpenMail={props.onOpenMail}
      onDelete={props.onDelete}
    />
  ) : (
    <ListItemDesktop {...props} />
  )
}

export default memo(ListItem)
