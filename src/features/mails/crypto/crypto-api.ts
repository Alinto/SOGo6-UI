import { apiSlice } from '@/lib/redux/api/api-slice'
import type { BackendResponse } from '../store/mail-api-types'
import type {
  MailCryptoProtocol,
  MailKey,
  MailKeyPreview,
  MailSigner,
} from './crypto-types'

const MAIL_KEYS_TAG = 'mail_keys'

const injectedEndpoints = apiSlice
  .enhanceEndpoints({ addTagTypes: [MAIL_KEYS_TAG] })
  .injectEndpoints({
    endpoints: (builder) => ({
      // GET mailboxes/:id/keys — own keys of a mail account
      getOwnMailKeys: builder.query<BackendResponse<MailKey[]>, string>({
        query: (accountId) => `mailboxes/${accountId}/keys`,
        providesTags: [MAIL_KEYS_TAG],
      }),

      // POST mailboxes/:id/keys/smime — PKCS#12 import (multipart)
      importSmimeKey: builder.mutation<
        BackendResponse<MailKey>,
        { accountId: string; file: File; password: string }
      >({
        query: ({ accountId, file, password }) => {
          const formData = new FormData()
          formData.append('file', file)
          formData.append('password', password)
          return {
            url: `mailboxes/${accountId}/keys/smime`,
            method: 'POST',
            body: formData,
          }
        },
        invalidatesTags: [MAIL_KEYS_TAG],
      }),

      // POST mailboxes/:id/keys/pgp — armored secret key import (keys are made outside SOGo)
      addPgpKey: builder.mutation<
        BackendResponse<MailKey>,
        {
          accountId: string
          armored: string
          passphrase?: string
        }
      >({
        query: ({ accountId, ...body }) => ({
          url: `mailboxes/${accountId}/keys/pgp`,
          method: 'POST',
          body,
        }),
        invalidatesTags: [MAIL_KEYS_TAG],
      }),

      // DELETE mailboxes/:id/keys/:hash?confirm=true
      deleteOwnMailKey: builder.mutation<
        BackendResponse<null>,
        { accountId: string; hash: string }
      >({
        query: ({ accountId, hash }) => ({
          url: `mailboxes/${accountId}/keys/${hash}`,
          method: 'DELETE',
          params: { confirm: true },
        }),
        invalidatesTags: [MAIL_KEYS_TAG],
      }),

      // GET mailboxes/:id/keys/:hash/public — certificate (.pem) or public key (.asc)
      downloadPublicMailKey: builder.query<
        Blob,
        { accountId: string; hash: string }
      >({
        query: ({ accountId, hash }) => ({
          url: `mailboxes/${accountId}/keys/${hash}/public`,
          responseHandler: (response: Response) => response.blob(),
        }),
      }),

      // GET keys/contacts — public keys of the correspondents
      getContactMailKeys: builder.query<BackendResponse<MailKey[]>, void>({
        query: () => 'keys/contacts',
        providesTags: [MAIL_KEYS_TAG],
      }),

      // POST keys/contacts — .cer/.pem/.asc import (multipart)
      importContactMailKey: builder.mutation<
        BackendResponse<MailKey>,
        { file: File; email?: string }
      >({
        query: ({ file, email }) => {
          const formData = new FormData()
          formData.append('file', file)
          if (email) formData.append('email', email)
          return { url: 'keys/contacts', method: 'POST', body: formData }
        },
        invalidatesTags: [MAIL_KEYS_TAG],
      }),

      // POST keys/contacts with dry_run — read a key to show it first, nothing saved
      previewContactMailKey: builder.mutation<
        BackendResponse<MailKeyPreview>,
        { file: File; email?: string }
      >({
        query: ({ file, email }) => {
          const formData = new FormData()
          formData.append('file', file)
          formData.append('dry_run', 'true')
          if (email) formData.append('email', email)
          return { url: 'keys/contacts', method: 'POST', body: formData }
        },
      }),

      // DELETE keys/contacts/:hash
      deleteContactMailKey: builder.mutation<BackendResponse<null>, string>({
        query: (hash) => ({ url: `keys/contacts/${hash}`, method: 'DELETE' }),
        invalidatesTags: [MAIL_KEYS_TAG],
      }),

      // GET keys/lookup?protocol=&emails=a,b — which recipients have a key
      lookupMailKeys: builder.query<
        BackendResponse<Record<string, boolean>>,
        { protocol: MailCryptoProtocol; emails: string[] }
      >({
        query: ({ protocol, emails }) => ({
          url: 'keys/lookup',
          params: { protocol, emails: emails.join(',') },
        }),
        providesTags: [MAIL_KEYS_TAG],
      }),

      // GET mailboxes/:id/folders/:folder/mails/:uid/signer — signer certificate details
      getMailSigner: builder.query<
        BackendResponse<MailSigner>,
        { accountId: string; folder: string; mailId: string }
      >({
        query: ({ accountId, folder, mailId }) =>
          `mailboxes/${accountId}/folders/${encodeURIComponent(folder)}/mails/${encodeURIComponent(mailId)}/signer`,
        // Known keys decide the PGP signer: refresh with them
        providesTags: [MAIL_KEYS_TAG],
      }),

      // GET mailboxes/:id/folders/:folder/mails/:uid/signer/certificate — S/MIME signer certificate (.pem)
      downloadMailSignerCertificate: builder.query<
        Blob,
        { accountId: string; folder: string; mailId: string }
      >({
        query: ({ accountId, folder, mailId }) => ({
          url: `mailboxes/${accountId}/folders/${encodeURIComponent(folder)}/mails/${encodeURIComponent(mailId)}/signer/certificate`,
          responseHandler: (response: Response) => response.blob(),
        }),
      }),
    }),
    overrideExisting: true,
  })

export const {
  useGetOwnMailKeysQuery,
  useImportSmimeKeyMutation,
  useAddPgpKeyMutation,
  useDeleteOwnMailKeyMutation,
  useLazyDownloadPublicMailKeyQuery,
  useGetContactMailKeysQuery,
  useImportContactMailKeyMutation,
  usePreviewContactMailKeyMutation,
  useDeleteContactMailKeyMutation,
  useLookupMailKeysQuery,
  useGetMailSignerQuery,
  useLazyDownloadMailSignerCertificateQuery,
} = injectedEndpoints

/** Readable message of a failed API call (backend `error_msg`). */
export function apiErrorMessage(error: unknown): string {
  const data = (error as { data?: { error_code?: string; error_msg?: string } })
    ?.data
  if (data?.error_msg)
    return `${data.error_code ?? ''} ${data.error_msg}`.trim()
  return String((error as { status?: unknown })?.status ?? error)
}
