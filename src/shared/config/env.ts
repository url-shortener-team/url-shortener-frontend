function parseBoolean(value: string | undefined): boolean {
  return value === 'true' || value === '1'
}

export const env = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, ''),
  redirectBaseUrl: (import.meta.env.VITE_REDIRECT_BASE_URL ?? '').replace(/\/+$/, ''),
  useMocks: import.meta.env.DEV && parseBoolean(import.meta.env.VITE_USE_MOCKS),
} as const
