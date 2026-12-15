import { describe, expect, it } from 'vitest'

import {
  clamp,
  getAnalyticsYAxisTicks,
  getChartMinWidth,
  getChartScrollStep,
  getScrollLeftFromTrackPosition,
  getScrollThumbLeft,
  getScrollThumbWidth,
} from '../chart'

describe('chart utilities', () => {
  it('clamps values between 0 and max', () => {
    expect(clamp(-5, 10)).toBe(0)
    expect(clamp(5, 10)).toBe(5)
    expect(clamp(15, 10)).toBe(10)
  })

  it('builds nice integer Y-axis ticks starting at zero', () => {
    expect(getAnalyticsYAxisTicks([])).toEqual([0, 1])
    expect(getAnalyticsYAxisTicks([0, 0])).toEqual([0, 1])
    expect(getAnalyticsYAxisTicks([-5, 0])).toEqual([0, 1])
    expect(getAnalyticsYAxisTicks([3, 7])).toEqual([0, 2, 4, 6, 8])
    expect(getAnalyticsYAxisTicks([100_000])).toEqual([0, 20_000, 40_000, 60_000, 80_000, 100_000])
  })

  it('calculates minimum chart width for bar and line types', () => {
    expect(getChartMinWidth(10, 'bar')).toBe(140)
    expect(getChartMinWidth(10, 'line')).toBe(100)
    expect(getChartMinWidth(0, 'bar')).toBe(0)
  })

  it('calculates scroll step with minimum of 160px', () => {
    expect(getChartScrollStep(100)).toBe(160)
    expect(getChartScrollStep(400)).toBe(300)
  })

  it('calculates scrollbar thumb width', () => {
    expect(getScrollThumbWidth(0, 0)).toBe(0)
    expect(getScrollThumbWidth(100, 0)).toBe(0)
    expect(getScrollThumbWidth(100, 1000)).toBe(12)
    expect(getScrollThumbWidth(500, 1000)).toBe(50)
    expect(getScrollThumbWidth(2000, 1000)).toBe(100)
  })

  it('calculates scrollbar thumb position', () => {
    expect(getScrollThumbLeft(500, 0, 1000, 50)).toBe(0)
    expect(getScrollThumbLeft(500, 750, 2000, 50)).toBe(25)
    expect(getScrollThumbLeft(1000, 500, 1000, 100)).toBe(0)
  })

  it('maps track pointer position to scroll left with clamping', () => {
    expect(getScrollLeftFromTrackPosition(150, 100, 100, 500)).toBe(250)
    expect(getScrollLeftFromTrackPosition(50, 100, 100, 500)).toBe(0)
    expect(getScrollLeftFromTrackPosition(250, 100, 100, 500)).toBe(500)
    expect(getScrollLeftFromTrackPosition(150, 100, 0, 500)).toBe(0)
    expect(getScrollLeftFromTrackPosition(150, 100, 100, 0)).toBe(0)
  })
})
