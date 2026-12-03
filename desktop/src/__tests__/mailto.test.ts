import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isMailtoUrl, mailtoFromArgv } from '../mailto'

describe('mailtoFromArgv', () => {
  it('finds a mailto argument whatever its case', () => {
    assert.equal(
      mailtoFromArgv(['/opt/SOGo/sogo', '--no-sandbox', 'MAILTO:a@b.c']),
      'MAILTO:a@b.c'
    )
  })

  it('returns null without one', () => {
    assert.equal(mailtoFromArgv(['/opt/SOGo/sogo']), null)
  })
})

describe('isMailtoUrl', () => {
  it('matches mailto links only', () => {
    assert.equal(isMailtoUrl('MailTo:a@b.c'), true)
    assert.equal(isMailtoUrl('https://x.test/mailto:a@b.c'), false)
  })
})
