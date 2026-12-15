import { describe, expect, it } from 'vitest'

import {
  buildUpdateLinkPayload,
  createInitialEditLinkForm,
  editLinkExpiryOptions,
  type EditLinkFormState,
  validateEditLinkForm,
} from '../editLink'

const link = {
  expires_at: '2027-01-01T00:00:00Z',
  max_uses: 10,
  title: 'Old title',
}

const baseState: EditLinkFormState = {
  expires_at: '',
  expiry_mode: 'keep',
  max_uses: '10',
  title: 'Old title',
  ttl_seconds: '',
}

const now = Date.parse('2026-12-15T12:00:00Z')

describe('editLinkExpiryOptions', () => {
  it('provides expiry modes', () => {
    expect(editLinkExpiryOptions.map((item) => item.value)).toEqual(['keep', 'none', 'ttl', 'date'])
  })
})

describe('createInitialEditLinkForm', () => {
  it('prefills title and max_uses and keeps expiry unchanged', () => {
    expect(createInitialEditLinkForm({ max_uses: 10, title: 'Old title' })).toEqual(baseState)
  })

  it('handles a link without title and max_uses', () => {
    expect(createInitialEditLinkForm()).toEqual({
      expires_at: '',
      expiry_mode: 'keep',
      max_uses: '',
      title: '',
      ttl_seconds: '',
    })
  })

  it('handles nullable title and max_uses returned by the API', () => {
    expect(
      createInitialEditLinkForm({
        // eslint-disable-next-line unicorn/no-null -- API returns null for absent fields
        max_uses: null,
        // eslint-disable-next-line unicorn/no-null -- API returns null for absent fields
        title: null,
      }),
    ).toEqual({
      expires_at: '',
      expiry_mode: 'keep',
      max_uses: '',
      title: '',
      ttl_seconds: '',
    })
  })
})

describe('validateEditLinkForm', () => {
  it('accepts unchanged fields and empty optional fields', () => {
    expect(validateEditLinkForm(baseState, 5, now)).toEqual([])
    expect(validateEditLinkForm({ ...baseState, max_uses: '' }, 5, now)).toEqual([])
    expect(validateEditLinkForm({ ...baseState, max_uses: undefined }, 5, now)).toEqual([])
  })

  it('accepts max_uses equal to or greater than current use_count', () => {
    expect(validateEditLinkForm({ ...baseState, max_uses: '5' }, 5, now)).toEqual([])
    expect(validateEditLinkForm({ ...baseState, max_uses: '11' }, 5, now)).toEqual([])
  })

  it.each(['abc', '0', '-1', '1.5'])('rejects invalid max_uses %j', (maxUses) => {
    expect(validateEditLinkForm({ ...baseState, max_uses: maxUses }, 5, now)).toEqual([
      { message: 'Укажите положительное целое число.', name: 'max_uses' },
    ])
  })

  it('rejects max_uses lower than current use_count', () => {
    expect(validateEditLinkForm({ ...baseState, max_uses: '4' }, 5, now)).toEqual([
      {
        message: 'Лимит не может быть меньше числа переходов (5).',
        name: 'max_uses',
      },
    ])
  })

  it.each(['', '0', '-5', '1.5', 'abc'])('rejects invalid ttl_seconds %j', (ttlSeconds) => {
    expect(
      validateEditLinkForm({ ...baseState, expiry_mode: 'ttl', ttl_seconds: ttlSeconds }, 5, now),
    ).toEqual([{ message: 'Укажите положительное число секунд.', name: 'ttl_seconds' }])
  })

  it('accepts positive integer ttl_seconds', () => {
    expect(
      validateEditLinkForm({ ...baseState, expiry_mode: 'ttl', ttl_seconds: '3600' }, 5, now),
    ).toEqual([])
  })

  it.each(['', 'not-a-date'])('rejects empty or invalid expires_at %j', (expiresAt) => {
    expect(
      validateEditLinkForm({ ...baseState, expires_at: expiresAt, expiry_mode: 'date' }, 5, now),
    ).toEqual([{ message: 'Укажите дату и время.', name: 'expires_at' }])
  })

  it('rejects expires_at in the past or equal to now', () => {
    expect(
      validateEditLinkForm(
        {
          ...baseState,
          expires_at: '2026-12-15T11:59:59Z',
          expiry_mode: 'date',
        },
        5,
        now,
      ),
    ).toEqual([{ message: 'Дата должна быть в будущем.', name: 'expires_at' }])
    expect(
      validateEditLinkForm(
        {
          ...baseState,
          expires_at: '2026-12-15T12:00:00Z',
          expiry_mode: 'date',
        },
        5,
        now,
      ),
    ).toEqual([{ message: 'Дата должна быть в будущем.', name: 'expires_at' }])
  })

  it('accepts expires_at in the future', () => {
    expect(
      validateEditLinkForm(
        {
          ...baseState,
          expires_at: '2026-12-15T12:00:01Z',
          expiry_mode: 'date',
        },
        5,
        now,
      ),
    ).toEqual([])
  })

  it('ignores expiry fields in keep and none modes', () => {
    expect(
      validateEditLinkForm(
        {
          ...baseState,
          expires_at: 'not-a-date',
          expiry_mode: 'keep',
          ttl_seconds: '-5',
        },
        5,
        now,
      ),
    ).toEqual([])
    expect(
      validateEditLinkForm(
        {
          ...baseState,
          expires_at: 'not-a-date',
          expiry_mode: 'none',
          ttl_seconds: '-5',
        },
        5,
        now,
      ),
    ).toEqual([])
  })

  it('returns multiple validation errors together', () => {
    expect(
      validateEditLinkForm(
        {
          ...baseState,
          expiry_mode: 'ttl',
          max_uses: '4',
          ttl_seconds: '',
        },
        5,
        now,
      ),
    ).toEqual([
      { message: 'Укажите положительное число секунд.', name: 'ttl_seconds' },
      {
        message: 'Лимит не может быть меньше числа переходов (5).',
        name: 'max_uses',
      },
    ])
  })
})

describe('buildUpdateLinkPayload', () => {
  it('returns an empty payload when nothing changed', () => {
    expect(buildUpdateLinkPayload(link, baseState)).toEqual({})
  })

  it('sends trimmed title and clears it with null', () => {
    expect(buildUpdateLinkPayload(link, { ...baseState, title: ' New title ' })).toEqual({
      title: 'New title',
    })
    expect(buildUpdateLinkPayload(link, { ...baseState, title: ' '.repeat(3) })).toEqual({
      // eslint-disable-next-line unicorn/no-null -- PATCH uses null to clear fields
      title: null,
    })
  })

  it('does not send an empty title when there was no title', () => {
    expect(
      buildUpdateLinkPayload(
        { expires_at: undefined, max_uses: undefined, title: undefined },
        { ...baseState, max_uses: '', title: '' },
      ),
    ).toEqual({})
  })

  it('returns an empty payload for nullable fields when fields stay empty', () => {
    expect(
      buildUpdateLinkPayload(
        {
          // eslint-disable-next-line unicorn/no-null -- API returns null for absent fields
          expires_at: null,
          // eslint-disable-next-line unicorn/no-null -- API returns null for absent fields
          max_uses: null,
          // eslint-disable-next-line unicorn/no-null -- API returns null for absent fields
          title: null,
        },
        { ...baseState, max_uses: '', title: '' },
      ),
    ).toEqual({})
  })

  it('sends changed max_uses and clears it with null', () => {
    expect(buildUpdateLinkPayload(link, { ...baseState, max_uses: '20' })).toEqual({
      max_uses: 20,
    })
    expect(buildUpdateLinkPayload(link, { ...baseState, max_uses: '' })).toEqual({
      // eslint-disable-next-line unicorn/no-null -- PATCH uses null to clear fields
      max_uses: null,
    })
    expect(
      buildUpdateLinkPayload(
        { expires_at: undefined, max_uses: undefined, title: 'Old title' },
        { ...baseState, max_uses: '' },
      ),
    ).toEqual({})
  })

  it('keeps expiry unchanged in keep mode', () => {
    expect(
      buildUpdateLinkPayload(link, {
        ...baseState,
        expires_at: '2030-01-01T00:00',
        ttl_seconds: '3600',
      }),
    ).toEqual({})
  })

  it('clears expiry with expires_at null in none mode when link has expiry', () => {
    expect(buildUpdateLinkPayload(link, { ...baseState, expiry_mode: 'none' })).toEqual({
      // eslint-disable-next-line unicorn/no-null -- PATCH uses null to clear fields
      expires_at: null,
    })
    expect(
      buildUpdateLinkPayload(
        { ...link, expires_at: undefined },
        { ...baseState, expiry_mode: 'none' },
      ),
    ).toEqual({})
  })

  it('sends ttl_seconds without expires_at in ttl mode', () => {
    const payload = buildUpdateLinkPayload(link, {
      ...baseState,
      expiry_mode: 'ttl',
      ttl_seconds: '3600',
    })

    expect(payload).toEqual({ ttl_seconds: 3600 })
    expect('expires_at' in payload).toBe(false)
  })

  it('sends expires_at without ttl_seconds in date mode', () => {
    const expiresAt = '2030-01-02T03:04'
    const payload = buildUpdateLinkPayload(link, {
      ...baseState,
      expires_at: expiresAt,
      expiry_mode: 'date',
      ttl_seconds: '3600',
    })

    expect(payload).toEqual({ expires_at: new Date(expiresAt).toISOString() })
    expect('ttl_seconds' in payload).toBe(false)
  })

  it('combines changed title, max_uses and expiry', () => {
    expect(
      buildUpdateLinkPayload(link, {
        ...baseState,
        expiry_mode: 'ttl',
        max_uses: '20',
        title: 'New title',
        ttl_seconds: '60',
      }),
    ).toEqual({
      max_uses: 20,
      title: 'New title',
      ttl_seconds: 60,
    })
  })
})
