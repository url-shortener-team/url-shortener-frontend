import { describe, expect, it } from 'vitest'

import {
  buildCreateLinkPayload,
  createInitialLinkForm,
  type CreateLinkFormState,
  validateCreateLinkForm,
  validateCreateLinkPassword,
} from '../createLink'

const baseState: CreateLinkFormState = {
  expires_at: '',
  expiry_mode: 'none',
  max_uses: '',
  original_url: 'https://example.com/page',
  password: '',
  short_code: '',
  title: '',
  ttl_seconds: '',
}

const now = Date.parse('2026-12-15T12:00:00Z')

describe('createInitialLinkForm', () => {
  it('returns empty form with no expiry', () => {
    expect(createInitialLinkForm()).toEqual({
      expires_at: '',
      expiry_mode: 'none',
      max_uses: '',
      original_url: '',
      password: '',
      short_code: '',
      title: '',
      ttl_seconds: '',
    })
  })

  it('returns a fresh object on each call', () => {
    const first = createInitialLinkForm()
    const second = createInitialLinkForm()

    first.title = 'changed'

    expect(second.title).toBe('')
    expect(first).not.toBe(second)
  })
})

describe('validateCreateLinkForm', () => {
  it('accepts a valid minimal form', () => {
    expect(validateCreateLinkForm(baseState, now)).toEqual([])
    expect(
      validateCreateLinkForm(
        {
          ...baseState,
          original_url: '  https://example.com/page  ',
          short_code: 'MyCode123',
        },
        now,
      ),
    ).toEqual([])
  })

  it.each([
    ['', 'Введите URL.'],
    [' '.repeat(3), 'Введите URL.'],
    ['not-a-url', 'Введите корректный URL.'],
    ['ftp://example.com/file', 'URL должен начинаться с http:// или https://.'],
  ])('validates original_url %j', (originalUrl, message) => {
    expect(validateCreateLinkForm({ ...baseState, original_url: originalUrl }, now)).toEqual([
      { message, name: 'original_url' },
    ])
  })

  it('accepts http and https URLs', () => {
    expect(
      validateCreateLinkForm({ ...baseState, original_url: 'https://example.com' }, now),
    ).toEqual([])
    expect(
      validateCreateLinkForm({ ...baseState, original_url: 'https://example.com' }, now),
    ).toEqual([])
  })

  it.each(['ab', 'a'.repeat(33), 'my-link', 'abc_123', 'код123'])(
    'rejects invalid short_code %j',
    (shortCode) => {
      expect(validateCreateLinkForm({ ...baseState, short_code: shortCode }, now)).toEqual([
        {
          message: 'Короткий код: 3–32 латинские буквы или цифры.',
          name: 'short_code',
        },
      ])
    },
  )

  it('accepts an empty or valid short_code', () => {
    expect(validateCreateLinkForm({ ...baseState, short_code: ' ' }, now)).toEqual([])
    expect(validateCreateLinkForm({ ...baseState, short_code: 'abc123XYZ' }, now)).toEqual([])
  })

  it.each(['', '0', '-5', '1.5', 'abc'])('rejects invalid ttl_seconds %j', (ttlSeconds) => {
    expect(
      validateCreateLinkForm(
        {
          ...baseState,
          expiry_mode: 'ttl',
          ttl_seconds: ttlSeconds,
        },
        now,
      ),
    ).toEqual([{ message: 'Укажите положительное число секунд.', name: 'ttl_seconds' }])
  })

  it('accepts positive integer ttl_seconds', () => {
    expect(
      validateCreateLinkForm({ ...baseState, expiry_mode: 'ttl', ttl_seconds: '3600' }, now),
    ).toEqual([])
  })

  it.each(['', 'not-a-date'])('rejects empty or malformed expires_at %j', (expiresAt) => {
    expect(
      validateCreateLinkForm({ ...baseState, expires_at: expiresAt, expiry_mode: 'date' }, now),
    ).toEqual([{ message: 'Укажите дату и время.', name: 'expires_at' }])
  })

  it('rejects expires_at in the past or equal to now', () => {
    const past = validateCreateLinkForm(
      {
        ...baseState,
        expires_at: '2026-12-15T11:59:59Z',
        expiry_mode: 'date',
      },
      now,
    )
    const equal = validateCreateLinkForm(
      {
        ...baseState,
        expires_at: '2026-12-15T12:00:00Z',
        expiry_mode: 'date',
      },
      now,
    )

    expect(past).toEqual([{ message: 'Дата должна быть в будущем.', name: 'expires_at' }])
    expect(equal).toEqual([{ message: 'Дата должна быть в будущем.', name: 'expires_at' }])
  })

  it('accepts expires_at in the future', () => {
    expect(
      validateCreateLinkForm(
        {
          ...baseState,
          expires_at: '2026-12-15T12:00:01Z',
          expiry_mode: 'date',
        },
        now,
      ),
    ).toEqual([])
  })

  it.each(['0', '-1', '1.5', 'abc'])('rejects invalid max_uses %j', (maxUses) => {
    expect(validateCreateLinkForm({ ...baseState, max_uses: maxUses }, now)).toEqual([
      { message: 'Укажите положительное целое число.', name: 'max_uses' },
    ])
  })

  it('accepts empty or positive integer max_uses', () => {
    expect(validateCreateLinkForm({ ...baseState, max_uses: '' }, now)).toEqual([])
    expect(validateCreateLinkForm({ ...baseState, max_uses: '5' }, now)).toEqual([])
  })

  it('does not require expiry fields when expiry_mode is none', () => {
    expect(
      validateCreateLinkForm(
        {
          ...baseState,
          expires_at: 'not-a-date',
          expiry_mode: 'none',
          ttl_seconds: '-5',
        },
        now,
      ),
    ).toEqual([])
  })
})

describe('validateCreateLinkPassword', () => {
  it('accepts an empty password and passwords up to 256 characters', () => {
    expect(validateCreateLinkPassword({ password: '' })).toEqual([])
    expect(validateCreateLinkPassword({ password: 'a'.repeat(256) })).toEqual([])
  })

  it('rejects passwords longer than 256 characters', () => {
    expect(validateCreateLinkPassword({ password: 'a'.repeat(257) })).toEqual([
      {
        message: 'Пароль должен содержать не больше 256 символов.',
        name: 'password',
      },
    ])
  })
})

describe('buildCreateLinkPayload', () => {
  it('trims fields and omits empty optional values', () => {
    expect(
      buildCreateLinkPayload({
        ...baseState,
        original_url: '  https://example.com/page  ',
        short_code: ' ',
        title: ' '.repeat(3),
      }),
    ).toEqual({ original_url: 'https://example.com/page' })
  })

  it('builds payload with ttl, max_uses, password and trimmed optional strings', () => {
    expect(
      buildCreateLinkPayload({
        ...baseState,
        expiry_mode: 'ttl',
        max_uses: '5',
        original_url: 'https://example.com/page',
        password: 'secret-password',
        short_code: ' abc123 ',
        title: ' Документация ',
        ttl_seconds: '3600',
      }),
    ).toEqual({
      max_uses: 5,
      original_url: 'https://example.com/page',
      password: 'secret-password',
      short_code: 'abc123',
      title: 'Документация',
      ttl_seconds: 3600,
    })
  })

  it('builds payload with expires_at in date mode', () => {
    const expiresAt = '2030-01-02T03:04'

    expect(
      buildCreateLinkPayload({
        ...baseState,
        expires_at: expiresAt,
        expiry_mode: 'date',
      }),
    ).toEqual({
      expires_at: new Date(expiresAt).toISOString(),
      original_url: 'https://example.com/page',
    })
  })

  it('ignores expiry fields in none mode', () => {
    expect(
      buildCreateLinkPayload({
        ...baseState,
        expires_at: '2030-01-02T03:04',
        expiry_mode: 'none',
        ttl_seconds: '3600',
      }),
    ).toEqual({ original_url: 'https://example.com/page' })
  })
})
