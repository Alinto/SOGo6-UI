/*
 * Settings are shown as one page per group. Each sidebar entry is a section
 * of its group page, reached through an anchor: /user_settings/mail#filters.
 */

export const SETTINGS_GROUPS = {
  account: '/user_settings/account',
  mail: '/user_settings/mail',
  calendars: '/user_settings/calendars',
  contacts: '/user_settings/contacts',
} as const

export type SettingsGroupId = keyof typeof SETTINGS_GROUPS

/** Section ids, used as the anchor of each section in its group page. */
export const SETTINGS_SECTIONS = {
  account: ['profile', 'security', 'preferences'],
  mail: [
    'general',
    'labels',
    'external-accounts',
    'filters',
    'vacation',
    'forward',
    'notifications',
    'keys',
  ],
  calendars: ['general', 'labels'],
  contacts: ['address-books'],
} as const satisfies Record<SettingsGroupId, readonly string[]>

export type SettingsSectionId<G extends SettingsGroupId = SettingsGroupId> =
  (typeof SETTINGS_SECTIONS)[G][number]

export function settingsSectionHref<G extends SettingsGroupId>(
  group: G,
  section: SettingsSectionId<G>
) {
  return `${SETTINGS_GROUPS[group]}#${section}`
}

/** Former one-page-per-setting URLs, kept as redirects for old links and bookmarks. */
export const LEGACY_SETTINGS_URLS = {
  '/user_settings/profile': settingsSectionHref('account', 'profile'),
  '/user_settings/security': settingsSectionHref('account', 'security'),
  '/user_settings/general': settingsSectionHref('account', 'preferences'),
  '/user_settings/mail/general': settingsSectionHref('mail', 'general'),
  '/user_settings/mail/categories': settingsSectionHref('mail', 'labels'),
  '/user_settings/mail/labels': settingsSectionHref('mail', 'labels'),
  '/user_settings/mail/external_accounts': settingsSectionHref(
    'mail',
    'external-accounts'
  ),
  '/user_settings/mail/filters': settingsSectionHref('mail', 'filters'),
  '/user_settings/mail/vacation': settingsSectionHref('mail', 'vacation'),
  '/user_settings/mail/forward': settingsSectionHref('mail', 'forward'),
  '/user_settings/mail/notifications': settingsSectionHref(
    'mail',
    'notifications'
  ),
  '/user_settings/mail/keys': settingsSectionHref('mail', 'keys'),
  '/user_settings/calendars/general': settingsSectionHref(
    'calendars',
    'general'
  ),
  '/user_settings/calendars/categories': settingsSectionHref(
    'calendars',
    'labels'
  ),
  '/user_settings/address_books': settingsSectionHref(
    'contacts',
    'address-books'
  ),
} as const

export type LegacySettingsUrl = keyof typeof LEGACY_SETTINGS_URLS

/** Marks the scrolling element of the settings layout (a server component). */
export const SETTINGS_SCROLL_ROOT_ATTRIBUTE = 'data-settings-scroll-root'
