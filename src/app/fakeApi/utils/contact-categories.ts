// Built-in contact categories, same as the server default (SOGO_U_CONTACT_CATEGORIES).
// The name is a translation key: USER_SETTINGS address books labels.<name>.
const BUILT_IN_COLORS: Record<string, string> = {
  CONTACT_COLLEAGUE: '#3b82f6',
  CONTACT_COMPETITOR: '#ef4444',
  CONTACT_CUSTOMER: '#22c55e',
  CONTACT_FRIEND: '#eab308',
  CONTACT_FAMILY: '#8b5cf6',
  CONTACT_BUSINESS_PARTNER: '#14b8a6',
  CONTACT_PROVIDER: '#f97316',
  CONTACT_PRESS: '#6366f1',
  CONTACT_VIP: '#ec4899',
}

export const DEFAULT_CONTACT_CATEGORIES = Object.entries(BUILT_IN_COLORS).map(
  ([name, color]) => ({ name, color, is_default: true })
)
