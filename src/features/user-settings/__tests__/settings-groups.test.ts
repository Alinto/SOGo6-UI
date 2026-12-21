import {
  LEGACY_SETTINGS_URLS,
  SETTINGS_GROUPS,
  SETTINGS_SECTIONS,
  settingsSectionHref,
} from '../settings-groups'

describe('settings groups', () => {
  it('builds a section anchor on its group page', () => {
    expect(settingsSectionHref('mail', 'filters')).toBe(
      '/user_settings/mail#filters'
    )
  })

  it('redirects every former settings page to a section that exists', () => {
    const anchors = new Set(
      Object.entries(SETTINGS_SECTIONS).flatMap(([group, ids]) =>
        ids.map(
          (id) =>
            `${SETTINGS_GROUPS[group as keyof typeof SETTINGS_GROUPS]}#${id}`
        )
      )
    )
    for (const target of Object.values(LEGACY_SETTINGS_URLS)) {
      expect(anchors).toContain(target)
    }
  })

  it('keeps a redirect for each former page linked from the app', () => {
    expect(LEGACY_SETTINGS_URLS).toMatchObject({
      '/user_settings/profile': '/user_settings/account#profile',
      '/user_settings/general': '/user_settings/account#preferences',
      '/user_settings/mail/categories': '/user_settings/mail#labels',
      '/user_settings/mail/labels': '/user_settings/mail#labels',
      '/user_settings/calendars/categories': '/user_settings/calendars#labels',
      '/user_settings/address_books': '/user_settings/contacts#address-books',
    })
  })
})
