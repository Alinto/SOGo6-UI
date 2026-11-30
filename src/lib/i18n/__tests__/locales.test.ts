import { detectLocale, localeFromPreference } from '../locales'

describe('localeFromPreference', () => {
  it.each([
    [undefined, undefined],
    ['English', undefined],
    ['en', 'en'],
    ['fr', 'fr'],
    ['French', 'fr'],
  ])('%s -> %s', (preference, locale) => {
    expect(localeFromPreference(preference)).toBe(locale)
  })
})

describe('detectLocale', () => {
  const locales = ['en', 'fr']

  it.each([
    ['fr', 'en', 'fr'],
    ['de', 'fr-FR,en;q=0.5', 'fr'],
    [undefined, 'en;q=0.5, fr-CA;q=0.9', 'fr'],
    [undefined, 'fr;q=0, en;q=0.1', 'en'],
    [undefined, 'de', 'en'],
    [undefined, null, 'en'],
  ])('cookie %s, browser %s -> %s', (cookie, header, expected) => {
    expect(detectLocale(cookie, header, locales)).toBe(expected)
  })

  it('never returns a language the app does not serve', () => {
    expect(detectLocale('fr', 'fr', ['en'])).toBe('en')
  })
})
