import { describe, expect, it } from 'vitest'

import {
  getLoginRedirectTarget,
  validateLoginCredentials,
  validateRegisterCredentials,
} from '../authForms'

const validPassword = 'a'.repeat(15)

describe('getLoginRedirectTarget', () => {
  it.each([
    ['/links', '/links'],
    ['/links/abc/analytics?period=30d', '/links/abc/analytics?period=30d'],
    ['//evil.example', '/links'],
    ['https://evil.example', '/links'],
    ['', '/links'],
  ])('maps redirect %j to %j', (redirect, expected) => {
    expect(getLoginRedirectTarget(redirect)).toBe(expected)
  })

  it('falls back to links for missing or non-string redirect', () => {
    expect(getLoginRedirectTarget(undefined)).toBe('/links')
    expect(getLoginRedirectTarget(['/links'])).toBe('/links')
    expect(getLoginRedirectTarget({ path: '/links' })).toBe('/links')
  })
})

describe('validateLoginCredentials', () => {
  it('accepts valid credentials and trims username', () => {
    expect(validateLoginCredentials({ password: validPassword, username: ' team_user ' })).toEqual(
      [],
    )
    expect(
      validateLoginCredentials({ password: 'a'.repeat(128), username: 'a'.repeat(64) }),
    ).toEqual([])
  })

  it.each(['ab', 'a'.repeat(65), 'bad name', 'имя'])('rejects invalid username %j', (username) => {
    expect(validateLoginCredentials({ password: validPassword, username })).toEqual([
      {
        message: 'Имя: 3–64 символа, латинские буквы, цифры, «_» или «-».',
        name: 'username',
      },
    ])
  })

  it.each(['', ' '.repeat(2)])('requires username for %j', (username) => {
    expect(validateLoginCredentials({ password: validPassword, username })).toEqual([
      { message: 'Введите имя пользователя.', name: 'username' },
    ])
  })

  it('validates password for login', () => {
    expect(validateLoginCredentials({ password: '', username: 'team_user' })).toEqual([
      { message: 'Введите пароль.', name: 'password' },
    ])
    expect(validateLoginCredentials({ password: 'a'.repeat(14), username: 'team_user' })).toEqual([
      {
        message: 'Пароль должен содержать от 15 до 128 символов.',
        name: 'password',
      },
    ])
    expect(validateLoginCredentials({ password: 'a'.repeat(129), username: 'team_user' })).toEqual([
      {
        message: 'Пароль должен содержать от 15 до 128 символов.',
        name: 'password',
      },
    ])
  })

  it('returns username and password errors together', () => {
    expect(validateLoginCredentials({ password: '', username: '' })).toEqual([
      { message: 'Введите имя пользователя.', name: 'username' },
      { message: 'Введите пароль.', name: 'password' },
    ])
  })
})

describe('validateRegisterCredentials', () => {
  it('accepts valid credentials', () => {
    expect(validateRegisterCredentials({ password: validPassword, username: 'new_user' })).toEqual(
      [],
    )
  })

  it('uses registration-specific empty password message', () => {
    expect(validateRegisterCredentials({ password: '', username: 'new_user' })).toEqual([
      { message: 'Придумайте пароль.', name: 'password' },
    ])
  })

  it('validates username and password length', () => {
    expect(validateRegisterCredentials({ password: '', username: 'ab' })).toEqual([
      {
        message: 'Имя: 3–64 символа, латинские буквы, цифры, «_» или «-».',
        name: 'username',
      },
      { message: 'Придумайте пароль.', name: 'password' },
    ])
    expect(validateRegisterCredentials({ password: 'a'.repeat(14), username: 'new_user' })).toEqual(
      [
        {
          message: 'Пароль должен содержать от 15 до 128 символов.',
          name: 'password',
        },
      ],
    )
  })
})
