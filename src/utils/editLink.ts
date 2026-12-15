import type { FormError, SelectItem } from '@nuxt/ui'

import type { UpdateLinkPayload } from '@/api/links'

export interface EditableLinkFields {
  expires_at?: null | string
  max_uses?: null | number
  title?: null | string
}

export type EditLinkExpiryMode = 'date' | 'keep' | 'none' | 'ttl'

export interface EditLinkFormState {
  expires_at: string
  expiry_mode: EditLinkExpiryMode
  max_uses: string
  title: string
  ttl_seconds: string
}

export const editLinkExpiryOptions: SelectItem[] = [
  { label: 'Оставить без изменений', value: 'keep' },
  { label: 'Без срока', value: 'none' },
  { label: 'Время жизни', value: 'ttl' },
  { label: 'Дата и время', value: 'date' },
]

export function buildUpdateLinkPayload(
  link: EditableLinkFields,
  state: EditLinkFormState,
): UpdateLinkPayload {
  const payload: UpdateLinkPayload = {}
  const title = state.title.trim()
  const currentTitle = (link.title ?? '').trim()

  if (title !== currentTitle) {
    // eslint-disable-next-line unicorn/no-null -- API uses null to clear optional fields
    payload.title = title || null
  }

  const maxUses = String(state.max_uses ?? '').trim()
  const currentMaxUses =
    link.max_uses === undefined || link.max_uses === null ? '' : String(link.max_uses)

  if (maxUses !== currentMaxUses) {
    // eslint-disable-next-line unicorn/no-null -- API uses null to clear optional fields
    payload.max_uses = maxUses === '' ? null : Number(maxUses)
  }

  if (state.expiry_mode === 'ttl') {
    payload.ttl_seconds = Number(state.ttl_seconds)
  } else if (state.expiry_mode === 'date') {
    payload.expires_at = new Date(state.expires_at).toISOString()
  } else if (state.expiry_mode === 'none' && link.expires_at) {
    // eslint-disable-next-line unicorn/no-null -- API uses null to clear optional fields
    payload.expires_at = null
  }

  return payload
}

export function createInitialEditLinkForm(
  link?: Pick<EditableLinkFields, 'max_uses' | 'title'>,
): EditLinkFormState {
  return {
    expires_at: '',
    expiry_mode: 'keep',
    max_uses: link?.max_uses === undefined || link?.max_uses === null ? '' : String(link.max_uses),
    title: link?.title ?? '',
    ttl_seconds: '',
  }
}

export function validateEditLinkForm(
  state: Partial<EditLinkFormState>,
  useCount: number,
  now = Date.now(),
): FormError[] {
  const errors: FormError[] = []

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

  const maxUsesValue = String(state.max_uses ?? '').trim()

  if (maxUsesValue !== '') {
    const maxUses = Number(maxUsesValue)

    if (!Number.isSafeInteger(maxUses) || maxUses <= 0) {
      errors.push({ message: 'Укажите положительное целое число.', name: 'max_uses' })
    } else if (maxUses < useCount) {
      errors.push({
        message: `Лимит не может быть меньше числа переходов (${useCount}).`,
        name: 'max_uses',
      })
    }
  }

  return errors
}
