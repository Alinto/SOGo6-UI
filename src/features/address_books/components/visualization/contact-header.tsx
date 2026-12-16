import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getContactInitials } from '@/features/address_books/utils/contact-list'

const EMAIL_LIKE = /^[^\s@]+@[^\s@]+$/

interface ContactHeaderProps {
  firstName: string
  lastName: string
  /** Formatted name (FN), shown when the contact has no structured name. */
  displayName?: string
  organization?: string
  jobTitle?: string
  photo?: string
}

export function ContactHeader({
  firstName,
  lastName,
  displayName,
  organization,
  jobTitle,
  photo,
}: ContactHeaderProps) {
  const fullName = `${firstName} ${lastName}`.trim() || displayName?.trim()
  // A contact saved with an address only gets it as its name: show the part
  // before the @ as the title and the full address below, never cut mid-word.
  const nameIsEmail = !!fullName && EMAIL_LIKE.test(fullName)
  const title = nameIsEmail
    ? fullName.slice(0, fullName.indexOf('@'))
    : fullName
  const subtitle = [nameIsEmail ? fullName : null, organization, jobTitle]
    .filter(Boolean)
    .join(' • ')

  return (
    <div className="flex min-w-0 items-center gap-3 sm:gap-4">
      <Avatar className="h-14 w-14 shrink-0 sm:h-16 sm:w-16">
        {photo ? (
          <AvatarImage src={photo} alt={fullName} className="object-cover" />
        ) : (
          <AvatarFallback className="text-lg font-semibold sm:text-xl">
            {getContactInitials({ firstName, lastName, displayName })}
          </AvatarFallback>
        )}
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h1
          className="text-foreground line-clamp-2 text-xl font-semibold tracking-tight break-words"
          title={fullName}
          id="contact-name"
        >
          {title}
        </h1>
        {subtitle && (
          <p
            className="text-muted-foreground truncate text-sm"
            title={subtitle}
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  )
}
