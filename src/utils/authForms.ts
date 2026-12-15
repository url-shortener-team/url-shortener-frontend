import type { FormError } from '@nuxt/ui'

import type { Credentials } from '@/api/auth'

const usernamePattern = /^[A-Za-z0-9_-]{3,64}$/

export function getLoginRedirectTarget(redirect: unknown): string {
  return typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
    ? redirect
    : '/links'
}

export function validateLoginCredentials(state: Partial<Credentials>): FormError[] {
  return validateCredentials(state, 'Введите пароль.')
}

export function validateRegisterCredentials(state: Partial<Credentials>): FormError[] {
  return validateCredentials(state, 'Придумайте пароль.')
}

function validateCredentials(
  state: Partial<Credentials>,
  emptyPasswordMessage: string,
): FormError[] {
  const errors: FormError[] = []
  const username = state.username?.trim() ?? ''
  const password = state.password ?? ''

  if (!username) {
    errors.push({ message: 'Введите имя пользователя.', name: 'username' })
  } else if (!usernamePattern.test(username)) {
    errors.push({
      message: 'Имя: 3–64 символа, латинские буквы, цифры, «_» или «-».',
      name: 'username',
    })
  }

  if (!password) {
    errors.push({ message: emptyPasswordMessage, name: 'password' })
  } else if (password.length < 15 || password.length > 128) {
    errors.push({ message: 'Пароль должен содержать от 15 до 128 символов.', name: 'password' })
  }

  return errors
}
