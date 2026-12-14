/**
 * Background classes for sender avatars. Each one keeps white initials above
 * the WCAG AA 4.5:1 contrast ratio, in light and dark themes. Written out in
 * full so that Tailwind generates them.
 */
export const SENDER_AVATAR_COLORS = [
  'bg-red-700',
  'bg-orange-700',
  'bg-amber-700',
  'bg-lime-700',
  'bg-emerald-700',
  'bg-teal-700',
  'bg-sky-700',
  'bg-blue-700',
  'bg-indigo-600',
  'bg-violet-700',
  'bg-fuchsia-700',
  'bg-pink-700',
] as const

/** Stable color for a sender: the same address always gets the same color. */
export function getSenderAvatarColor(key: string): string {
  const normalized = key.trim().toLowerCase()
  let hash = 0
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash * 31 + normalized.charCodeAt(i)) | 0
  }
  return SENDER_AVATAR_COLORS[Math.abs(hash) % SENDER_AVATAR_COLORS.length]
}

/**
 * Up to two initials: first and last word of the name, otherwise the first
 * two parts of the address local part ("jean.dupont@x" gives "JD").
 */
export function getSenderInitials(name?: string, email?: string): string {
  const trimmedName = name?.trim()
  if (trimmedName) {
    const words = trimmedName.split(/\s+/).filter((w) => /\p{L}|\p{N}/u.test(w))
    if (words.length === 0) return trimmedName[0].toUpperCase()
    const first = words[0][0]
    const last = words.length > 1 ? words[words.length - 1][0] : ''
    return (first + last).toUpperCase()
  }
  const localPart = email?.split('@')[0]?.trim()
  if (!localPart) return '?'
  const parts = localPart.split(/[._\-+]+/).filter(Boolean)
  if (parts.length === 0) return localPart[0].toUpperCase()
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase()
}
