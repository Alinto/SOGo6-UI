import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { getDateFnsLocale } from '@/lib/i18n/date-locales'
import { format, isValid, type Locale } from 'date-fns'
import {
  Cake,
  CalendarHeart,
  Globe,
  MapPin,
  MessageSquare,
  Phone,
} from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import React from 'react'
import { VCard } from '../../address-books-types'
import { useActiveAddressBookWritable } from '../../hooks/use-active-address-book'
import { getContactDisplayName } from '../../utils/contact-list'
import { routeParam } from '../../utils/route-param'
import ContactLabelBadges from '../labels/contact-label-badges'
import ContactActions from './contact-actions'
import { ContactFieldRow } from './contact-field-row'
import { ContactHeader } from './contact-header'
import { EmailItem } from './email-item'
import { NoteField } from './note-field'

/** `YYYY-MM-DD` or year-less `--MM-DD` → localized date; anything else as stored. */
function formatContactDate(value: string, locale: Locale): string {
  const yearless = /^--(\d{2})-(\d{2})$/.exec(value)
  if (yearless) {
    const date = new Date(2000, Number(yearless[1]) - 1, Number(yearless[2]))
    return isValid(date) ? format(date, 'd MMMM', { locale }) : value
  }
  const full = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (full) {
    const date = new Date(Number(full[1]), Number(full[2]) - 1, Number(full[3]))
    return isValid(date) ? format(date, 'PPP', { locale }) : value
  }
  return value
}

/** A titled group of rows; ids are scoped by the slot so they stay unique. */
function FieldSection({
  id,
  title,
  first = false,
  children,
}: {
  id: string
  title: string
  first?: boolean
  children: React.ReactNode
}) {
  const headingId = `contact-${id}-heading`
  return (
    <section aria-labelledby={headingId} className="space-y-2">
      {!first && <Separator className="mb-4" />}
      <h2
        id={headingId}
        className="text-muted-foreground px-2 text-xs font-semibold tracking-wide uppercase"
      >
        {title}
      </h2>
      <div className="space-y-0.5">{children}</div>
    </section>
  )
}

interface ContactVisualizationProps {
  data: VCard
}

const ContactVisualization: React.FC<ContactVisualizationProps> = ({
  data,
}) => {
  const {
    firstName,
    lastName,
    displayName,
    organization,
    jobTitle,
    photo,
    emails,
    phoneNumbers,
    addresses,
    note,
    urls,
  } = data

  const params = useParams()
  const bookId = routeParam(params.book_id)
  const contactId = routeParam(params.contact_id)
  const { permissions } = useActiveAddressBookWritable()
  const t = useTranslations('CONTACT_FORM')
  const contactName = getContactDisplayName(data)
  const dateLocale = getDateFnsLocale(useLocale())
  const hasFieldsBeforeNotes = Boolean(
    emails?.length ||
    phoneNumbers?.length ||
    addresses?.length ||
    urls?.length ||
    data.impp?.length ||
    data.birthday ||
    data.anniversary ||
    data.categories?.length ||
    data.geo
  )

  return (
    <Card className="flex h-full w-full min-w-0 flex-col overflow-hidden">
      <CardHeader className="pb-4">
        <div className="flex w-full max-w-3xl min-w-0 flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0 flex-1">
            <ContactHeader
              firstName={firstName}
              lastName={lastName}
              displayName={displayName}
              organization={organization}
              jobTitle={jobTitle}
              photo={photo}
            />
          </div>
          {bookId && contactId && (
            <div className="flex w-full min-w-0 shrink-0 flex-wrap items-center gap-2 xl:w-auto">
              <ContactActions
                contactId={contactId}
                bookId={bookId}
                emails={emails}
                displayName={contactName}
              />
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex min-w-0 flex-1 flex-col gap-5 overflow-y-auto [scrollbar-gutter:stable] *:w-full *:max-w-3xl">
        {emails && emails.length > 0 && (
          <FieldSection id="emails" title={t('emails.string')} first>
            {emails.map((email, index) => (
              <EmailItem key={index} email={email} displayName={contactName} />
            ))}
          </FieldSection>
        )}

        {phoneNumbers && phoneNumbers.length > 0 && (
          <FieldSection id="phones" title={t('phone_numbers.string')}>
            {phoneNumbers.map((phone, index) => (
              <ContactFieldRow
                key={index}
                value={phone}
                type="phone"
                icon={Phone}
              />
            ))}
          </FieldSection>
        )}

        {addresses && addresses.length > 0 && (
          <FieldSection id="addresses" title={t('addresses.string')}>
            {addresses.map((address, index) => (
              <ContactFieldRow key={index} value={address} icon={MapPin} />
            ))}
          </FieldSection>
        )}

        {urls && urls.length > 0 && (
          <FieldSection id="urls" title={t('urls.string')}>
            {urls.map((url, index) => (
              <ContactFieldRow
                key={index}
                value={url}
                type="url"
                icon={Globe}
              />
            ))}
          </FieldSection>
        )}

        {data.impp && data.impp.length > 0 && (
          <FieldSection id="impp" title={t('impp.string')}>
            {data.impp.map((uri, index) => (
              <ContactFieldRow key={index} value={uri} icon={MessageSquare} />
            ))}
          </FieldSection>
        )}

        {data.birthday && (
          <FieldSection id="birthday" title={t('birthday.string')}>
            <ContactFieldRow
              value={data.birthday}
              displayValue={formatContactDate(data.birthday, dateLocale)}
              icon={Cake}
            />
          </FieldSection>
        )}

        {data.anniversary && (
          <FieldSection id="anniversary" title={t('anniversary.string')}>
            <ContactFieldRow
              value={data.anniversary}
              displayValue={formatContactDate(data.anniversary, dateLocale)}
              icon={CalendarHeart}
            />
          </FieldSection>
        )}

        {data.categories && data.categories.length > 0 && (
          <FieldSection id="categories" title={t('labels.string')}>
            <ContactLabelBadges categories={data.categories} />
          </FieldSection>
        )}

        {data.geo && (
          <FieldSection id="geo" title={t('geo.string')}>
            <ContactFieldRow value={data.geo} icon={MapPin} />
          </FieldSection>
        )}

        <FieldSection
          id="notes"
          title={t('notes.string')}
          first={!hasFieldsBeforeNotes}
        >
          <NoteField
            key={`${bookId}/${contactId}`}
            note={note}
            contactId={contactId ?? ''}
            bookId={bookId ?? ''}
            readOnly={!permissions.canEdit}
          />
        </FieldSection>
      </CardContent>
    </Card>
  )
}

export default ContactVisualization
