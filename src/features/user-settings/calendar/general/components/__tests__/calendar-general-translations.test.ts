import en from '@/messages/en/user-settings/calendars.json'
import fr from '@/messages/fr/user-settings/calendars.json'
import { readFileSync } from 'fs'
import path from 'path'

type Messages = Record<string, unknown>

function resolve(messages: Messages, key: string): unknown {
  return key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node as Messages | undefined)?.[part],
      messages
    )
}

const source = readFileSync(
  path.join(__dirname, '..', 'calendar-general-form-core.tsx'),
  'utf8'
)
// Keys of the US_CALENDARS translator (settingsT keys live elsewhere)
const keys = Array.from(source.matchAll(/\bt\('([^']+)'\)/g), (m) => m[1])

describe('calendar general settings translations', () => {
  it('finds the keys used by the form', () => {
    expect(keys.length).toBeGreaterThan(20)
  })

  it.each([
    ['English', en],
    ['French', fr],
  ])('has a %s string for every key the form uses', (_, messages) => {
    const missing = keys.filter(
      (key) =>
        typeof resolve(messages.US_CALENDARS as Messages, key) !== 'string'
    )
    expect(missing).toEqual([])
  })
})
