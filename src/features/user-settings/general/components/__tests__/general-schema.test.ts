import { schema } from '../general-schema'

describe('general settings schema', () => {
  it.each(['mail', 'calendar', 'contact', 'last'])(
    'accepts the default view "%s" accepted by the server',
    (value) => {
      expect(schema.shape.defaultView.safeParse(value).success).toBe(true)
    }
  )

  it.each(['contacts', 'Mail', ''])(
    'rejects the default view "%s" that the server would refuse',
    (value) => {
      expect(schema.shape.defaultView.safeParse(value).success).toBe(false)
    }
  )
})
