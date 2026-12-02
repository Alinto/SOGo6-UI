/**
 * @jest-environment jsdom
 */
import {
  AUTH_SIGNAL_KEY,
  broadcastAuthChange,
  installCrossTabAuthSync,
  isForeignAuthChange,
  isForeignAuthSignal,
} from '../cross-tab-auth-sync'

const stored = (uid: string) =>
  JSON.stringify({
    token: `tok-${uid}`,
    user: { uid, cn: uid, email: `${uid}@x.y` },
    rememberMe: true,
  })

describe('isForeignAuthChange', () => {
  it('ignores tabs that are not logged in', () => {
    expect(isForeignAuthChange(null, stored('a'), null)).toBe(false)
  })

  it('logs out when another account logs in', () => {
    expect(isForeignAuthChange('a', null, stored('b'))).toBe(true)
  })

  it('keeps the session when the same account is written again', () => {
    expect(isForeignAuthChange('a', stored('a'), stored('a'))).toBe(false)
  })

  it('logs out when this account was removed by another tab', () => {
    expect(isForeignAuthChange('a', stored('a'), null)).toBe(true)
  })

  it('keeps a session-only tab when another account logs out', () => {
    expect(isForeignAuthChange('a', stored('b'), null)).toBe(false)
  })
})

describe('installCrossTabAuthSync', () => {
  function fire(init: StorageEventInit) {
    window.dispatchEvent(
      new StorageEvent('storage', { storageArea: localStorage, ...init })
    )
  }

  it('calls onForeignChange for a foreign login on the auth key only', () => {
    const onForeignChange = jest.fn()
    const uninstall = installCrossTabAuthSync({
      getCurrentUid: () => 'a',
      onForeignChange,
    })
    fire({ key: 'other', newValue: stored('b') })
    expect(onForeignChange).not.toHaveBeenCalled()
    fire({ key: 'sogo_auth', oldValue: null, newValue: stored('b') })
    expect(onForeignChange).toHaveBeenCalledTimes(1)
    uninstall()
    fire({ key: 'sogo_auth', oldValue: null, newValue: stored('c') })
    expect(onForeignChange).toHaveBeenCalledTimes(1)
  })

  it('replaces the previous listener when installed again', () => {
    const first = jest.fn()
    const second = jest.fn()
    installCrossTabAuthSync({
      getCurrentUid: () => 'a',
      onForeignChange: first,
    })
    const uninstall = installCrossTabAuthSync({
      getCurrentUid: () => 'a',
      onForeignChange: second,
    })
    fire({ key: 'sogo_auth', oldValue: stored('a'), newValue: null })
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
    uninstall()
  })
})

describe('login / logout signal (OP#3248)', () => {
  function fireSignal(newValue: string | null) {
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: AUTH_SIGNAL_KEY,
        oldValue: null,
        newValue,
        storageArea: localStorage,
      })
    )
  }

  it('ends the session on a logout of this account or a login of another', () => {
    expect(isForeignAuthSignal('a', { type: 'logout', uid: 'a' })).toBe(true)
    expect(isForeignAuthSignal('a', { type: 'login', uid: 'b' })).toBe(true)
    expect(isForeignAuthSignal('a', { type: 'logout', uid: 'b' })).toBe(false)
    expect(isForeignAuthSignal('a', { type: 'login', uid: 'a' })).toBe(false)
    expect(isForeignAuthSignal(null, { type: 'login', uid: 'b' })).toBe(false)
    expect(isForeignAuthSignal('a', null)).toBe(false)
  })

  it('writes the signal then removes it', () => {
    const setItem = jest.spyOn(Storage.prototype, 'setItem')
    broadcastAuthChange({ type: 'logout', uid: 'a' })
    expect(setItem).toHaveBeenCalledWith(
      AUTH_SIGNAL_KEY,
      JSON.stringify({ type: 'logout', uid: 'a' })
    )
    expect(localStorage.getItem(AUTH_SIGNAL_KEY)).toBeNull()
    setItem.mockRestore()
  })

  it('does not throw when storage is unavailable', () => {
    const setItem = jest
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('QuotaExceededError')
      })
    expect(() => broadcastAuthChange({ type: 'login', uid: 'a' })).not.toThrow()
    setItem.mockRestore()
  })

  it('calls onForeignChange for a foreign signal only', () => {
    const onForeignChange = jest.fn()
    const uninstall = installCrossTabAuthSync({
      getCurrentUid: () => 'a',
      onForeignChange,
    })
    fireSignal(null)
    fireSignal('not json')
    fireSignal(JSON.stringify({ type: 'other', uid: 'b' }))
    fireSignal(JSON.stringify({ type: 'logout', uid: 'b' }))
    fireSignal(JSON.stringify({ type: 'login', uid: 'a' }))
    expect(onForeignChange).not.toHaveBeenCalled()

    fireSignal(JSON.stringify({ type: 'logout', uid: 'a' }))
    fireSignal(JSON.stringify({ type: 'login', uid: 'b' }))
    expect(onForeignChange).toHaveBeenCalledTimes(2)
    uninstall()
  })
})
