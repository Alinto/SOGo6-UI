import {
  mfaApi,
  storeMfaStatus,
  type MfaStatusResponse,
} from '@/features/user-settings/security/store/mfa-api'
import { makeStore } from '@/lib/redux/store'

const status = (method: MfaStatusResponse['data']['method']) =>
  ({
    data: {
      enabled: true,
      enforced: false,
      allowed_methods: ['totp'],
      method,
    },
    error_code: '',
    error_msg: '',
  }) satisfies MfaStatusResponse

const totp = {
  provider: 'totp',
  created_at: '2026-12-01T10:00:00Z',
  last_used_at: null,
}

const seed = (store: ReturnType<typeof makeStore>, value: MfaStatusResponse) =>
  store.dispatch(
    mfaApi.util.upsertQueryEntries([
      { endpointName: 'getMfaStatus', arg: undefined, value },
    ])
  )

const cachedStatus = (store: ReturnType<typeof makeStore>) =>
  mfaApi.endpoints.getMfaStatus.select()(store.getState()).data

describe('storeMfaStatus', () => {
  it('writes the state returned by the mutation into the status cache', async () => {
    const store = makeStore()
    seed(store, status(totp))

    await storeMfaStatus({
      dispatch: store.dispatch,
      queryFulfilled: Promise.resolve({ data: status(null) }),
    })

    expect(cachedStatus(store)).toEqual(status(null))
  })

  it('fills the cache when the status was never loaded', async () => {
    const store = makeStore()

    await storeMfaStatus({
      dispatch: store.dispatch,
      queryFulfilled: Promise.resolve({ data: status(totp) }),
    })

    expect(cachedStatus(store)).toEqual(status(totp))
  })

  it('keeps the cache and does not throw when the mutation fails', async () => {
    const store = makeStore()
    seed(store, status(totp))

    await expect(
      storeMfaStatus({
        dispatch: store.dispatch,
        queryFulfilled: Promise.reject({ error: { status: 400 } }),
      })
    ).resolves.toBeUndefined()

    expect(cachedStatus(store)).toEqual(status(totp))
  })

  it('ignores a response without state', async () => {
    const store = makeStore()
    seed(store, status(totp))

    await storeMfaStatus({
      dispatch: store.dispatch,
      queryFulfilled: Promise.resolve({
        data: { error_code: '', error_msg: '' } as MfaStatusResponse,
      }),
    })

    expect(cachedStatus(store)).toEqual(status(totp))
  })
})
