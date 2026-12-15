import { describe, expect, it } from 'vitest'

import { validateCreateApiKeyForm } from '../apiKeys'

describe('validateCreateApiKeyForm', () => {
  it('accepts a valid trimmed name up to 100 characters', () => {
    expect(validateCreateApiKeyForm({ name: ' CI key ' })).toEqual([])
    expect(validateCreateApiKeyForm({ name: 'a'.repeat(100) })).toEqual([])
  })

  it.each([undefined, '', ' '.repeat(3)])('requires a name for %j', (name) => {
    expect(validateCreateApiKeyForm({ name })).toEqual([
      { message: 'Введите название ключа.', name: 'name' },
    ])
  })

  it('rejects names longer than 100 characters', () => {
    expect(validateCreateApiKeyForm({ name: 'a'.repeat(101) })).toEqual([
      {
        message: 'Название должно содержать не больше 100 символов.',
        name: 'name',
      },
    ])
  })
})
