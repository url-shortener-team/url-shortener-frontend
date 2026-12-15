import { ApiError, apiRequest } from './client'

export interface AnalyticsDay {
  count: number
  date: string
}

export type AnalyticsPeriod = '7d' | '30d' | 'all'

export interface CreateLinkPayload {
  expires_at?: string
  max_uses?: number
  original_url: string
  password?: string
  short_code?: string
  title?: string
  ttl_seconds?: number
}

export interface LinkAnalytics {
  days: AnalyticsDay[]
  period: AnalyticsPeriod
  total_visits: number
}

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

export interface UpdateLinkPayload {
  expires_at?: null | string
  max_uses?: null | number
  title?: null | string
  ttl_seconds?: number
}

export function createLink(payload: CreateLinkPayload): Promise<LinkItem> {
  return apiRequest<LinkItem>('/api/v1/links', {
    auth: true,
    json: payload,
    method: 'POST',
  })
}

export function deleteLink(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/links/${id}`, {
    auth: true,
    method: 'DELETE',
  })
}

export function getAnalyticsErrorMessage(error: unknown): string {
  if (error instanceof TypeError) {
    return 'Не удалось связаться с сервером. Проверьте подключение и попробуйте снова.'
  }

  if (!(error instanceof ApiError)) {
    return 'Не удалось загрузить аналитику. Попробуйте ещё раз.'
  }

  if (error.status === 400) {
    return 'Некорректный запрос. Проверьте параметры и попробуйте снова.'
  }

  if (error.status === 401) {
    return 'Сессия истекла. Войдите снова.'
  }

  if (error.status === 403) {
    return 'Недостаточно прав для просмотра аналитики этой ссылки.'
  }

  if (error.status === 404) {
    return 'Ссылка не найдена. Возможно, она удалена или принадлежит другому пользователю.'
  }

  if (error.status === 409) {
    return 'Запрос конфликтует с текущим состоянием. Обновите страницу и попробуйте снова.'
  }

  if (error.status === 410) {
    return 'Ссылка истекла, отозвана или лимит переходов исчерпан.'
  }

  if (error.status === 422) {
    return 'Проверьте параметры запроса и попробуйте снова.'
  }

  if (error.status === 429) {
    return 'Слишком много попыток. Попробуйте позже.'
  }

  if (error.status === 503) {
    return 'Сервис ссылок временно недоступен. Попробуйте позже.'
  }

  if (error.status >= 500) {
    return 'Сервис временно недоступен. Попробуйте позже.'
  }

  return 'Не удалось загрузить аналитику. Попробуйте ещё раз.'
}

export function getCreateLinkErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 400) {
    return 'Некорректный запрос. Проверьте параметры ссылки и попробуйте снова.'
  }

  if (error instanceof ApiError && error.status === 409) {
    return 'Этот короткий код уже занят. Выберите другой.'
  }

  if (error instanceof ApiError && error.status === 422) {
    return 'Проверьте параметры ссылки и попробуйте снова.'
  }

  return getLinkErrorMessage(error)
}

export function getLinkAnalytics(id: string, period: AnalyticsPeriod): Promise<LinkAnalytics> {
  return apiRequest<LinkAnalytics>(`/api/v1/links/${id}/analytics?period=${period}`, {
    auth: true,
  })
}

export function getLinkErrorMessage(error: unknown): string {
  if (error instanceof TypeError) {
    return 'Не удалось связаться с сервером. Проверьте подключение и попробуйте снова.'
  }

  if (!(error instanceof ApiError)) {
    return 'Не удалось выполнить запрос. Попробуйте ещё раз.'
  }

  if (error.status === 400) {
    return 'Некорректный запрос. Проверьте параметры и попробуйте снова.'
  }

  if (error.status === 401) {
    return 'Сессия истекла. Войдите снова.'
  }

  if (error.status === 403) {
    return 'Недостаточно прав для выполнения действия.'
  }

  if (error.status === 404) {
    return 'Ссылка не найдена. Обновите список.'
  }

  if (error.status === 409) {
    return 'Ссылка уже неактивна.'
  }

  if (error.status === 410) {
    return 'Ссылка истекла, отозвана или лимит переходов исчерпан.'
  }

  if (error.status === 422) {
    return 'Некорректный запрос. Обновите страницу и попробуйте снова.'
  }

  if (error.status === 429) {
    return 'Слишком много попыток. Попробуйте позже.'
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

export function getUpdateLinkErrorMessage(error: unknown): string {
  if (error instanceof TypeError) {
    return 'Не удалось связаться с сервером. Проверьте подключение и попробуйте снова.'
  }

  if (!(error instanceof ApiError)) {
    return 'Не удалось обновить ссылку. Попробуйте ещё раз.'
  }

  if (error.status === 400) {
    return 'Некорректный запрос. Проверьте параметры ссылки и попробуйте снова.'
  }

  if (error.status === 401) {
    return 'Сессия истекла. Войдите снова.'
  }

  if (error.status === 403) {
    return 'Недостаточно прав для редактирования этой ссылки.'
  }

  if (error.status === 404) {
    return 'Ссылка не найдена. Возможно, она удалена или принадлежит другому пользователю.'
  }

  if (error.status === 409) {
    return 'Ссылка неактивна — редактировать можно только активные ссылки. Обновите список.'
  }

  if (error.status === 410) {
    return 'Ссылка истекла, отозвана или лимит переходов исчерпан.'
  }

  if (error.status === 422) {
    return 'Некорректные параметры ссылки. Проверьте срок действия и лимит переходов.'
  }

  if (error.status === 429) {
    return 'Слишком много попыток. Попробуйте позже.'
  }

  if (error.status === 503) {
    return 'Сервис ссылок временно недоступен. Попробуйте позже.'
  }

  if (error.status >= 500) {
    return 'Сервис временно недоступен. Попробуйте позже.'
  }

  return 'Не удалось обновить ссылку. Попробуйте ещё раз.'
}

export function revokeLink(id: string): Promise<LinkItem> {
  return apiRequest<LinkItem>(`/api/v1/links/${id}/revoke`, {
    auth: true,
    method: 'POST',
  })
}

export function updateLink(id: string, payload: UpdateLinkPayload): Promise<LinkItem> {
  return apiRequest<LinkItem>(`/api/v1/links/${id}`, {
    auth: true,
    json: payload,
    method: 'PATCH',
  })
}
