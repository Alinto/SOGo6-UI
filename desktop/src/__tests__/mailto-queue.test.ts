import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { MailtoQueue } from '../mailto-queue'

describe('MailtoQueue', () => {
  it('keeps a link until the page is ready', () => {
    const queue = new MailtoQueue('mailto:first@b.c')
    assert.equal(queue.take(1), null)
    queue.setReady(1, true)
    assert.equal(queue.take(1), 'mailto:first@b.c')
    assert.equal(queue.take(1), null)
  })

  it('keeps only the last link', () => {
    const queue = new MailtoQueue()
    queue.push('mailto:a@b.c')
    queue.push('mailto:b@b.c')
    queue.setReady(1, true)
    assert.equal(queue.take(1), 'mailto:b@b.c')
  })

  it('only delivers to the page that said it is ready', () => {
    const queue = new MailtoQueue()
    queue.setReady(1, true)
    queue.push('mailto:a@b.c')
    assert.equal(queue.take(2), null)
    // A page that was never ready cannot reset another one.
    queue.setReady(2, false)
    assert.equal(queue.isReady(1), true)
    queue.setReady(1, false)
    assert.equal(queue.take(1), null)
    queue.setReady(1, true)
    assert.equal(queue.take(1), 'mailto:a@b.c')
  })
})
