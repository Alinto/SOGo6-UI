import {
  createEmptyNotification,
  mapMailNotificationToFormValues,
} from '../../mail-notifications-utils'
import { createNotificationSchema } from '../notifications-schema'

const t = ((key: string) => key) as Parameters<
  typeof createNotificationSchema
>[0]

describe('notifications-schema', () => {
  const schema = createNotificationSchema(t)

  it('accepts disabled notification without addresses', () => {
    const result = schema.safeParse(
      mapMailNotificationToFormValues(createEmptyNotification())
    )
    expect(result.success).toBe(true)
  })

  it('requires at least one address when enabled', () => {
    const result = schema.safeParse({
      enabled: true,
      emails: [],
      email: '',
      message: 'Alert',
    })
    expect(result.success).toBe(false)
  })

  it('requires message when enabled', () => {
    const result = schema.safeParse({
      enabled: true,
      emails: [{ value: 'a@example.com' }],
      email: '',
      message: '',
    })
    expect(result.success).toBe(false)
  })

  it('accepts enabled notification with addresses and message', () => {
    const result = schema.safeParse({
      enabled: true,
      emails: [{ value: 'a@example.com' }],
      email: '',
      message: 'Alert',
    })
    expect(result.success).toBe(true)
  })

  it.each([
    ['a!b@x.com', true],
    ['a#b@x.com', true],
    ['a=b@x.com', true],
    ['.a@x.com', false],
    ['a.@x.com', false],
    ['a@x.c', false],
    ['a@x-.com', false],
  ])('uses the same rule as the email input for %s', (email, valid) => {
    const values = { enabled: true, emails: [], email: '', message: 'Alert' }
    const added = { ...values, emails: [{ value: email }] }
    const pending = { ...values, emails: [{ value: 'a@x.com' }], email }

    expect(schema.safeParse(added).success).toBe(valid)
    expect(schema.safeParse(pending).success).toBe(valid)
  })
})
