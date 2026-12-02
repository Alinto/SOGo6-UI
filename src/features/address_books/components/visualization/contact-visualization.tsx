import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import React from 'react'
import { VCard } from '../../address-books-types'
import { useActiveAddressBookWritable } from '../../hooks/use-active-address-book'
import { getContactDisplayName } from '../../utils/contact-list'
import { routeParam } from '../../utils/route-param'
import ContactActions from './contact-actions'
import { ContactFieldRow } from './contact-field-row'
import { ContactHeader } from './contact-header'
import { EmailItem } from './email-item'
import { NoteField } from './note-field'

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

  return (
    <Card className="flex h-full w-full min-w-0 flex-col overflow-hidden">
      <CardHeader className="pb-4">
        <div className="flex min-w-0 flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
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
      <CardContent className="flex min-w-0 flex-1 flex-col gap-6 overflow-y-auto">
        {emails && emails.length > 0 && (
          <section aria-labelledby="emails-heading" className="space-y-3">
            <h2
              id="emails-heading"
              className="text-foreground text-base font-semibold sm:text-lg"
            >
              {t('emails.string')}
            </h2>
            <div className="space-y-1">
              {emails.map((email, index) => (
                <EmailItem
                  key={index}
                  email={email}
                  displayName={contactName}
                />
              ))}
            </div>
          </section>
        )}

        {phoneNumbers && phoneNumbers.length > 0 && (
          <section aria-labelledby="phone-heading" className="space-y-3">
            <Separator />
            <h2
              id="phone-heading"
              className="text-foreground text-base font-semibold sm:text-lg"
            >
              {t('phone_numbers.string')}
            </h2>
            <div className="space-y-1">
              {phoneNumbers.map((phone, index) => (
                <ContactFieldRow key={index} value={phone} type="phone" />
              ))}
            </div>
          </section>
        )}

        {addresses && addresses.length > 0 && (
          <section aria-labelledby="addresses-heading" className="space-y-3">
            <Separator />
            <h2
              id="addresses-heading"
              className="text-foreground text-base font-semibold sm:text-lg"
            >
              {t('addresses.string')}
            </h2>
            <div className="space-y-1">
              {addresses.map((address, index) => (
                <ContactFieldRow key={index} value={address} type="text" />
              ))}
            </div>
          </section>
        )}

        {urls && urls.length > 0 && (
          <section aria-labelledby="urls-heading" className="space-y-3">
            <Separator />
            <h2
              id="urls-heading"
              className="text-foreground text-base font-semibold sm:text-lg"
            >
              {t('urls.string')}
            </h2>
            <div className="space-y-1">
              {urls.map((url, index) => (
                <ContactFieldRow key={index} value={url} type="url" />
              ))}
            </div>
          </section>
        )}

        {data.birthday && (
          <section aria-labelledby="birthday-heading" className="space-y-3">
            <Separator />
            <h2
              id="birthday-heading"
              className="text-foreground text-base font-semibold sm:text-lg"
            >
              {t('birthday.string')}
            </h2>
            <ContactFieldRow value={data.birthday} type="text" />
          </section>
        )}

        {data.anniversary && (
          <section aria-labelledby="anniversary-heading" className="space-y-3">
            <Separator />
            <h2
              id="anniversary-heading"
              className="text-foreground text-base font-semibold sm:text-lg"
            >
              {t('anniversary.string')}
            </h2>
            <ContactFieldRow value={data.anniversary} type="text" />
          </section>
        )}

        {data.categories && data.categories.length > 0 && (
          <section aria-labelledby="categories-heading" className="space-y-3">
            <Separator />
            <h2
              id="categories-heading"
              className="text-foreground text-base font-semibold sm:text-lg"
            >
              {t('labels.string')}
            </h2>
            <ContactFieldRow value={data.categories.join(', ')} type="text" />
          </section>
        )}

        {data.impp && data.impp.length > 0 && (
          <section aria-labelledby="impp-heading" className="space-y-3">
            <Separator />
            <h2
              id="impp-heading"
              className="text-foreground text-base font-semibold sm:text-lg"
            >
              {t('impp.string')}
            </h2>
            <div className="space-y-1">
              {data.impp.map((uri, index) => (
                <ContactFieldRow key={index} value={uri} type="text" />
              ))}
            </div>
          </section>
        )}

        {data.geo && (
          <section aria-labelledby="geo-heading" className="space-y-3">
            <Separator />
            <h2
              id="geo-heading"
              className="text-foreground text-base font-semibold sm:text-lg"
            >
              {t('geo.string')}
            </h2>
            <ContactFieldRow value={data.geo} type="text" />
          </section>
        )}

        <section aria-labelledby="notes-heading" className="space-y-3">
          <Separator />
          <h2
            id="notes-heading"
            className="text-foreground text-base font-semibold sm:text-lg"
          >
            {t('notes.string')}
          </h2>
          <NoteField
            note={note}
            contactId={contactId ?? ''}
            bookId={bookId ?? ''}
            readOnly={!permissions.canEdit}
          />
        </section>
      </CardContent>
    </Card>
  )
}

export default ContactVisualization
