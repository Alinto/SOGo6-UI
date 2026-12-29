import '@testing-library/jest-dom'

// Mock env-service
const mockFetchEnvVars = jest.fn()
jest.mock('@/lib/env-service', () => ({
  fetchEnvVars: mockFetchEnvVars,
  clearEnvCache: jest.fn(),
}))

// Mock @reduxjs/toolkit/query/react
const mockApiSlice = {
  reducerPath: 'api',
  reducer: jest.fn(),
  middleware: jest.fn(),
  endpoints: jest.fn(),
}

const mockCreateApi = jest.fn(() => mockApiSlice)
const mockFetchBaseQuery = jest.fn(() => jest.fn())

jest.mock('@reduxjs/toolkit/query/react', () => ({
  createApi: mockCreateApi,
  fetchBaseQuery: mockFetchBaseQuery,
}))

describe('API Slice', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.resetModules()
    // Mock fetchEnvVars to return /fakeApi
    mockFetchEnvVars.mockResolvedValue({
      REACT_APP_API_BASE_URL: '/fakeApi',
    })
  })

  describe('apiSlice creation', () => {
    it('should create API slice with correct configuration', async () => {
      await import('../api-slice')

      expect(mockCreateApi).toHaveBeenCalledWith({
        reducerPath: 'api',
        tagTypes: expect.arrayContaining([
          'address_books_settings',
          'general_settings',
          'mail_filters_settings',
          'mail_general_settings',
          'mail_notifications_settings',
          'mail_vacation_settings',
          'mail_forward_settings',
          'address_books',
          'vcard',
          'mail/folders',
          'folder/messages',
          'preferences',
          'mails/folders',
          'adminConfig',
          'adminConfig/domain',
          'adminConfig/rules',
        ]),
        baseQuery: expect.any(Function),
        endpoints: expect.any(Function),
      })
    })

    it('should configure fetchBaseQuery with correct base URL', async () => {
      await import('../api-slice')

      // Get the baseQuery function that was passed to createApi
      const createApiCall = (mockCreateApi.mock.calls as any)[0]
      const baseQueryFn = createApiCall?.[0]?.baseQuery

      expect(baseQueryFn).toBeInstanceOf(Function)

      // Call the dynamic base query function to ensure it fetches env vars
      await baseQueryFn({} as any, {} as any, {} as any)

      expect(mockFetchEnvVars).toHaveBeenCalled()
      expect(mockFetchBaseQuery).toHaveBeenCalledWith(
        expect.objectContaining({
          baseUrl: '/fakeApi',
          timeout: 20_000,
        })
      )
    })

    it('should export apiSlice', async () => {
      const { apiSlice } = await import('../api-slice')

      expect(apiSlice).toBe(mockApiSlice)
    })
  })

  describe('tag types configuration', () => {
    it('should include all required tag types', async () => {
      await import('../api-slice')

      expect(mockCreateApi).toHaveBeenCalled()
      const createApiCall = (mockCreateApi.mock.calls as any)[0]?.[0]
      const tagTypes = createApiCall?.tagTypes

      const expectedTagTypes = [
        'address_books_settings',
        'general_settings',
        'mail_filters_settings',
        'mail_general_settings',
        'mail_notifications_settings',
        'mail_vacation_settings',
        'mail_forward_settings',
        'address_books',
        'vcard',
        'mail/folders',
        'folder/messages',
        'folder/share',
        'preferences',
        'mails/folders',
        'adminConfig',
        'adminConfig/domain',
        'adminConfig/rules',
        'contacts_autocomplete',
        'contacts_gab_autocomplete',
        'tasks',
        'jobs',
      ]

      expectedTagTypes.forEach((tagType) => {
        expect(tagTypes).toContain(tagType)
      })
    })

    it('should have correct number of tag types', async () => {
      await import('../api-slice')

      expect(mockCreateApi).toHaveBeenCalled()
      const createApiCall = (mockCreateApi.mock.calls as any)[0]?.[0]
      const tagTypes = createApiCall?.tagTypes

      expect(tagTypes).toHaveLength(45)
    })

    it('should use readonly tag types array', async () => {
      await import('../api-slice')

      expect(mockCreateApi).toHaveBeenCalled()
      const createApiCall = (mockCreateApi.mock.calls as any)[0]?.[0]
      const tagTypes = createApiCall?.tagTypes

      // Should be an array (readonly arrays are still arrays at runtime)
      expect(Array.isArray(tagTypes)).toBe(true)
    })
  })

  describe('base query configuration', () => {
    it('should use /fakeApi as base URL', async () => {
      await import('../api-slice')

      // Get the baseQuery function that was passed to createApi
      const createApiCall = (mockCreateApi.mock.calls as any)[0]
      const baseQueryFn = createApiCall?.[0]?.baseQuery

      expect(baseQueryFn).toBeInstanceOf(Function)

      // Call the dynamic base query function to test it fetches env and configures baseUrl
      await baseQueryFn({} as any, {} as any, {} as any)

      expect(mockFetchEnvVars).toHaveBeenCalled()
      expect(mockFetchBaseQuery).toHaveBeenCalledWith(
        expect.objectContaining({
          baseUrl: '/fakeApi',
          timeout: 20_000,
        })
      )
    })

    it('should configure base query correctly', async () => {
      await import('../api-slice')

      expect(mockCreateApi).toHaveBeenCalled()
      const createApiCall = (mockCreateApi.mock.calls as any)[0]?.[0]

      // baseQuery should be the dynamicBaseQuery function
      expect(createApiCall?.baseQuery).toBeInstanceOf(Function)
    })
  })

  describe('endpoints configuration', () => {
    it('should have empty endpoints function', async () => {
      await import('../api-slice')

      expect(mockCreateApi).toHaveBeenCalled()
      const createApiCall = (mockCreateApi.mock.calls as any)[0]?.[0]
      const endpointsFunction = createApiCall?.endpoints

      expect(typeof endpointsFunction).toBe('function')

      // The endpoints function should return an empty object
      const result = endpointsFunction()
      expect(result).toEqual({})
    })

    it('should be a function that returns empty object', async () => {
      await import('../api-slice')

      expect(mockCreateApi).toHaveBeenCalled()
      const createApiCall = (mockCreateApi.mock.calls as any)[0]?.[0]
      const endpointsFunction = createApiCall?.endpoints

      expect(endpointsFunction).toBeInstanceOf(Function)
      expect(endpointsFunction()).toEqual({})
    })
  })

  describe('reducer path', () => {
    it('should use "api" as reducer path', async () => {
      await import('../api-slice')

      expect(mockCreateApi).toHaveBeenCalled()
      const createApiCall = (mockCreateApi.mock.calls as any)[0]?.[0]

      expect(createApiCall?.reducerPath).toBe('api')
    })
  })

  describe('module exports', () => {
    it('should export apiSlice as named export', async () => {
      const apiSliceModule = await import('../api-slice')

      expect(apiSliceModule.apiSlice).toBeDefined()
      expect(apiSliceModule.apiSlice).toBe(mockApiSlice)
    })

    it('should not have default export', async () => {
      const apiSliceModule = await import('../api-slice')

      expect('default' in apiSliceModule).toBe(false)
    })
  })

  describe('API slice properties', () => {
    it('should have expected properties from createApi', async () => {
      const { apiSlice } = await import('../api-slice')

      // The mock returns our mockApiSlice object
      expect(apiSlice.reducerPath).toBe('api')
      expect(apiSlice.reducer).toBeDefined()
      expect(apiSlice.middleware).toBeDefined()
      expect(apiSlice.endpoints).toBeDefined()
    })
  })

  describe('tag types for caching', () => {
    it('should include settings-related tag types', async () => {
      await import('../api-slice')

      expect(mockCreateApi).toHaveBeenCalled()
      const createApiCall = (mockCreateApi.mock.calls as any)[0]?.[0]
      const tagTypes = createApiCall?.tagTypes

      const settingsTagTypes = [
        'address_books_settings',
        'general_settings',
        'mail_filters_settings',
        'mail_general_settings',
        'mail_notifications_settings',
        'mail_vacation_settings',
        'mail_forward_settings',
      ]

      settingsTagTypes.forEach((tagType) => {
        expect(tagTypes).toContain(tagType)
      })
    })

    it('should include data-related tag types', async () => {
      await import('../api-slice')

      expect(mockCreateApi).toHaveBeenCalled()
      const createApiCall = (mockCreateApi.mock.calls as any)[0]?.[0]
      const tagTypes = createApiCall?.tagTypes

      const dataTagTypes = [
        'address_books',
        'vcard',
        'mail/folders',
        'folder/messages',
        'preferences',
        'preferences/folders',
        'mails/folders',
      ]

      dataTagTypes.forEach((tagType) => {
        expect(tagTypes).toContain(tagType)
      })
    })
  })

  describe('session expiry', () => {
    const mockWaitForLogoutWipe = jest.fn(() => Promise.resolve())

    beforeEach(() => {
      jest.doMock('@/features/offline/auth/logout-wipe', () => ({
        waitForLogoutWipe: mockWaitForLogoutWipe,
      }))
      jest.doMock('@/features/offline/auth/redirect-after-logout', () => ({
        redirectAfterLogout: jest.fn(),
        SESSION_EXPIRED_REASON: 'session',
      }))
    })

    async function setup() {
      const rawQuery = jest.fn(async () => ({ error: { status: 401 } }))
      mockFetchBaseQuery.mockReturnValue(rawQuery)
      await import('../api-slice')
      const baseQuery = (mockCreateApi.mock.calls as any)[0][0].baseQuery
      const state = { auth: { token: 'tok-1' as string | null } }
      const dispatch = jest.fn((action: { type: string }) => {
        if (action.type === 'auth/logout') state.auth.token = null
      })
      const api = { getState: () => state, dispatch, endpoint: 'getFolders' }
      return { baseQuery, state, dispatch, api }
    }

    const logoutCalls = (dispatch: jest.Mock) =>
      dispatch.mock.calls.filter(([a]) => a.type === 'auth/logout').length

    it('ends the session once, then again after a new login', async () => {
      const { baseQuery, state, dispatch, api } = await setup()

      await baseQuery({}, api, {})
      expect(logoutCalls(dispatch)).toBe(1)
      await baseQuery({}, api, {})
      expect(logoutCalls(dispatch)).toBe(1)

      state.auth.token = 'tok-2'
      await baseQuery({}, api, {})
      expect(logoutCalls(dispatch)).toBe(2)
    })

    it('ignores a late 401 sent with the previous session token', async () => {
      const { baseQuery, state, dispatch, api } = await setup()
      let release: () => void = () => undefined
      const rawQuery = jest.fn(
        () =>
          new Promise((resolve) => {
            release = () => resolve({ error: { status: 401 } })
          })
      )
      mockFetchBaseQuery.mockReturnValue(rawQuery)

      const pending = baseQuery({}, api, {})
      await new Promise((resolve) => setTimeout(resolve, 0))
      state.auth.token = 'tok-2'
      release()
      await pending
      expect(logoutCalls(dispatch)).toBe(0)
    })

    describe('during a password change', () => {
      const calls = (rawQuery: jest.Mock) =>
        rawQuery.mock.calls.map(([args]) => args)
      const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

      it('sends a 401 again once after the change', async () => {
        const { baseQuery, dispatch, api } = await setup()
        let refusals = 1
        const rawQuery = jest.fn(async (args: string) =>
          args === 'folders' && refusals-- > 0
            ? { error: { status: 401 } }
            : { data: 'ok' }
        )
        mockFetchBaseQuery.mockReturnValue(rawQuery)

        await baseQuery('password', { ...api, endpoint: 'changePassword' }, {})
        await expect(baseQuery('folders', api, {})).resolves.toEqual({
          data: 'ok',
        })
        expect(calls(rawQuery)).toEqual(['password', 'folders', 'folders'])
        expect(logoutCalls(dispatch)).toBe(0)
      })

      it('ends the session when the second answer is a 401 too', async () => {
        const { baseQuery, dispatch, api } = await setup()
        const rawQuery = jest.fn(async (args: string) =>
          args === 'folders' ? { error: { status: 401 } } : { data: 'ok' }
        )
        mockFetchBaseQuery.mockReturnValue(rawQuery)

        await baseQuery('password', { ...api, endpoint: 'changePassword' }, {})
        await baseQuery('folders', api, {})
        expect(calls(rawQuery)).toEqual(['password', 'folders', 'folders'])
        expect(logoutCalls(dispatch)).toBe(1)
      })

      it('holds the other requests until the change is answered', async () => {
        const { baseQuery, api } = await setup()
        let finish: () => void = () => undefined
        const rawQuery = jest.fn((args: string) =>
          args === 'password'
            ? new Promise((resolve) => {
                finish = () => resolve({ data: 'ok' })
              })
            : Promise.resolve({ data: 'ok' })
        )
        mockFetchBaseQuery.mockReturnValue(rawQuery)

        const change = baseQuery(
          'password',
          { ...api, endpoint: 'changePassword' },
          {}
        )
        await flush()
        const other = baseQuery('folders', api, {})
        await flush()
        expect(calls(rawQuery)).toEqual(['password'])

        finish()
        await Promise.all([change, other])
        expect(calls(rawQuery)).toEqual(['password', 'folders'])
      })
    })
  })
})
