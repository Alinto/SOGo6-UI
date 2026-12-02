import type { Signature } from '@/features/user-profile/profile-types'
import {
  collectIdentitySignatures,
  isKnownSignatureContent,
  sanitizeSignatureHtml,
} from '../signature-widget-content'

const TRAPPED_CONTENT = '<img src=x onerror=alert(document.domain)>'

describe('signature-widget-content', () => {
  describe('sanitizeSignatureHtml', () => {
    it('removes event handlers from a trapped data-content', () => {
      const html = sanitizeSignatureHtml(TRAPPED_CONTENT)

      expect(html).not.toMatch(/onerror/i)
      expect(html).not.toMatch(/alert/)
    })

    it('removes scripts and javascript: links', () => {
      const html = sanitizeSignatureHtml(
        '<script>alert(1)</script><a href="javascript:alert(1)">x</a>'
      )

      expect(html).not.toMatch(/<script/i)
      expect(html).not.toMatch(/javascript:/i)
    })

    it('keeps a regular signature, remote logo included', () => {
      const html = sanitizeSignatureHtml(
        '<p><strong>Jane Doe</strong></p><img src="https://example.com/logo.png" alt="Logo">'
      )

      expect(html).toContain('<strong>Jane Doe</strong>')
      expect(html).toContain('src="https://example.com/logo.png"')
    })
  })

  describe('collectIdentitySignatures', () => {
    it('gathers the non-empty signatures of every identity', () => {
      const signatures = collectIdentitySignatures([
        {
          signatures: [
            { name: 'work', content: '<p>Work</p>', isDefault: true },
            { name: 'empty', content: ' ', isDefault: false },
          ],
        },
        {
          signatures: [
            { name: 'home', content: '<p>Home</p>', isDefault: false },
          ],
        },
        null,
        undefined,
      ])

      expect([...signatures]).toEqual(['<p>Work</p>', '<p>Home</p>'])
    })

    it('reads signatures still stored in the legacy { name: content } format', () => {
      const signatures = collectIdentitySignatures([
        {
          signatures: { work: '<p>Work</p>' } as unknown as Signature[],
        },
      ])

      expect([...signatures]).toEqual(['<p>Work</p>'])
    })
  })

  describe('isKnownSignatureContent', () => {
    const known = collectIdentitySignatures([
      {
        signatures: [
          { name: 'work', content: '<p>Work</p>', isDefault: false },
        ],
      },
    ])

    it('accepts one of the user signatures', () => {
      expect(isKnownSignatureContent('<p>Work</p>', known)).toBe(true)
    })

    it('rejects a data-content coming from an external mail', () => {
      expect(isKnownSignatureContent(TRAPPED_CONTENT, known)).toBe(false)
    })

    it('rejects an empty content', () => {
      expect(isKnownSignatureContent('', known)).toBe(false)
      expect(isKnownSignatureContent(null, known)).toBe(false)
    })
  })
})
