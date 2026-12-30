import { render } from '@testing-library/react'
import * as z from 'zod'
import { LocalizedFormErrors } from '../localized-form-errors'

const translate = (key: string, values?: Record<string, unknown>) =>
  [key, ...Object.values(values ?? {})].join(' ')
jest.mock('next-intl', () => ({ useTranslations: () => translate }))

const messageOf = (schema: z.ZodType, value: unknown) =>
  schema.safeParse(value).error?.issues[0].message

describe('LocalizedFormErrors', () => {
  afterEach(() => z.config({ customError: undefined }))

  it('replaces the messages of Zod, not those a schema gives', () => {
    render(<LocalizedFormErrors />)

    expect(messageOf(z.string().min(1), '')).toBe('required.string')
    expect(messageOf(z.string(), undefined)).toBe('required.string')
    expect(messageOf(z.number(), Number.NaN)).toBe('required.string')
    expect(messageOf(z.string().min(8), 'a')).toBe('too_short.string 8')
    expect(messageOf(z.string().max(2), 'abc')).toBe('too_long.string 2')
    expect(messageOf(z.string().email(), 'abc')).toBe('email.string')
    expect(messageOf(z.string().url(), 'abc')).toBe('url.string')
    expect(messageOf(z.number().min(5), 1)).toBe('number_min.string 5')
    expect(messageOf(z.number().max(5), 9)).toBe('number_max.string 5')
    expect(messageOf(z.enum(['a']), 'b')).toBe('invalid.string')
    expect(messageOf(z.string().min(1, 'Own text'), '')).toBe('Own text')
  })
})
