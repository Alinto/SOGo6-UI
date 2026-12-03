import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  decideNavigation,
  decideRedirect,
  type NavigationContext,
} from '../navigation-policy'

const ctx = (authOrigins: string[] = []): NavigationContext => ({
  serverOrigin: 'https://mail.example.com',
  apiOrigin: 'https://api.example.com',
  authOrigins: new Set(authOrigins),
})

const UI_PAGE = 'https://mail.example.com/fr/auth/login'
const IDP_PAGE = 'https://idp.example.com/realms/x/login'

describe('decideNavigation', () => {
  it('stays on the SOGo6-UI and API origins', () => {
    assert.deepEqual(
      decideNavigation('https://mail.example.com/fr/u/0/INBOX', null, ctx()),
      { action: 'allow' }
    )
    assert.deepEqual(
      decideNavigation('https://api.example.com/api/callback', IDP_PAGE, ctx()),
      { action: 'allow' }
    )
  })

  it('trusts the identity provider the UI sends the user to', () => {
    assert.deepEqual(
      decideNavigation(`${IDP_PAGE}?client_id=sogo`, UI_PAGE, ctx()),
      { action: 'allow', authOrigin: 'https://idp.example.com' }
    )
    assert.deepEqual(
      decideNavigation(
        'https://idp.example.com/realms/x/login-actions',
        IDP_PAGE,
        ctx(['https://idp.example.com'])
      ),
      { action: 'allow' }
    )
  })

  it('opens other pages in the browser', () => {
    // A link on the identity provider page.
    assert.deepEqual(
      decideNavigation('https://example.org/privacy', IDP_PAGE, ctx()),
      { action: 'external' }
    )
    // No initiator (e.g. a navigation not started by a page).
    assert.deepEqual(decideNavigation('https://example.org/', null, ctx()), {
      action: 'external',
    })
    // Plain http is never trusted, even from the UI.
    assert.deepEqual(
      decideNavigation('http://idp.example.com/login', UI_PAGE, ctx()),
      { action: 'external' }
    )
  })

  it('hands mailto links over and refuses other schemes', () => {
    assert.deepEqual(decideNavigation('mailto:a@b.c', UI_PAGE, ctx()), {
      action: 'mailto',
    })
    assert.deepEqual(decideNavigation('file:///etc/passwd', UI_PAGE, ctx()), {
      action: 'deny',
    })
    assert.deepEqual(decideNavigation('javascript:alert(1)', UI_PAGE, ctx()), {
      action: 'deny',
    })
  })

  it('accepts a local identity provider over http in development', () => {
    const local: NavigationContext = {
      serverOrigin: 'http://localhost:3002',
      apiOrigin: 'http://127.0.0.1:5000',
      authOrigins: new Set(),
    }
    assert.deepEqual(
      decideNavigation(
        'http://localhost:8080/realms/sogo/protocol/openid-connect/auth',
        'http://localhost:3002/fr/auth/login',
        local
      ),
      { action: 'allow', authOrigin: 'http://localhost:8080' }
    )
  })
})

describe('decideRedirect', () => {
  it('follows secure redirects and learns their origin', () => {
    assert.deepEqual(
      decideRedirect('https://login.partner.example/saml', ctx()),
      { action: 'allow', authOrigin: 'https://login.partner.example' }
    )
    assert.deepEqual(
      decideRedirect(
        'https://mail.example.com/fr/auth/login/sso#token=x',
        ctx()
      ),
      { action: 'allow' }
    )
  })

  it('refuses insecure or non-web redirects', () => {
    assert.deepEqual(decideRedirect('http://evil.example/', ctx()), {
      action: 'deny',
    })
    assert.deepEqual(decideRedirect('data:text/html,x', ctx()), {
      action: 'deny',
    })
  })
})
