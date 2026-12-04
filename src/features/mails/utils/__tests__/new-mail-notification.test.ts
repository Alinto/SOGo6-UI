import { buildNewMailNotification } from '@/features/mails/utils/new-mail-notification'

const texts = {
  defaultSender: 'Unknown sender',
  defaultSubject: 'New message',
  hiddenTitle: 'New message',
  hiddenBody: 'You have received a new message.',
}

describe('buildNewMailNotification', () => {
  it('shows the sender, subject and a flattened preview', () => {
    expect(
      buildNewMailNotification(
        {
          id: '42',
          subject: ' Hello ',
          from: { name: 'Ann', email: 'ann@example.com' },
          preview: 'Hi,\n\n  how are you?',
        },
        { hideContent: false },
        texts
      )
    ).toEqual({
      title: 'Ann',
      body: 'Hello\nHi, how are you?',
      tag: 'sogo-mail-42',
      mailId: '42',
    })
  })

  it('truncates a long preview', () => {
    const { body } = buildNewMailNotification(
      { subject: 'S', preview: 'x'.repeat(500) },
      { hideContent: false },
      texts
    )
    const preview = body.split('\n')[1]
    expect(preview).toHaveLength(140)
    expect(preview.endsWith('…')).toBe(true)
  })

  it('falls back to the email, then to default texts', () => {
    expect(
      buildNewMailNotification(
        { id: 7, from: { email: 'ann@example.com' } },
        { hideContent: false },
        texts
      )
    ).toMatchObject({
      title: 'ann@example.com',
      body: 'New message',
      mailId: '7',
    })
    expect(
      buildNewMailNotification('not json', { hideContent: false }, texts)
    ).toEqual({
      title: 'Unknown sender',
      body: 'New message',
      tag: 'sogo-mail',
      mailId: null,
    })
  })

  it('hides the content when asked', () => {
    expect(
      buildNewMailNotification(
        { id: '42', subject: 'Secret', from: { name: 'Ann' }, preview: 'x' },
        { hideContent: true },
        texts
      )
    ).toEqual({
      title: 'New message',
      body: 'You have received a new message.',
      tag: 'sogo-mail-42',
      mailId: '42',
    })
  })
})
