import type { Signature } from '@/features/user-profile/profile-types'
import {
  getComposeSignatureName,
  getDefaultSignatureName,
  getSignatureContent,
  normalizeSignatures,
  setDefaultSignature,
} from '../signatures'

const SIGNATURES: Signature[] = [
  { name: 'Work', content: '<p>Work</p>', isDefault: false },
  { name: 'Home', content: '<p>Home</p>', isDefault: true },
]

describe('signatures', () => {
  describe('normalizeSignatures', () => {
    it('keeps a list as it is', () => {
      expect(normalizeSignatures(SIGNATURES)).toBe(SIGNATURES)
    })

    it('converts the legacy { name: content } format, without default', () => {
      expect(normalizeSignatures({ Work: '<p>Work</p>' })).toEqual([
        { name: 'Work', content: '<p>Work</p>', isDefault: false },
      ])
    })

    it('returns an empty list when there are no signatures', () => {
      expect(normalizeSignatures(undefined)).toEqual([])
      expect(normalizeSignatures(null)).toEqual([])
    })
  })

  describe('getSignatureContent', () => {
    it('returns the content of the named signature', () => {
      expect(getSignatureContent(SIGNATURES, 'Work')).toBe('<p>Work</p>')
    })

    it('returns an empty string for no signature or an unknown one', () => {
      expect(getSignatureContent(SIGNATURES, null)).toBe('')
      expect(getSignatureContent(SIGNATURES, 'Other')).toBe('')
    })
  })

  describe('getDefaultSignatureName', () => {
    it('returns the default signature', () => {
      expect(getDefaultSignatureName(SIGNATURES)).toBe('Home')
    })

    it('returns null when no signature is the default one', () => {
      expect(
        getDefaultSignatureName([{ ...SIGNATURES[0], isDefault: false }])
      ).toBeNull()
      expect(getDefaultSignatureName({ Work: 'a' })).toBeNull()
    })
  })

  describe('setDefaultSignature', () => {
    it('makes the named signature the only default one', () => {
      expect(
        setDefaultSignature(SIGNATURES, 'Work').map((s) => s.isDefault)
      ).toEqual([true, false])
    })

    it('removes the default signature with null', () => {
      expect(
        setDefaultSignature(SIGNATURES, null).some((s) => s.isDefault)
      ).toBe(false)
    })
  })

  describe('getComposeSignatureName', () => {
    it('returns the default signature when the user signs this message type', () => {
      expect(getComposeSignatureName(SIGNATURES, 'new', ['new'])).toBe('Home')
      expect(getComposeSignatureName(SIGNATURES, 'reply', ['reply'])).toBe(
        'Home'
      )
      expect(
        getComposeSignatureName(SIGNATURES, 'forward', ['new', 'forward'])
      ).toBe('Home')
    })

    it('returns null when the user does not sign this message type', () => {
      expect(getComposeSignatureName(SIGNATURES, 'reply', ['new'])).toBeNull()
      expect(getComposeSignatureName(SIGNATURES, 'new', [])).toBeNull()
      expect(getComposeSignatureName(SIGNATURES, 'new', undefined)).toBeNull()
    })

    it('returns null when the identity has no default signature', () => {
      expect(
        getComposeSignatureName(setDefaultSignature(SIGNATURES, null), 'new', [
          'new',
        ])
      ).toBeNull()
    })
  })
})
