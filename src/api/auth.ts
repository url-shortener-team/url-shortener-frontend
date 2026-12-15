import { ApiError, apiRequest } from './client'

export interface AuthSession {
  access_token: string
  expires_in: number
  token_type: 'bearer'
}

export interface AuthUser {
  created_at: string
  id: string
  username: string
}

export interface Credentials {
  password: string
  username: string
}

export const githubLoginPath = '/api/v1/auth/github/login'

export function getAuthErrorMessage(
  error: unknown,
  action: 'login' | 'oauth' | 'register',
): string {
  if (error instanceof TypeError) {
    return 'Не удалось связаться с сервером. Проверьте подключение и попробуйте снова.'
  }

  if (!(error instanceof ApiError)) {
    return 'Не удалось выполнить запрос. Попробуйте ещё раз.'
  }

  if (error.status === 400) {
    return 'Некорректный запрос. Проверьте введённые данные и попробуйте снова.'
  }

  if (error.status === 401) {
    return action === 'login'
      ? 'Неверное имя пользователя или пароль.'
      : 'Сессия истекла. Войдите снова.'
  }

  if (error.status === 403) {
    return 'Недостаточно прав для выполнения действия.'
  }

  if (error.status === 404) {
    return 'Запрашиваемый ресурс не найден. Обновите страницу и попробуйте снова.'
  }

  if (error.status === 409) {
    return action === 'register'
      ? 'Это имя пользователя уже занято.'
      : 'Запрос конфликтует с текущим состоянием. Обновите страницу и попробуйте снова.'
  }

  if (error.status === 410) {
    return 'Сессия больше недействительна. Войдите снова.'
  }

  if (error.status === 422) {
    return action === 'register'
      ? 'Проверьте имя пользователя и пароль: имя — 3–64 символа, пароль — от 15 до 128.'
      : 'Проверьте введённые данные и попробуйте снова.'
  }

  if (error.status === 429) {
    return 'Слишком много попыток. Попробуйте позже.'
  }

  if (error.status >= 500) {
    return 'Сервис временно недоступен. Попробуйте позже.'
  }

  return 'Не удалось выполнить запрос. Попробуйте ещё раз.'
}

export function getMe(): Promise<AuthUser> {
  return apiRequest<AuthUser>('/api/v1/auth/me', { auth: true })
}

export function getOAuthErrorMessage(code: string): string {
  const messages: Record<string, string> = {
    access_denied: 'Вход через GitHub отменён.',
    authentication_failed: 'Не удалось войти через GitHub. Попробуйте снова.',
    invalid_state: 'Сессия входа через GitHub истекла. Попробуйте снова.',
    provider_unavailable: 'GitHub временно недоступен. Попробуйте позже.',
  }

  return messages[code] ?? 'Не удалось войти через GitHub. Попробуйте снова.'
}

export function login(credentials: Credentials): Promise<AuthSession> {
  return apiRequest<AuthSession>('/api/v1/auth/login', {
    csrf: true,
    json: credentials,
    method: 'POST',
  })
}

export function logout(): Promise<void> {
  return apiRequest<void>('/api/v1/auth/logout', {
    csrf: true,
    method: 'POST',
  })
}

export function refresh(): Promise<AuthSession> {
  return apiRequest<AuthSession>('/api/v1/auth/refresh', {
    csrf: true,
    method: 'POST',
  })
}

export function register(credentials: Credentials): Promise<AuthSession> {
  return apiRequest<AuthSession>('/api/v1/auth/register', {
    csrf: true,
    json: credentials,
    method: 'POST',
  })
}
