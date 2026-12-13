import { ApiError, apiRequest } from './client'

export interface ApiKeyItem {
  created_at: string
  id: string
  name: string
}

export interface CreateApiKeyPayload {
  name: string
}

export interface CreatedApiKey extends ApiKeyItem {
  key: string
}

export function createApiKey(payload: CreateApiKeyPayload): Promise<CreatedApiKey> {
  return apiRequest<CreatedApiKey>('/api/v1/api-keys', {
    auth: true,
    json: payload,
    method: 'POST',
  })
}

export function deleteApiKey(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/api-keys/${id}`, {
    auth: true,
    method: 'DELETE',
  })
}

export function getApiKeyErrorMessage(error: unknown): string {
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
    return 'Ключ не найден. Возможно, он уже удалён.'
  }

  if (error.status === 422) {
    return 'Проверьте название ключа и попробуйте снова.'
  }

  if (error.status >= 500) {
    return 'Сервис временно недоступен. Попробуйте позже.'
  }

  return 'Не удалось выполнить запрос. Попробуйте ещё раз.'
}

export function getApiKeys(): Promise<ApiKeyItem[]> {
  return apiRequest<ApiKeyItem[]>('/api/v1/api-keys', { auth: true })
}
