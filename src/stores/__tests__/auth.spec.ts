import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AuthSession, AuthUser } from '@/api/auth'

import * as authApi from '@/api/auth'
import { setAccessToken } from '@/api/client'

import { useAuthStore } from '../auth'

vi.mock('@/api/auth', () => ({
  getMe: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  refresh: vi.fn(),
  register: vi.fn(),
}))

const session: AuthSession = {
  access_token: 'access-token',
  expires_in: 900,
  token_type: 'bearer',
}

const user: AuthUser = {
  created_at: '2026-12-15T10:00:00Z',
  id: 'user-1',
  username: 'team_user',
}

describe('auth store token refresh', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(authApi.getMe).mockReset()
    vi.mocked(authApi.login).mockReset()
    vi.mocked(authApi.logout).mockReset()
    vi.mocked(authApi.refresh).mockReset()
    vi.mocked(authApi.register).mockReset()
    setAccessToken()
  })

  afterEach(() => {
    setAccessToken()
  })

  it('refreshes the token and loads the user during initialize', async () => {
    vi.mocked(authApi.refresh).mockResolvedValue(session)
    vi.mocked(authApi.getMe).mockResolvedValue(user)

    const auth = useAuthStore()
    await auth.initialize()

    expect(authApi.refresh).toHaveBeenCalledTimes(1)
    expect(authApi.getMe).toHaveBeenCalledTimes(1)
    expect(auth.accessToken).toBe('access-token')
    expect(auth.user).toEqual(user)
    expect(auth.initialized).toBe(true)
    expect(auth.isAuthenticated).toBe(true)
  })

  it('coalesces concurrent refresh requests into one call', async () => {
    const { promise: pendingRefresh, resolve: resolveRefresh } =
      Promise.withResolvers<AuthSession>()

    vi.mocked(authApi.refresh).mockReturnValue(pendingRefresh)

    const auth = useAuthStore()
    const firstRefresh = auth.refreshSession()
    const secondRefresh = auth.refreshSession()

    expect(authApi.refresh).toHaveBeenCalledTimes(1)

    resolveRefresh(session)
    await Promise.all([firstRefresh, secondRefresh])

    expect(auth.accessToken).toBe('access-token')

    vi.mocked(authApi.refresh).mockResolvedValue({
      ...session,
      access_token: 'second-access-token',
    })

    await auth.refreshSession()

    expect(authApi.refresh).toHaveBeenCalledTimes(2)
    expect(auth.accessToken).toBe('second-access-token')
  })

  it('refreshes the token and loads the user during OAuth completion', async () => {
    vi.mocked(authApi.refresh).mockResolvedValue(session)
    vi.mocked(authApi.getMe).mockResolvedValue(user)

    const auth = useAuthStore()
    await auth.completeOAuth()

    expect(authApi.refresh).toHaveBeenCalledTimes(1)
    expect(authApi.getMe).toHaveBeenCalledTimes(1)
    expect(auth.isAuthenticated).toBe(true)
    expect(auth.initialized).toBe(true)
  })

  it('clears the session and marks auth as initialized on expiry', async () => {
    vi.mocked(authApi.refresh).mockResolvedValue(session)
    vi.mocked(authApi.getMe).mockResolvedValue(user)

    const auth = useAuthStore()
    await auth.initialize()
    auth.expireSession()

    expect(auth.accessToken).toBeUndefined()
    expect(auth.user).toBeUndefined()
    expect(auth.isAuthenticated).toBe(false)
    expect(auth.initialized).toBe(true)
  })

  it('logs in, applies the session and loads the user', async () => {
    const credentials = { password: 'secret-password', username: 'team_user' }

    vi.mocked(authApi.login).mockResolvedValue(session)
    vi.mocked(authApi.getMe).mockResolvedValue(user)

    const auth = useAuthStore()
    await auth.login(credentials)

    expect(authApi.login).toHaveBeenCalledWith(credentials)
    expect(authApi.getMe).toHaveBeenCalledTimes(1)
    expect(auth.accessToken).toBe('access-token')
    expect(auth.user).toEqual(user)
    expect(auth.isAuthenticated).toBe(true)
    expect(auth.initialized).toBe(true)
  })

  it('clears the session when loading the user fails after login', async () => {
    vi.mocked(authApi.login).mockResolvedValue(session)
    vi.mocked(authApi.getMe).mockRejectedValue(new Error('profile failed'))

    const auth = useAuthStore()

    await expect(
      auth.login({ password: 'secret-password', username: 'team_user' }),
    ).rejects.toThrow('profile failed')
    expect(auth.accessToken).toBeUndefined()
    expect(auth.user).toBeUndefined()
    expect(auth.isAuthenticated).toBe(false)
  })

  it('registers, applies the session and loads the user', async () => {
    const credentials = { password: 'secret-password', username: 'new_user' }

    vi.mocked(authApi.register).mockResolvedValue(session)
    vi.mocked(authApi.getMe).mockResolvedValue({ ...user, username: 'new_user' })

    const auth = useAuthStore()
    await auth.register(credentials)

    expect(authApi.register).toHaveBeenCalledWith(credentials)
    expect(authApi.getMe).toHaveBeenCalledTimes(1)
    expect(auth.user?.username).toBe('new_user')
    expect(auth.isAuthenticated).toBe(true)
    expect(auth.initialized).toBe(true)
  })

  it('clears the session when loading the user fails after registration', async () => {
    vi.mocked(authApi.register).mockResolvedValue(session)
    vi.mocked(authApi.getMe).mockRejectedValue(new Error('profile failed'))

    const auth = useAuthStore()

    await expect(
      auth.register({ password: 'secret-password', username: 'new_user' }),
    ).rejects.toThrow('profile failed')
    expect(auth.accessToken).toBeUndefined()
    expect(auth.isAuthenticated).toBe(false)
  })

  it('logs out and clears the session', async () => {
    vi.mocked(authApi.refresh).mockResolvedValue(session)
    vi.mocked(authApi.getMe).mockResolvedValue(user)
    vi.mocked(authApi.logout).mockResolvedValue(undefined)

    const auth = useAuthStore()
    await auth.initialize()
    await auth.logout()

    expect(authApi.logout).toHaveBeenCalledTimes(1)
    expect(auth.accessToken).toBeUndefined()
    expect(auth.user).toBeUndefined()
    expect(auth.isAuthenticated).toBe(false)
    expect(auth.initialized).toBe(true)
  })

  it('clears the session even when logout request fails', async () => {
    vi.mocked(authApi.refresh).mockResolvedValue(session)
    vi.mocked(authApi.getMe).mockResolvedValue(user)
    vi.mocked(authApi.logout).mockRejectedValue(new Error('network failed'))

    const auth = useAuthStore()
    await auth.initialize()

    await expect(auth.logout()).rejects.toThrow('network failed')
    expect(auth.accessToken).toBeUndefined()
    expect(auth.user).toBeUndefined()
    expect(auth.isAuthenticated).toBe(false)
    expect(auth.initialized).toBe(true)
  })
})
