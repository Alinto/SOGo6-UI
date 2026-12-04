import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  allowInsecureServerFromArgv,
  isHttpUrl,
  isSameOrigin,
  isSecureUrl,
  normalizeServerUrl,
  serverUrlFromArgv,
} from '../server-url'

describe('normalizeServerUrl', () => {
  it('adds https and keeps only the origin', () => {
    assert.deepEqual(normalizeServerUrl('  webmail.example.com/en/u/0 '), {
      ok: true,
      origin: 'https://webmail.example.com',
    })
  })

  it('keeps an explicit port', () => {
    assert.deepEqual(normalizeServerUrl('https://mail.example.com:8443/'), {
      ok: true,
      origin: 'https://mail.example.com:8443',
    })
  })

  it('accepts http on local development hosts only', () => {
    assert.deepEqual(normalizeServerUrl('http://localhost:3000'), {
      ok: true,
      origin: 'http://localhost:3000',
    })
    assert.deepEqual(normalizeServerUrl('http://webmail.example.com'), {
      ok: false,
      error: 'insecure',
    })
  })

  it('accepts any http server when insecure servers are allowed', () => {
    assert.deepEqual(
      normalizeServerUrl('http://192.168.1.10:3000/en/auth/login', {
        allowInsecure: true,
      }),
      { ok: true, origin: 'http://192.168.1.10:3000' }
    )
    assert.deepEqual(
      normalizeServerUrl('file:///etc/passwd', { allowInsecure: true }),
      { ok: false, error: 'invalid' }
    )
    assert.equal(
      allowInsecureServerFromArgv(['x', '--allow-insecure-server']),
      true
    )
    assert.equal(allowInsecureServerFromArgv(['x']), false)
  })

  it('rejects empty input and other schemes', () => {
    assert.deepEqual(normalizeServerUrl('   '), { ok: false, error: 'empty' })
    assert.deepEqual(normalizeServerUrl('file:///etc/passwd'), {
      ok: false,
      error: 'invalid',
    })
    assert.deepEqual(normalizeServerUrl('javascript:alert(1)'), {
      ok: false,
      error: 'invalid',
    })
  })
})

describe('origin helpers', () => {
  it('compares origins, not prefixes', () => {
    assert.equal(
      isSameOrigin(
        'https://mail.example.com/en/u/0',
        'https://mail.example.com'
      ),
      true
    )
    assert.equal(
      isSameOrigin(
        'https://mail.example.com.evil.io/',
        'https://mail.example.com'
      ),
      false
    )
    assert.equal(isSameOrigin('not a url', 'https://mail.example.com'), false)
  })

  it('recognises http(s) URLs', () => {
    assert.equal(isHttpUrl('https://example.com'), true)
    assert.equal(isHttpUrl('mailto:a@b.c'), false)
    assert.equal(isHttpUrl('file:///tmp/x'), false)
  })

  it('accepts https, and http on local hosts only, as secure', () => {
    assert.equal(isSecureUrl('https://idp.example.com/auth'), true)
    assert.equal(isSecureUrl('http://localhost:8080/realms/x'), true)
    assert.equal(isSecureUrl('http://idp.example.com/auth'), false)
    assert.equal(isSecureUrl('not a url'), false)
  })

  it('reads --server-url from argv', () => {
    assert.equal(
      serverUrlFromArgv([
        'electron',
        '.',
        '--server-url=http://localhost:3000',
      ]),
      'http://localhost:3000'
    )
    assert.equal(serverUrlFromArgv(['electron', '.']), null)
  })
})
