import type {
  MfaCodeRequest,
  MfaEnrollBeginRequest,
  MfaEnrollBeginResponse,
} from '@/features/auth/components/store/auth.api'
import { apiSlice, MFA_SLICE } from '@/lib/redux/api/api-slice'
import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit'

/** Active method of the user. Never contains the secret. */
export interface MfaMethodStatus {
  provider: string
  created_at: string | null
  last_used_at: string | null
}

export interface MfaStatus {
  enabled: boolean
  enforced: boolean
  allowed_methods: string[]
  method: MfaMethodStatus | null
}

export interface MfaStatusResponse {
  data: MfaStatus
  error_code: string
  error_msg: string
}

/** MFA of the authenticated user (preferences -> security), sent with the user session */
export const mfaApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getMfaStatus: builder.query<MfaStatusResponse, void>({
      query: () => 'mfa',
      providesTags: [MFA_SLICE],
    }),

    // Start a setup: `password` for the first method, `code` (current method) to replace it.
    // Nothing is saved until confirmMfaSetup.
    beginMfaSetup: builder.mutation<
      MfaEnrollBeginResponse,
      MfaEnrollBeginRequest
    >({
      query: (body) => ({ url: 'mfa', method: 'POST', body }),
    }),

    // confirm and disable return the new state: written to the cache right away,
    // so the screen never shows the old method while a refetch is running
    confirmMfaSetup: builder.mutation<MfaStatusResponse, MfaCodeRequest>({
      query: (body) => ({ url: 'mfa/confirm', method: 'POST', body }),
      onQueryStarted: (_, api) => storeMfaStatus(api),
    }),

    disableMfa: builder.mutation<MfaStatusResponse, MfaCodeRequest>({
      query: (body) => ({ url: 'mfa', method: 'DELETE', body }),
      onQueryStarted: (_, api) => storeMfaStatus(api),
    }),
  }),
})

/** Write the MFA state returned by a mutation into the getMfaStatus cache (nothing on error) */
export async function storeMfaStatus({
  dispatch,
  queryFulfilled,
}: {
  dispatch: ThunkDispatch<unknown, unknown, UnknownAction>
  queryFulfilled: Promise<{ data: MfaStatusResponse }>
}) {
  try {
    const { data } = await queryFulfilled
    if (data?.data) {
      // Synchronous, unlike upsertQueryData which goes through a thunk:
      // the cache is updated as soon as the response is there
      dispatch(
        mfaApi.util.upsertQueryEntries([
          { endpointName: 'getMfaStatus', arg: undefined, value: data },
        ])
      )
    }
  } catch {
    // The error is handled by the caller (unwrap)
  }
}

export const {
  useGetMfaStatusQuery,
  useBeginMfaSetupMutation,
  useConfirmMfaSetupMutation,
  useDisableMfaMutation,
} = mfaApi
