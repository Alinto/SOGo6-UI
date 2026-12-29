import { apiSlice } from '@/lib/redux/api/api-slice'

export interface ChangePasswordRequest {
  password: string
  new_password: string
}

export interface ChangePasswordResponse {
  data: null
  error_code: string
  error_msg: string
}

/**
 * Password change by the user (preferences -> security). The session goes on
 * with the same token; the other sessions of the user are ended.
 *
 * The name of the endpoint is known by lib/redux/api/password-change-guard.ts
 */
export const passwordApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    changePassword: builder.mutation<
      ChangePasswordResponse,
      ChangePasswordRequest
    >({
      query: (body) => ({ url: 'password', method: 'POST', body }),
    }),
  }),
})

export const { useChangePasswordMutation } = passwordApi
