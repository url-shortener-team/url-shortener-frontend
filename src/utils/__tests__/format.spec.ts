import { describe, expect, it } from 'vitest'

import { formatDateTime, formatOptionalDateTime } from '../format'

const formatter = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

describe('date time formatting', () => {
  it('formats date and time for ru-RU', () => {
    const value = '2026-12-15T10:30:00Z'

    expect(formatDateTime(value)).toBe(formatter.format(new Date(value)))
  })

  it('returns fallback for missing optional date', () => {
    expect(formatOptionalDateTime()).toBe('Без срока')
    expect(formatOptionalDateTime('')).toBe('Без срока')
    expect(formatOptionalDateTime(undefined)).toBe('Без срока')
  })

  it('delegates present optional date to formatter', () => {
    const value = '2026-12-15T10:30:00Z'

    expect(formatOptionalDateTime(value)).toBe(formatDateTime(value))
  })
})
