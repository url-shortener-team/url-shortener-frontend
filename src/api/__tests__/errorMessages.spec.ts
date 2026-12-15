import { describe, expect, it } from 'vitest'

import { getApiKeyErrorMessage } from '../apiKeys'
import { getAuthErrorMessage, getOAuthErrorMessage } from '../auth'
import { ApiError } from '../client'
import {
  getAnalyticsErrorMessage,
  getCreateLinkErrorMessage,
  getLinkErrorMessage,
  getUpdateLinkErrorMessage,
} from '../links'

function apiError(status: number): ApiError {
  return new ApiError(status, 'error', {})
}

describe('getAuthErrorMessage', () => {
  it.each([
    [400, 'Некорректный запрос. Проверьте введённые данные и попробуйте снова.'],
    [401, 'Неверное имя пользователя или пароль.'],
    [403, 'Недостаточно прав для выполнения действия.'],
    [404, 'Запрашиваемый ресурс не найден. Обновите страницу и попробуйте снова.'],
    [409, 'Запрос конфликтует с текущим состоянием. Обновите страницу и попробуйте снова.'],
    [410, 'Сессия больше недействительна. Войдите снова.'],
    [422, 'Проверьте введённые данные и попробуйте снова.'],
    [429, 'Слишком много попыток. Попробуйте позже.'],
    [500, 'Сервис временно недоступен. Попробуйте позже.'],
    [503, 'Сервис временно недоступен. Попробуйте позже.'],
  ])('maps login HTTP %i', (status, message) => {
    expect(getAuthErrorMessage(apiError(status), 'login')).toBe(message)
  })

  it('keeps register-specific messages and session errors', () => {
    expect(getAuthErrorMessage(apiError(409), 'register')).toBe('Это имя пользователя уже занято.')
    expect(getAuthErrorMessage(apiError(422), 'register')).toBe(
      'Проверьте имя пользователя и пароль: имя — 3–64 символа, пароль — от 15 до 128.',
    )
    expect(getAuthErrorMessage(apiError(401), 'oauth')).toBe('Сессия истекла. Войдите снова.')
  })

  it('handles network and unknown errors', () => {
    expect(getAuthErrorMessage(new TypeError('network'), 'login')).toBe(
      'Не удалось связаться с сервером. Проверьте подключение и попробуйте снова.',
    )
    expect(getAuthErrorMessage(new Error('unknown'), 'oauth')).toBe(
      'Не удалось выполнить запрос. Попробуйте ещё раз.',
    )
    expect(getAuthErrorMessage(apiError(418), 'login')).toBe(
      'Не удалось выполнить запрос. Попробуйте ещё раз.',
    )
  })
})

describe('getOAuthErrorMessage', () => {
  it.each([
    ['access_denied', 'Вход через GitHub отменён.'],
    ['authentication_failed', 'Не удалось войти через GitHub. Попробуйте снова.'],
    ['invalid_state', 'Сессия входа через GitHub истекла. Попробуйте снова.'],
    ['provider_unavailable', 'GitHub временно недоступен. Попробуйте позже.'],
    ['unknown_code', 'Не удалось войти через GitHub. Попробуйте снова.'],
    ['', 'Не удалось войти через GitHub. Попробуйте снова.'],
  ])('maps OAuth error code %j', (code, message) => {
    expect(getOAuthErrorMessage(code)).toBe(message)
  })
})

describe('link error messages', () => {
  it.each([
    [400, 'Некорректный запрос. Проверьте параметры и попробуйте снова.'],
    [401, 'Сессия истекла. Войдите снова.'],
    [403, 'Недостаточно прав для выполнения действия.'],
    [404, 'Ссылка не найдена. Обновите список.'],
    [409, 'Ссылка уже неактивна.'],
    [410, 'Ссылка истекла, отозвана или лимит переходов исчерпан.'],
    [422, 'Некорректный запрос. Обновите страницу и попробуйте снова.'],
    [429, 'Слишком много попыток. Попробуйте позже.'],
    [503, 'Сервис ссылок временно недоступен. Попробуйте позже.'],
    [500, 'Сервис временно недоступен. Попробуйте позже.'],
  ])('maps link HTTP %i', (status, message) => {
    expect(getLinkErrorMessage(apiError(status))).toBe(message)
  })

  it('keeps create-specific messages and falls back to link messages', () => {
    const cases: [number, string][] = [
      [400, 'Некорректный запрос. Проверьте параметры ссылки и попробуйте снова.'],
      [409, 'Этот короткий код уже занят. Выберите другой.'],
      [422, 'Проверьте параметры ссылки и попробуйте снова.'],
      [401, 'Сессия истекла. Войдите снова.'],
      [429, 'Слишком много попыток. Попробуйте позже.'],
    ]

    for (const [status, message] of cases) {
      expect(getCreateLinkErrorMessage(apiError(status))).toBe(message)
    }
  })

  it('handles network and unknown link errors', () => {
    expect(getLinkErrorMessage(new TypeError('network'))).toBe(
      'Не удалось связаться с сервером. Проверьте подключение и попробуйте снова.',
    )
    expect(getLinkErrorMessage(new Error('unknown'))).toBe(
      'Не удалось выполнить запрос. Попробуйте ещё раз.',
    )
    expect(getCreateLinkErrorMessage(new Error('unknown'))).toBe(
      'Не удалось выполнить запрос. Попробуйте ещё раз.',
    )
  })
})

describe('getUpdateLinkErrorMessage', () => {
  it.each([
    [400, 'Некорректный запрос. Проверьте параметры ссылки и попробуйте снова.'],
    [401, 'Сессия истекла. Войдите снова.'],
    [403, 'Недостаточно прав для редактирования этой ссылки.'],
    [404, 'Ссылка не найдена. Возможно, она удалена или принадлежит другому пользователю.'],
    [409, 'Ссылка неактивна — редактировать можно только активные ссылки. Обновите список.'],
    [410, 'Ссылка истекла, отозвана или лимит переходов исчерпан.'],
    [422, 'Некорректные параметры ссылки. Проверьте срок действия и лимит переходов.'],
    [429, 'Слишком много попыток. Попробуйте позже.'],
    [503, 'Сервис ссылок временно недоступен. Попробуйте позже.'],
    [500, 'Сервис временно недоступен. Попробуйте позже.'],
  ])('maps update HTTP %i', (status, message) => {
    expect(getUpdateLinkErrorMessage(apiError(status))).toBe(message)
  })

  it('handles network, unknown and fallback errors', () => {
    expect(getUpdateLinkErrorMessage(new TypeError('network'))).toBe(
      'Не удалось связаться с сервером. Проверьте подключение и попробуйте снова.',
    )
    expect(getUpdateLinkErrorMessage(new Error('unknown'))).toBe(
      'Не удалось обновить ссылку. Попробуйте ещё раз.',
    )
    expect(getUpdateLinkErrorMessage(apiError(418))).toBe(
      'Не удалось обновить ссылку. Попробуйте ещё раз.',
    )
  })
})

describe('getAnalyticsErrorMessage', () => {
  it.each([
    [400, 'Некорректный запрос. Проверьте параметры и попробуйте снова.'],
    [401, 'Сессия истекла. Войдите снова.'],
    [403, 'Недостаточно прав для просмотра аналитики этой ссылки.'],
    [404, 'Ссылка не найдена. Возможно, она удалена или принадлежит другому пользователю.'],
    [409, 'Запрос конфликтует с текущим состоянием. Обновите страницу и попробуйте снова.'],
    [410, 'Ссылка истекла, отозвана или лимит переходов исчерпан.'],
    [422, 'Проверьте параметры запроса и попробуйте снова.'],
    [429, 'Слишком много попыток. Попробуйте позже.'],
    [503, 'Сервис ссылок временно недоступен. Попробуйте позже.'],
    [500, 'Сервис временно недоступен. Попробуйте позже.'],
  ])('maps analytics HTTP %i', (status, message) => {
    expect(getAnalyticsErrorMessage(apiError(status))).toBe(message)
  })

  it('handles network and unknown analytics errors', () => {
    expect(getAnalyticsErrorMessage(new TypeError('network'))).toBe(
      'Не удалось связаться с сервером. Проверьте подключение и попробуйте снова.',
    )
    expect(getAnalyticsErrorMessage(new Error('unknown'))).toBe(
      'Не удалось загрузить аналитику. Попробуйте ещё раз.',
    )
  })
})

describe('getApiKeyErrorMessage', () => {
  it.each([
    [400, 'Некорректный запрос. Проверьте введённые данные и попробуйте снова.'],
    [401, 'Сессия истекла. Войдите снова.'],
    [403, 'Недостаточно прав для выполнения действия.'],
    [404, 'Ключ не найден. Возможно, он уже удалён.'],
    [409, 'Запрос конфликтует с текущим состоянием. Обновите страницу и попробуйте снова.'],
    [410, 'Ключ больше недоступен. Обновите список.'],
    [422, 'Проверьте название ключа и попробуйте снова.'],
    [429, 'Слишком много попыток. Попробуйте позже.'],
    [500, 'Сервис временно недоступен. Попробуйте позже.'],
    [503, 'Сервис временно недоступен. Попробуйте позже.'],
  ])('maps API key HTTP %i', (status, message) => {
    expect(getApiKeyErrorMessage(apiError(status))).toBe(message)
  })

  it('handles network and unknown API key errors', () => {
    expect(getApiKeyErrorMessage(new TypeError('network'))).toBe(
      'Не удалось связаться с сервером. Проверьте подключение и попробуйте снова.',
    )
    expect(getApiKeyErrorMessage(new Error('unknown'))).toBe(
      'Не удалось выполнить запрос. Попробуйте ещё раз.',
    )
    expect(getApiKeyErrorMessage(apiError(418))).toBe(
      'Не удалось выполнить запрос. Попробуйте ещё раз.',
    )
  })
})
