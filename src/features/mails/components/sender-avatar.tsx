'use client'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  getSenderAvatarColor,
  getSenderInitials,
} from '@/features/mails/utils/sender-avatar'
import { cn } from '@/lib/utils'
import React, { memo } from 'react'

interface SenderAvatarProps {
  name?: string
  email?: string
  /** sm: 32px (desktop lists), md: 40px (mobile list). */
  size?: 'sm' | 'md'
  className?: string
}

/** Sender initials on a color derived from the address, in the mail lists. */
const SenderAvatar: React.FC<SenderAvatarProps> = ({
  name,
  email,
  size = 'sm',
  className,
}) => (
  <Avatar
    aria-hidden
    className={cn(size === 'sm' ? 'size-8' : 'size-10', className)}
  >
    <AvatarFallback
      className={cn(
        'font-semibold text-white',
        size === 'sm' ? 'text-xs' : 'text-sm',
        getSenderAvatarColor(email || name || '')
      )}
    >
      {getSenderInitials(name, email)}
    </AvatarFallback>
  </Avatar>
)

export default memo(SenderAvatar)
