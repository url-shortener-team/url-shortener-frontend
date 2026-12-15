import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createApiKey, deleteApiKey, getApiKeys } from '../apiKeys'
import * as authApi from '../auth'
import { setAccessToken } from '../client'
import {
  createLink,
  deleteLink,
  getLinkAnalytics,
  getLinks,
  revokeLink,
  updateLink,
} from '../links'

interface ApiCase {
  auth?: boolean
  body?: unknown
  csrf?: boolean
  method: string
  name: string
  path: string
  run: () => Promise<unknown>
}

function getHeader(init: RequestInit | undefined, name: string): string | undefined {
  return new Headers(init?.headers).get(name) ?? undefined
}

function okResponse(): Response {
  return Response.json(
    {},
    {
      headers: { 'Content-Type': 'application/json' },
      status: 200,
    },
  )
}

const credentials = { password: 'secret-password', username: 'team_user' }
const linkPayload = { original_url: 'https://example.com/page' }
const updatePayload = { max_uses: 20, title: 'Updated title' }
const keyPayload = { name: 'CI key' }

const cases: ApiCase[] = [
  {
    body: credentials,
    csrf: true,
    method: 'POST',
    name: 'login',
    path: '/api/v1/auth/login',
    run: () => authApi.login(credentials),
  },
  {
    body: credentials,
    csrf: true,
    method: 'POST',
    name: 'register',
    path: '/api/v1/auth/register',
    run: () => authApi.register(credentials),
  },
  {
    csrf: true,
    method: 'POST',
    name: 'refresh',
    path: '/api/v1/auth/refresh',
    run: () => authApi.refresh(),
  },
  {
    csrf: true,
    method: 'POST',
    name: 'logout',
    path: '/api/v1/auth/logout',
    run: () => authApi.logout(),
  },
  {
    auth: true,
    method: 'GET',
    name: 'getMe',
    path: '/api/v1/auth/me',
    run: () => authApi.getMe(),
  },
  {
    auth: true,
    method: 'GET',
    name: 'getLinks',
    path: '/api/v1/links',
    run: () => getLinks(),
  },
  {
    auth: true,
    body: linkPayload,
    method: 'POST',
    name: 'createLink',
    path: '/api/v1/links',
    run: () => createLink(linkPayload),
  },
  {
    auth: true,
    method: 'DELETE',
    name: 'deleteLink',
    path: '/api/v1/links/link-1',
    run: () => deleteLink('link-1'),
  },
  {
    auth: true,
    method: 'POST',
    name: 'revokeLink',
    path: '/api/v1/links/link-1/revoke',
    run: () => revokeLink('link-1'),
  },
  {
    auth: true,
    method: 'GET',
    name: 'getLinkAnalytics',
    path: '/api/v1/links/link-1/analytics?period=30d',
    run: () => getLinkAnalytics('link-1', '30d'),
  },
  {
    auth: true,
    body: updatePayload,
    method: 'PATCH',
    name: 'updateLink',
    path: '/api/v1/links/link-1',
    run: () => updateLink('link-1', updatePayload),
  },
  {
    auth: true,
    method: 'GET',
    name: 'getApiKeys',
    path: '/api/v1/api-keys',
    run: () => getApiKeys(),
  },
  {
    auth: true,
    body: keyPayload,
    method: 'POST',
    name: 'createApiKey',
    path: '/api/v1/api-keys',
    run: () => createApiKey(keyPayload),
  },
  {
    auth: true,
    method: 'DELETE',
    name: 'deleteApiKey',
    path: '/api/v1/api-keys/key-1',
    run: () => deleteApiKey('key-1'),
  },
]

describe('API endpoint wrappers', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    setAccessToken('access-token')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    setAccessToken()
  })

  it.each(cases)('$name sends $method $path', async (testCase) => {
    fetchMock.mockResolvedValueOnce(okResponse())

    await testCase.run()

    expect(fetchMock).toHaveBeenCalledTimes(1)

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]

    expect(url).toBe(testCase.path)
    expect(init.method ?? 'GET').toBe(testCase.method)
    expect(init.credentials).toBe('include')
    expect(getHeader(init, 'Authorization')).toBe(testCase.auth ? 'Bearer access-token' : undefined)
    expect(getHeader(init, 'X-CSRF-Protection')).toBe(testCase.csrf ? '1' : undefined)

    if (testCase.body === undefined) {
      expect(init.body).toBeUndefined()
    } else {
      expect(JSON.parse(String(init.body))).toEqual(testCase.body)
      expect(getHeader(init, 'Content-Type')).toBe('application/json')
    }
  })
})
