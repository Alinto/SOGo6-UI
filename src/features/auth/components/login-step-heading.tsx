import { cn } from '@/lib/utils'
import { memo } from 'react'

/** Title (the page's h1) and optional description of a login step. */
function LoginStepHeading({
  title,
  description,
  className,
}: {
  title: string
  description?: string
  className?: string
}) {
  return (
    <div className={cn('mb-7 flex flex-col gap-2', className)}>
      <h1 className="text-2xl leading-8 font-semibold tracking-tight">
        {title}
      </h1>
      {description && (
        <p className="text-muted-foreground text-sm">{description}</p>
      )}
    </div>
  )
}

export default memo(LoginStepHeading)
