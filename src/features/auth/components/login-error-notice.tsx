'use client'

import { cn } from '@/lib/utils'
import { AlertCircle } from 'lucide-react'
import { memo, type ReactNode } from 'react'

/** Field error of a login step, under the control it describes. */
export const loginFieldErrorClassName = 'text-destructive text-sm font-medium'

export const loginInvalidControlClassName =
  'border-destructive focus-visible:ring-destructive'

function LoginErrorNotice({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-2 rounded-lg border border-red-200 bg-white p-3 text-sm font-medium text-red-900',
        className
      )}
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <p>{children}</p>
    </div>
  )
}

export default memo(LoginErrorNotice)
