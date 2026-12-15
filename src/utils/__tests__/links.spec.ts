import { describe, expect, it } from 'vitest'

import { formatLinkUses } from '../links'

describe('formatLinkUses', () => {
  it('shows only use_count without a limit', () => {
    expect(formatLinkUses({ use_count: 5 })).toBe('5')
    expect(formatLinkUses({ max_uses: undefined, use_count: 0 })).toBe('0')
  })

  it('shows use_count and max_uses when a limit is set', () => {
    expect(formatLinkUses({ max_uses: 10, use_count: 5 })).toBe('5 / 10')
    expect(formatLinkUses({ max_uses: 0, use_count: 0 })).toBe('0 / 0')
  })
})
