import { ApiError, apiRequest } from './client'

export interface LinkItem {
  created_at: string
  expires_at?: string
  has_password: boolean
  id: string
  max_uses?: number
  original_url: string
  revoked_at?: string
  short_code: string
  short_url: string
  status: LinkStatus
  title?: string
  use_count: number
}

export type LinkStatus = 'active' | 'expired' | 'limit_reached' | 'revoked'

export function deleteLink(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/links/${id}`, {
    auth: true,
    method: 'DELETE',
  })
}

export function getLinkErrorMessage(error: unknown): string {
  if (error instanceof TypeError) {
    return 'Не удалось связаться с сервером. Проверьте подключение и попробуйте снова.'
  }

  if (!(error instanceof ApiError)) {
    return 'Не удалось выполнить запрос. Попробуйте ещё раз.'
  }

  if (error.status === 401) {
    return 'Сессия истекла. Войдите снова.'
  }

  if (error.status === 404) {
    return 'Ссылка не найдена. Обновите список.'
  }

  if (error.status === 409) {
    return 'Ссылка уже неактивна.'
  }

  if (error.status === 422) {
    return 'Некорректный запрос. Обновите страницу и попробуйте снова.'
  }

  if (error.status === 503) {
    return 'Сервис ссылок временно недоступен. Попробуйте позже.'
  }

  if (error.status >= 500) {
    return 'Сервис временно недоступен. Попробуйте позже.'
  }

  return 'Не удалось выполнить запрос. Попробуйте ещё раз.'
}

export function getLinks(): Promise<LinkItem[]> {
  return apiRequest<LinkItem[]>('/api/v1/links', { auth: true })
}

export function revokeLink(id: string): Promise<LinkItem> {
  return apiRequest<LinkItem>(`/api/v1/links/${id}/revoke`, {
    auth: true,
    method: 'POST',
  })
}
