/** Content of the system notification for a `mail:received` SSE event. */
export interface NewMailNotificationContent {
  title: string
  body: string
  /** Same tag, same notification: tabs and repeated events do not stack. */
  tag: string
  /** Mail id from the event, to open the message on click. */
  mailId: string | null
}

export interface NewMailNotificationTexts {
  defaultSender: string
  defaultSubject: string
  hiddenTitle: string
  hiddenBody: string
}

const PREVIEW_LENGTH = 140

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function truncate(value: string, length: number): string {
  const flat = value.replace(/\s+/g, ' ')
  return flat.length > length ? `${flat.slice(0, length - 1)}…` : flat
}

export function buildNewMailNotification(
  data: unknown,
  { hideContent }: { hideContent: boolean },
  texts: NewMailNotificationTexts
): NewMailNotificationContent {
  const mail =
    data && typeof data === 'object' ? (data as Record<string, unknown>) : {}
  const rawId = mail.id
  const mailId =
    typeof rawId === 'string' || typeof rawId === 'number'
      ? String(rawId)
      : null
  const tag = mailId ? `sogo-mail-${mailId}` : 'sogo-mail'

  if (hideContent) {
    return { title: texts.hiddenTitle, body: texts.hiddenBody, tag, mailId }
  }

  const from =
    mail.from && typeof mail.from === 'object'
      ? (mail.from as Record<string, unknown>)
      : {}
  const sender = text(from.name) || text(from.email) || texts.defaultSender
  const subject = text(mail.subject) || texts.defaultSubject
  const preview = text(mail.preview)

  return {
    title: sender,
    body: preview
      ? `${subject}\n${truncate(preview, PREVIEW_LENGTH)}`
      : subject,
    tag,
    mailId,
  }
}
