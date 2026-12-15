const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')
const authState: { accessToken?: string } = {}
const authRefreshExcludedPaths = new Set([
  '/api/v1/auth/login',
  '/api/v1/auth/refresh',
  '/api/v1/auth/register',
])

if (apiBaseUrl && !apiBaseUrl.startsWith('/')) {
  throw new Error('VITE_API_BASE_URL must be a relative path starting with "/"')
}

interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  auth?: boolean
  csrf?: boolean
  json?: unknown
}

interface AuthRefreshHandler {
  onRefreshFailed: () => void
  refresh: () => Promise<void>
}

const authRefreshState: { handler?: AuthRefreshHandler } = {}

export class ApiError extends Error {
  readonly data: unknown
  readonly status: number

  constructor(status: number, message: string, data: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const accessTokenAtStart = authState.accessToken
  const response = await sendRequest(path, options)
  const handler = authRefreshState.handler

  if (handler && response.status === 401 && shouldAttemptRefresh(path, options)) {
    if (authState.accessToken === accessTokenAtStart) {
      try {
        await handler.refresh()
      } catch {
        handler.onRefreshFailed()
        return parseResponse<T>(response)
      }
    }

    const retryResponse = await sendRequest(path, options)
    return parseResponse<T>(retryResponse)
  }

  return parseResponse<T>(response)
}

export function setAccessToken(token?: string): void {
  authState.accessToken = token
}

export function setAuthRefreshHandler(handler?: AuthRefreshHandler): void {
  authRefreshState.handler = handler
}

function getErrorMessage(data: unknown, status: number): string {
  if (typeof data === 'object' && data !== null && 'message' in data) {
    const message = (data as { message?: unknown }).message

    if (typeof message === 'string' && message.length > 0) {
      return message
    }
  }

  return `Request failed with status ${status}`
}

function isRefreshExcludedPath(path: string): boolean {
  const [pathname = ''] = path.split(/[?#]/, 1)
  const normalizedPathname = `/${pathname.replaceAll(/^\/+|\/+$/g, '')}`

  return authRefreshExcludedPaths.has(normalizedPathname)
}

async function parseResponse<T>(response: Response): Promise<T> {
  const data = await readBody(response)

  if (!response.ok) {
    throw new ApiError(response.status, getErrorMessage(data, response.status), data)
  }

  return data as T
}

async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined
  }

  const text = await response.text()

  if (!text) {
    return undefined
  }

  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

function sendRequest(path: string, options: ApiRequestOptions): Promise<Response> {
  const { auth, csrf, headers, json, ...init } = options
  const requestHeaders = new Headers(headers)
  const url = `${apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`

  requestHeaders.set('Accept', 'application/json')

  if (auth && authState.accessToken) {
    requestHeaders.set('Authorization', `Bearer ${authState.accessToken}`)
  }

  if (csrf) {
    requestHeaders.set('X-CSRF-Protection', '1')
  }

  if (json !== undefined) {
    requestHeaders.set('Content-Type', 'application/json')
  }

  return fetch(url, {
    ...init,
    body: json === undefined ? undefined : JSON.stringify(json),
    credentials: init.credentials ?? 'include',
    headers: requestHeaders,
  })
}

function shouldAttemptRefresh(path: string, options: ApiRequestOptions): boolean {
  return options.auth === true && !isRefreshExcludedPath(path)
}
