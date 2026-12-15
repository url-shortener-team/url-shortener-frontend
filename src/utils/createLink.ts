import type { FormError } from '@nuxt/ui'

import type { CreateLinkPayload } from '@/api/links'

export interface CreateLinkFormState {
  expires_at: string
  expiry_mode: 'date' | 'none' | 'ttl'
  max_uses: string
  original_url: string
  password: string
  short_code: string
  title: string
  ttl_seconds: string
}

export function buildCreateLinkPayload(state: CreateLinkFormState): CreateLinkPayload {
  const payload: CreateLinkPayload = {
    original_url: state.original_url.trim(),
  }

  if (state.title.trim()) {
    payload.title = state.title.trim()
  }

  if (state.short_code.trim()) {
    payload.short_code = state.short_code.trim()
  }

  if (state.expiry_mode === 'ttl') {
    payload.ttl_seconds = Number(state.ttl_seconds)
  } else if (state.expiry_mode === 'date') {
    payload.expires_at = new Date(state.expires_at).toISOString()
  }

  if (state.max_uses !== undefined && state.max_uses !== '') {
    payload.max_uses = Number(state.max_uses)
  }

  if (state.password) {
    payload.password = state.password
  }

  return payload
}

export function createInitialLinkForm(): CreateLinkFormState {
  return {
    expires_at: '',
    expiry_mode: 'none',
    max_uses: '',
    original_url: '',
    password: '',
    short_code: '',
    title: '',
    ttl_seconds: '',
  }
}

export function validateCreateLinkForm(
  state: Partial<CreateLinkFormState>,
  now = Date.now(),
): FormError[] {
  const errors: FormError[] = []
  const originalUrl = state.original_url?.trim() ?? ''

  if (originalUrl) {
    try {
      const parsed = new URL(originalUrl)

      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.push({
          message: 'URL должен начинаться с http:// или https://.',
          name: 'original_url',
        })
      }
    } catch {
      errors.push({ message: 'Введите корректный URL.', name: 'original_url' })
    }
  } else {
    errors.push({ message: 'Введите URL.', name: 'original_url' })
  }

  const shortCode = state.short_code?.trim() ?? ''

  if (shortCode && !/^[A-Za-z0-9]{3,32}$/.test(shortCode)) {
    errors.push({
      message: 'Короткий код: 3–32 латинские буквы или цифры.',
      name: 'short_code',
    })
  }

  if (state.expiry_mode === 'ttl') {
    const ttl = Number(state.ttl_seconds)

    if (
      state.ttl_seconds === undefined ||
      state.ttl_seconds === '' ||
      !Number.isSafeInteger(ttl) ||
      ttl <= 0
    ) {
      errors.push({ message: 'Укажите положительное число секунд.', name: 'ttl_seconds' })
    }
  } else if (state.expiry_mode === 'date') {
    const expiresAt = state.expires_at?.trim() ?? ''
    const timestamp = expiresAt ? Date.parse(expiresAt) : NaN

    if (!expiresAt || Number.isNaN(timestamp)) {
      errors.push({ message: 'Укажите дату и время.', name: 'expires_at' })
    } else if (timestamp <= now) {
      errors.push({ message: 'Дата должна быть в будущем.', name: 'expires_at' })
    }
  }

  if (state.max_uses !== undefined && state.max_uses !== '') {
    const maxUses = Number(state.max_uses)

    if (!Number.isSafeInteger(maxUses) || maxUses <= 0) {
      errors.push({ message: 'Укажите положительное целое число.', name: 'max_uses' })
    }
  }

  return errors
}

export function validateCreateLinkPassword(state: Partial<CreateLinkFormState>): FormError[] {
  return state.password && state.password.length > 256
    ? [{ message: 'Пароль должен содержать не больше 256 символов.', name: 'password' }]
    : []
}
