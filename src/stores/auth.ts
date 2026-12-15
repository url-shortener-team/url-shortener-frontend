import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import type { AuthUser, Credentials } from '@/api/auth'

import * as authApi from '@/api/auth'
import { setAccessToken } from '@/api/client'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser>()
  const accessToken = ref<string>()
  const initialized = ref(false)

  let initializePromise: Promise<void> | undefined
  let refreshPromise: Promise<void> | undefined

  const isAuthenticated = computed(() => Boolean(user.value && accessToken.value))

  function applySession(session: authApi.AuthSession): void {
    accessToken.value = session.access_token
    setAccessToken(session.access_token)
  }

  function clearSession(): void {
    accessToken.value = undefined
    user.value = undefined
    setAccessToken()
  }

  function expireSession(): void {
    clearSession()
    initialized.value = true
  }

  async function loadUser(): Promise<void> {
    user.value = await authApi.getMe()
  }

  async function performRefresh(): Promise<void> {
    const session = await authApi.refresh()
    applySession(session)
  }

  async function refreshSession(): Promise<void> {
    if (refreshPromise) {
      return refreshPromise
    }

    const currentRefresh = performRefresh()
    refreshPromise = currentRefresh

    try {
      await currentRefresh
    } finally {
      if (refreshPromise === currentRefresh) {
        refreshPromise = undefined
      }
    }
  }

  async function runInitialize(): Promise<void> {
    try {
      await refreshSession()
      await loadUser()
    } catch {
      clearSession()
    } finally {
      initialized.value = true
      initializePromise = undefined
    }
  }

  function initialize(): Promise<void> {
    if (initialized.value) {
      return Promise.resolve()
    }

    if (!initializePromise) {
      initializePromise = runInitialize()
    }

    return initializePromise
  }

  async function login(credentials: Credentials): Promise<void> {
    const session = await authApi.login(credentials)
    applySession(session)

    try {
      await loadUser()
      initialized.value = true
    } catch (error) {
      clearSession()
      throw error
    }
  }

  async function register(credentials: Credentials): Promise<void> {
    const session = await authApi.register(credentials)
    applySession(session)

    try {
      await loadUser()
      initialized.value = true
    } catch (error) {
      clearSession()
      throw error
    }
  }

  async function completeOAuth(): Promise<void> {
    if (!isAuthenticated.value) {
      await refreshSession()
      await loadUser()
    }

    initialized.value = true
  }

  async function logout(): Promise<void> {
    try {
      await authApi.logout()
    } finally {
      clearSession()
      initialized.value = true
    }
  }

  return {
    accessToken,
    completeOAuth,
    expireSession,
    initialize,
    initialized,
    isAuthenticated,
    login,
    logout,
    refreshSession,
    register,
    user,
  }
})
