const apiBaseUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '')

interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  json?: unknown
}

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
  if (!apiBaseUrl) {
    throw new Error('VITE_API_URL is not configured')
  }

  const { headers, json, ...init } = options
  const requestHeaders = new Headers(headers)
  const url = `${apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`

  requestHeaders.set('Accept', 'application/json')

  if (json !== undefined) {
    requestHeaders.set('Content-Type', 'application/json')
  }

  const response = await fetch(url, {
    ...init,
    body: json === undefined ? undefined : JSON.stringify(json),
    headers: requestHeaders,
  })
  const data = await readBody(response)

  if (!response.ok) {
    throw new ApiError(response.status, getErrorMessage(data, response.status), data)
  }

  return data as T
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
