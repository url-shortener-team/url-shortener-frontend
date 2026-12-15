import { describe, expect, it } from 'vitest'

import {
  analyticsPeriodItems,
  buildAnalyticsChartData,
  buildAnalyticsCsv,
  chartTypeItems,
  formatAnalyticsCount,
  formatAnalyticsDay,
  isChartTypeToggleVisible,
} from '../analytics'

describe('analytics utilities', () => {
  it('provides period and chart type options', () => {
    expect(analyticsPeriodItems).toEqual([
      { label: '7 дней', value: '7d' },
      { label: '30 дней', value: '30d' },
      { label: 'Всё время', value: 'all' },
    ])
    expect(chartTypeItems).toEqual([
      { label: 'Столбцы', value: 'bar' },
      { label: 'Линия', value: 'line' },
    ])
  })

  it('formats counts and dates for ru-RU', () => {
    expect(formatAnalyticsCount(100_000)).toBe(new Intl.NumberFormat('ru-RU').format(100_000))
    expect(formatAnalyticsDay('2026-12-14', false)).toBe(
      new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(
        new Date(2026, 11, 14),
      ),
    )
    expect(formatAnalyticsDay('2026-12-14', true)).toBe(
      new Intl.DateTimeFormat('ru-RU', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date(2026, 11, 14)),
    )
    expect(formatAnalyticsDay('not-a-date', true)).toBe('not-a-date')
  })

  it('builds chart data with year only for the all-time period', () => {
    const days = [
      { count: 2, date: '2026-12-14' },
      { count: 0, date: '2026-12-15' },
    ]

    const shortPeriod = buildAnalyticsChartData(days, '7d')
    const allTime = buildAnalyticsChartData(days, 'all')

    expect(shortPeriod).toEqual([
      { date: formatAnalyticsDay('2026-12-14', false), visits: 2 },
      { date: formatAnalyticsDay('2026-12-15', false), visits: 0 },
    ])
    expect(allTime[0]?.date).toBe(formatAnalyticsDay('2026-12-14', true))
    expect(allTime[1]?.date).toBe(formatAnalyticsDay('2026-12-15', true))
  })

  it('builds CSV with BOM, semicolon separator and CRLF rows', () => {
    const csv = buildAnalyticsCsv({
      days: [
        { count: 2, date: '2026-12-14' },
        { count: 0, date: '2026-12-15' },
      ],
    })

    expect(csv.codePointAt(0)).toBe(0xfe_ff)
    expect(csv.slice(1)).toBe('Дата;Переходы\r\n2026-12-14;2\r\n2026-12-15;0')
  })

  it('shows the chart type toggle only when there are visits', () => {
    expect(isChartTypeToggleVisible(0)).toBe(false)
    expect(isChartTypeToggleVisible(1)).toBe(true)
  })
})
