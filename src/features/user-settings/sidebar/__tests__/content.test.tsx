import { renderHook } from '@testing-library/react'

// --- Mocks ---

jest.mock('@/features/user-profile', () => ({
  useProfile: jest.fn(),
}))

// --- Imports after mocks ---

import { useProfile } from '@/features/user-profile'
import { MountainSnow, TreePalm } from 'lucide-react'
import { useNavGroups, vacationIcon, type SettingsNavGroup } from '../content'

// --- Helpers ---

const mockProfile = (overrides = {}) => {
  ;(useProfile as jest.Mock).mockReturnValue({
    forwardEnabled: true,
    vacationEnabled: true,
    mailFilteringEnabled: true,
    notifyEnabled: true,
    passwordChangeEnabled: true,
    mfaAvailable: true,
    smimeEnabled: true,
    pgpEnabled: true,
    ...overrides,
  })
}

const groups = (overrides = {}): SettingsNavGroup[] => {
  mockProfile(overrides)
  return renderHook(() => useNavGroups()).result.current
}

const group = (all: SettingsNavGroup[], key: string) =>
  all.find((g) => g.title === `US_SIDEBAR.groups.${key}.string`)

const urls = (g: SettingsNavGroup | undefined) =>
  g?.items.map((item) => item.url) ?? []

// --- Tests ---

describe('useNavGroups', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('returns the four flat groups in order', () => {
    expect(groups().map((g) => g.title)).toEqual([
      'US_SIDEBAR.groups.account.string',
      'US_SIDEBAR.groups.mail.string',
      'US_SIDEBAR.groups.calendar.string',
      'US_SIDEBAR.groups.contacts.string',
    ])
  })

  it('gives every link a url and an icon, and no nested items', () => {
    for (const g of groups()) {
      expect(g.items.length).toBeGreaterThan(0)
      for (const item of g.items) {
        expect(item.url).toMatch(/^\/user_settings\//)
        expect(item.icon).toBeDefined()
        expect(item).not.toHaveProperty('items')
      }
    }
  })

  it('points every link to a section anchor of its group page', () => {
    for (const g of groups()) {
      for (const item of g.items) {
        expect(item.url).toBe(`${g.url}#${item.id}`)
      }
    }
    expect(groups().map((g) => g.url)).toEqual([
      '/user_settings/account',
      '/user_settings/mail',
      '/user_settings/calendars',
      '/user_settings/contacts',
    ])
  })

  it('lists every settings section once when all features are enabled', () => {
    const all = groups().flatMap(urls)
    expect(all).toEqual([
      '/user_settings/account#profile',
      '/user_settings/account#security',
      '/user_settings/account#preferences',
      '/user_settings/mail#general',
      '/user_settings/mail#labels',
      '/user_settings/mail#external-accounts',
      '/user_settings/mail#filters',
      '/user_settings/mail#vacation',
      '/user_settings/mail#forward',
      '/user_settings/mail#notifications',
      '/user_settings/mail#keys',
      '/user_settings/calendars#general',
      '/user_settings/calendars#labels',
      '/user_settings/contacts#address-books',
    ])
    expect(new Set(all).size).toBe(all.length)
  })

  it('hides Security when password change and MFA are both disabled', () => {
    expect(
      urls(
        group(
          groups({ passwordChangeEnabled: false, mfaAvailable: false }),
          'account'
        )
      )
    ).toEqual([
      '/user_settings/account#profile',
      '/user_settings/account#preferences',
    ])
  })

  it.each([
    ['passwordChangeEnabled', { passwordChangeEnabled: false }],
    ['mfaAvailable', { mfaAvailable: false }],
  ])('keeps Security when only %s is disabled', (_flag, overrides) => {
    expect(urls(group(groups(overrides), 'account'))).toContain(
      '/user_settings/account#security'
    )
  })

  it.each([
    ['mailFilteringEnabled', '/user_settings/mail#filters'],
    ['vacationEnabled', '/user_settings/mail#vacation'],
    ['forwardEnabled', '/user_settings/mail#forward'],
    ['notifyEnabled', '/user_settings/mail#notifications'],
  ])('hides the mail page when %s is false', (flag, url) => {
    expect(urls(group(groups(), 'mail'))).toContain(url)
    expect(urls(group(groups({ [flag]: false }), 'mail'))).not.toContain(url)
  })

  it.each([
    ['S/MIME', { pgpEnabled: false }],
    ['OpenPGP', { smimeEnabled: false }],
  ])('shows Signature and encryption when only %s is enabled', (_p, flags) => {
    expect(urls(group(groups(flags), 'mail'))).toContain(
      '/user_settings/mail#keys'
    )
  })

  it('keeps the three always-on mail pages when every flag is off', () => {
    const mail = group(
      groups({
        forwardEnabled: false,
        vacationEnabled: false,
        mailFilteringEnabled: false,
        notifyEnabled: false,
        smimeEnabled: false,
        pgpEnabled: false,
      }),
      'mail'
    )
    expect(urls(mail)).toEqual([
      '/user_settings/mail#general',
      '/user_settings/mail#labels',
      '/user_settings/mail#external-accounts',
    ])
  })
})

describe('vacationIcon', () => {
  it('is a palm tree from April to September', () => {
    expect(vacationIcon(new Date(2026, 3, 1))).toBe(TreePalm)
    expect(vacationIcon(new Date(2026, 8, 30))).toBe(TreePalm)
  })

  it('is a snowy mountain from October to March', () => {
    expect(vacationIcon(new Date(2026, 9, 1))).toBe(MountainSnow)
    expect(vacationIcon(new Date(2026, 11, 10))).toBe(MountainSnow)
    expect(vacationIcon(new Date(2027, 2, 31))).toBe(MountainSnow)
  })
})
