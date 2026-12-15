import type { FormError } from '@nuxt/ui'

export function validateCreateApiKeyForm(state: { name?: string }): FormError[] {
  const name = state.name?.trim() ?? ''

  if (!name) {
    return [{ message: 'Введите название ключа.', name: 'name' }]
  }

  if (name.length > 100) {
    return [{ message: 'Название должно содержать не больше 100 символов.', name: 'name' }]
  }

  return []
}
