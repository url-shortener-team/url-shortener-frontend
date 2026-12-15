import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { apiRequest, setAccessToken, setAuthRefreshHandler } from '../client'

function getAuthorizationHeader(init: RequestInit | undefined): string | undefined {
  return new Headers(init?.headers).get('Authorization') ?? undefined
}

function response(status: number, body?: unknown): Response {
  return new Response(body === undefined ? undefined : JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json' },
    status,
  })
}

describe('apiRequest access token refresh', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    setAccessToken('old-token')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    setAccessToken()
    setAuthRefreshHandler()
  })

  it('refreshes the token on 401 and retries the protected request once', async () => {
    const refresh = vi.fn(async () => {
      setAccessToken('new-token')
    })
    const onRefreshFailed = vi.fn()

    setAuthRefreshHandler({ onRefreshFailed, refresh })
    fetchMock
      .mockResolvedValueOnce(response(401, { message: 'expired' }))
      .mockResolvedValueOnce(response(200, [{ id: 'link-1' }]))

    const result = await apiRequest<{ id: string }[]>('/api/v1/links', { auth: true })

    expect(result).toEqual([{ id: 'link-1' }])
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(onRefreshFailed).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledTimes(2)

    const firstRequest = fetchMock.mock.calls[0] as [string, RequestInit]
    const secondRequest = fetchMock.mock.calls[1] as [string, RequestInit]

    expect(getAuthorizationHeader(firstRequest[1])).toBe('Bearer old-token')
    expect(getAuthorizationHeader(secondRequest[1])).toBe('Bearer new-token')
  })

  it('preserves method and JSON body when retrying a request', async () => {
    const refresh = vi.fn(async () => {
      setAccessToken('new-token')
    })

    setAuthRefreshHandler({ onRefreshFailed: vi.fn(), refresh })
    fetchMock
      .mockResolvedValueOnce(response(401, { message: 'expired' }))
      .mockResolvedValueOnce(response(201, { id: 'link-1' }))

    const payload = { original_url: 'https://example.com/page' }
    const result = await apiRequest<{ id: string }>('/api/v1/links', {
      auth: true,
      json: payload,
      method: 'POST',
    })

    expect(result).toEqual({ id: 'link-1' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      body: JSON.stringify(payload),
      method: 'POST',
    })
    expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({
      body: JSON.stringify(payload),
      method: 'POST',
    })
  })

  it.each([
    '/api/v1/auth/login',
    '/api/v1/auth/register',
    '/api/v1/auth/refresh',
    '/api/v1/auth/refresh?retry=1',
  ])('does not refresh excluded endpoint %s', async (path) => {
    const refresh = vi.fn(async () => {})
    const onRefreshFailed = vi.fn()

    setAuthRefreshHandler({ onRefreshFailed, refresh })
    fetchMock.mockResolvedValueOnce(response(401, { message: 'unauthorized' }))

    await expect(apiRequest(path, { auth: true, method: 'POST' })).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
    })

    expect(refresh).not.toHaveBeenCalled()
    expect(onRefreshFailed).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('does not refresh non-protected requests', async () => {
    const refresh = vi.fn(async () => {})

    setAuthRefreshHandler({ onRefreshFailed: vi.fn(), refresh })
    fetchMock.mockResolvedValueOnce(response(401, { message: 'unauthorized' }))

    await expect(apiRequest('/api/v1/auth/login', { method: 'POST' })).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
    })

    expect(refresh).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('reports failed refresh and returns the original 401 response', async () => {
    const refresh = vi.fn(async () => {
      throw new Error('refresh failed')
    })
    const onRefreshFailed = vi.fn()

    setAuthRefreshHandler({ onRefreshFailed, refresh })
    fetchMock.mockResolvedValueOnce(response(401, { message: 'expired' }))

    await expect(apiRequest('/api/v1/links', { auth: true })).rejects.toMatchObject({
      message: 'expired',
      name: 'ApiError',
      status: 401,
    })

    expect(refresh).toHaveBeenCalledTimes(1)
    expect(onRefreshFailed).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('does not loop when the retried request returns 401 again', async () => {
    const refresh = vi.fn(async () => {
      setAccessToken('new-token')
    })
    const onRefreshFailed = vi.fn()

    setAuthRefreshHandler({ onRefreshFailed, refresh })
    fetchMock
      .mockResolvedValueOnce(response(401, { message: 'expired' }))
      .mockResolvedValueOnce(response(401, { message: 'still unauthorized' }))

    await expect(apiRequest('/api/v1/links', { auth: true })).rejects.toMatchObject({
      message: 'still unauthorized',
      name: 'ApiError',
      status: 401,
    })

    expect(refresh).toHaveBeenCalledTimes(1)
    expect(onRefreshFailed).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('retries with a token refreshed by a concurrent request without a second refresh', async () => {
    const refresh = vi.fn(async () => {})

    setAuthRefreshHandler({ onRefreshFailed: vi.fn(), refresh })
    fetchMock
      .mockImplementationOnce(async () => {
        setAccessToken('new-token')
        return response(401, { message: 'expired' })
      })
      .mockResolvedValueOnce(response(200, { id: 'link-1' }))

    const result = await apiRequest<{ id: string }>('/api/v1/links', { auth: true })

    expect(result).toEqual({ id: 'link-1' })
    expect(refresh).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledTimes(2)

    const secondRequest = fetchMock.mock.calls[1] as [string, RequestInit]

    expect(getAuthorizationHeader(secondRequest[1])).toBe('Bearer new-token')
  })
})
