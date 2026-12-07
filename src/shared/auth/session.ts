const ACCESS_TOKEN_KEY = 'url-shortener.access-token'

function getStorage(): Storage | null {
  return typeof window === 'undefined' ? null : window.localStorage
}

export function getAccessToken(): string | null {
  return getStorage()?.getItem(ACCESS_TOKEN_KEY) ?? null
}

export function setAccessToken(token: string | null): void {
  const storage = getStorage()

  if (!storage) {
    return
  }

  if (token) {
    storage.setItem(ACCESS_TOKEN_KEY, token)
    return
  }

  storage.removeItem(ACCESS_TOKEN_KEY)
}

export function clearAccessToken(): void {
  setAccessToken(null)
}
