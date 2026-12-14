import {
  getSenderAvatarColor,
  getSenderInitials,
  SENDER_AVATAR_COLORS,
} from '../sender-avatar'

describe('sender-avatar', () => {
  describe('getSenderInitials', () => {
    it.each([
      ['Jean Dupont', undefined, 'JD'],
      ['Jean Pierre Dupont', 'x@y.org', 'JD'],
      ['didy', undefined, 'D'],
      ['  ', 'jean.dupont@example.org', 'JD'],
      [undefined, 'sogo-tests1@example.org', 'ST'],
      [undefined, 'sogo@example.org', 'S'],
      [undefined, undefined, '?'],
      [undefined, '', '?'],
    ])('name %p, email %p gives %p', (name, email, expected) => {
      expect(getSenderInitials(name, email)).toBe(expected)
    })
  })

  describe('getSenderAvatarColor', () => {
    it('is stable and case-insensitive', () => {
      expect(getSenderAvatarColor('Bob@Example.org')).toBe(
        getSenderAvatarColor('bob@example.org')
      )
    })

    it('always returns a class of the palette', () => {
      for (const key of ['', 'a', 'sogo@example.org', 'x'.repeat(500)]) {
        expect(SENDER_AVATAR_COLORS).toContain(getSenderAvatarColor(key))
      }
    })

    it('spreads different senders over several colors', () => {
      const colors = new Set(
        ['a@x.org', 'b@x.org', 'c@x.org', 'd@x.org', 'e@x.org', 'f@x.org'].map(
          getSenderAvatarColor
        )
      )
      expect(colors.size).toBeGreaterThan(2)
    })
  })
})
