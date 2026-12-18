import reducer, {
  createDraft,
  setDraftCrypto,
} from '../../store/mail-compose-slice'

describe('setDraftCrypto', () => {
  it('stores the signature / encryption options of a draft', () => {
    let state = reducer(undefined, createDraft({ draftId: 'd1' }))
    state = reducer(
      state,
      setDraftCrypto({
        draftId: 'd1',
        crypto: { protocol: 'pgp', sign: true, encrypt: true },
      })
    )
    expect(state.drafts.d1.crypto).toEqual({
      protocol: 'pgp',
      sign: true,
      encrypt: true,
    })
  })

  it('merges successive changes', () => {
    let state = reducer(undefined, createDraft({ draftId: 'd1' }))
    state = reducer(
      state,
      setDraftCrypto({
        draftId: 'd1',
        crypto: { sign: true },
        defaultProtocol: 'pgp',
      })
    )
    state = reducer(
      state,
      setDraftCrypto({ draftId: 'd1', crypto: { encrypt: true } })
    )
    expect(state.drafts.d1.crypto).toEqual({
      protocol: 'pgp',
      sign: true,
      encrypt: true,
    })
  })

  it('remembers that the user set Encrypt', () => {
    let state = reducer(undefined, createDraft({ draftId: 'd1' }))
    state = reducer(
      state,
      setDraftCrypto({ draftId: 'd1', crypto: { encrypt: true } })
    )
    expect(state.drafts.d1.cryptoEncryptSetByUser).toBeUndefined()
    state = reducer(
      state,
      setDraftCrypto({
        draftId: 'd1',
        crypto: { encrypt: false },
        encryptSetByUser: true,
      })
    )
    expect(state.drafts.d1.cryptoEncryptSetByUser).toBe(true)
    expect(state.drafts.d1.crypto?.encrypt).toBe(false)
  })

  it('ignores an unknown draft', () => {
    const state = reducer(
      undefined,
      setDraftCrypto({
        draftId: 'nope',
        crypto: { protocol: 'smime', sign: true, encrypt: false },
      })
    )
    expect(state.drafts.nope).toBeUndefined()
  })
})
