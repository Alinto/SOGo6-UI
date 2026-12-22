import { cn } from '@/lib/utils'
import React, { useEffect, useRef } from 'react'
import { MailSubjectProps } from './types'

const MailSubject: React.FC<
  MailSubjectProps & { className?: string; id?: string }
> = ({ subject, labels, className, id }) => {
  const titleRef = useRef<HTMLHeadingElement>(null)

  // Opening a mail from the list (or the next one) removes the element that
  // had the focus. Start reading at the subject then, and never take the focus
  // from an element that still has it (split layout, search field).
  useEffect(() => {
    const active = document.activeElement
    if (active && active !== document.body) return
    titleRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <div
      className={cn(
        'flex w-full flex-wrap items-center gap-x-2 gap-y-2 px-2 py-3 sm:px-6 sm:py-4',
        className
      )}
    >
      <h1
        ref={titleRef}
        id={id}
        tabIndex={-1}
        className="text-lg font-bold whitespace-normal outline-hidden sm:text-xl"
      >
        {subject}
      </h1>
      {labels}
    </div>
  )
}

export default MailSubject
