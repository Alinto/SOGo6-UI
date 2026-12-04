import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  apiOriginFromEnv,
  checkInstance,
  isSogoEnvPayload,
  toCount,
} from '../instance-check'

describe('toCount', () => {
  it('clamps to a non-negative integer', () => {
    assert.equal(toCount(3.7), 3)
    assert.equal(toCount(-2), 0)
    assert.equal(toCount('12'), 12)
    assert.equal(toCount(Number.NaN), 0)
    assert.equal(toCount({}), 0)
    assert.equal(toCount(1e9), 99999)
  })
})

describe('isSogoEnvPayload', () => {
  it('accepts the /env payload of SOGo6-UI', () => {
    assert.equal(isSogoEnvPayload({ SSE_ENABLED: true }), true)
    assert.equal(isSogoEnvPayload({ SSE_ENABLED: 'true' }), false)
    assert.equal(isSogoEnvPayload([]), false)
    assert.equal(isSogoEnvPayload(null), false)
  })
})

describe('apiOriginFromEnv', () => {
  it('resolves an absolute or relative API base URL', () => {
    assert.equal(
      apiOriginFromEnv(
        { REACT_APP_API_BASE_URL: 'http://127.0.0.1:5000/api/user/v1' },
        'http://localhost:3002'
      ),
      'http://127.0.0.1:5000'
    )
    assert.equal(
      apiOriginFromEnv(
        { REACT_APP_API_BASE_URL: '/api/user/v1' },
        'https://mail.example.com'
      ),
      'https://mail.example.com'
    )
  })

  it('returns null without a usable value', () => {
    assert.equal(apiOriginFromEnv({}, 'https://x.test'), null)
    assert.equal(
      apiOriginFromEnv({ REACT_APP_API_BASE_URL: '  ' }, 'https://x.test'),
      null
    )
    assert.equal(apiOriginFromEnv(null, 'https://x.test'), null)
  })
})

describe('checkInstance', () => {
  const json = (body: unknown, status = 200) =>
    Promise.resolve(new Response(JSON.stringify(body), { status }))

  it('fetches /env on the origin', async () => {
    let requested = ''
    const result = await checkInstance('https://mail.example.com', (url) => {
      requested = url
      return json({
        SSE_ENABLED: false,
        REACT_APP_API_BASE_URL: 'https://api.example.com/api/user/v1',
      })
    })
    assert.deepEqual(result, { ok: true, apiOrigin: 'https://api.example.com' })
    assert.equal(requested, 'https://mail.example.com/env')
  })

  it('reports a server that is not SOGo6-UI', async () => {
    const notSogo = { ok: false, error: 'not_sogo' }
    assert.deepEqual(
      await checkInstance('https://x.test', () => json({ hello: 1 })),
      notSogo
    )
    assert.deepEqual(
      await checkInstance('https://x.test', () => json({}, 404)),
      notSogo
    )
    assert.deepEqual(
      await checkInstance('https://x.test', () =>
        Promise.resolve(new Response('<html>'))
      ),
      notSogo
    )
  })

  it('reports a network failure as unreachable', async () => {
    assert.deepEqual(
      await checkInstance('https://x.test', () =>
        Promise.reject(new Error('ECONNREFUSED'))
      ),
      { ok: false, error: 'unreachable' }
    )
  })
})
