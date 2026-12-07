import { getAccessToken, setAccessToken } from '@/shared/auth/session'
import { env } from '@/shared/config/env'

import { ApiError } from './errors'

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
  skipAuthRefresh?: boolean
}

const AUTH_PATH_PREFIX = '/api/v1/auth/'
const REFRESH_PATH = '/api/v1/auth/refresh'

if (env.apiBaseUrl && !env.apiBaseUrl.startsWith('/')) {
  throw new Error('VITE_API_BASE_URL должен быть относительным путём или пустым')
}

function resolveUrl(path: string): string {
  if (!path.startsWith('/')) {
    throw new Error(`Путь API должен начинаться с "/": ${path}`)
  }

  return `${env.apiBaseUrl}${path}`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

function extractAccessToken(payload: unknown): string | null {
  if (!isRecord(payload)) {
    return null
  }

  const data = isRecord(payload.data) ? payload.data : payload
  const token = data.access_token ?? data.accessToken

  return typeof token === 'string' ? token : null
}

function prepareBody(body: unknown, headers: Headers): BodyInit | undefined {
  if (body === undefined) {
    return undefined
  }

  if (
    typeof body === 'string' ||
    body instanceof FormData ||
    body instanceof URLSearchParams ||
    body instanceof Blob ||
    body instanceof ArrayBuffer
  ) {
    return body
  }

  headers.set('Content-Type', 'application/json')

  return JSON.stringify(body)
}

function createApiError(response: Response, payload: unknown): ApiError {
  if (!isRecord(payload)) {
    return new ApiError(response.status, response.statusText || 'Ошибка запроса')
  }

  const nestedError = isRecord(payload.error) ? payload.error : undefined
  const code = asString(nestedError?.code) ?? asString(payload.code)
  const message =
    asString(nestedError?.message) ??
    asString(payload.message) ??
    asString(payload.detail) ??
    response.statusText ??
    'Ошибка запроса'

  return new ApiError(response.status, message, {
    code,
    details: nestedError?.details ?? payload.details,
  })
}

let refreshPromise: Promise<boolean> | null = null

async function refreshAccessToken(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(resolveUrl(REFRESH_PATH), {
          method: 'POST',
          credentials: 'include',
          headers: {
            Accept: 'application/json',
          },
        })

        if (!response.ok) {
          return false
        }

        const payload: unknown = await response.json().catch(() => null)
        const token = extractAccessToken(payload)

        if (token) {
          setAccessToken(token)
        }

        return true
      } catch {
        return false
      } finally {
        refreshPromise = null
      }
    })()
  }

  return refreshPromise
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { body, skipAuthRefresh = false, headers: customHeaders, ...init } = options
  const headers = new Headers(customHeaders)
  const token = getAccessToken()

  headers.set('Accept', 'application/json')

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(resolveUrl(path), {
    ...init,
    body: prepareBody(body, headers),
    credentials: init.credentials ?? 'include',
    headers,
  })

  const text = await response.text()
  let payload: unknown = undefined

  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = text
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuthRefresh && !path.startsWith(AUTH_PATH_PREFIX)) {
      const refreshed = await refreshAccessToken()

      if (refreshed) {
        return apiRequest<T>(path, { ...options, skipAuthRefresh: true })
      }
    }

    throw createApiError(response, payload)
  }

  return payload as T
}

export const api = {
  get<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
    return apiRequest<T>(path, { ...options, method: 'GET' })
  },
  post<T>(path: string, body?: unknown, options: ApiRequestOptions = {}): Promise<T> {
    return apiRequest<T>(path, { ...options, method: 'POST', body })
  },
  put<T>(path: string, body?: unknown, options: ApiRequestOptions = {}): Promise<T> {
    return apiRequest<T>(path, { ...options, method: 'PUT', body })
  },
  patch<T>(path: string, body?: unknown, options: ApiRequestOptions = {}): Promise<T> {
    return apiRequest<T>(path, { ...options, method: 'PATCH', body })
  },
  delete<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
    return apiRequest<T>(path, { ...options, method: 'DELETE' })
  },
}
