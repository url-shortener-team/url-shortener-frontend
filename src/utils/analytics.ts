import type { AnalyticsDay, AnalyticsPeriod, LinkAnalytics } from '@/api/links'

export interface AnalyticsChartPoint {
  date: string
  visits: number
}

export type ChartType = 'bar' | 'line'

export const analyticsPeriodItems: { label: string; value: AnalyticsPeriod }[] = [
  { label: '7 дней', value: '7d' },
  { label: '30 дней', value: '30d' },
  { label: 'Всё время', value: 'all' },
]

export const chartTypeItems: { label: string; value: ChartType }[] = [
  { label: 'Столбцы', value: 'bar' },
  { label: 'Линия', value: 'line' },
]

const dayFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
})
const dayWithYearFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
const numberFormatter = new Intl.NumberFormat('ru-RU')

export function buildAnalyticsChartData(
  days: AnalyticsDay[],
  period: AnalyticsPeriod,
): AnalyticsChartPoint[] {
  return days.map((day) => ({
    date: formatAnalyticsDay(day.date, period === 'all'),
    visits: day.count,
  }))
}

export function buildAnalyticsCsv(data: Pick<LinkAnalytics, 'days'>): string {
  const rows = [['Дата', 'Переходы'], ...data.days.map((day) => [day.date, String(day.count)])]

  return `\u{FEFF}${rows.map((row) => row.join(';')).join('\r\n')}`
}

export function formatAnalyticsCount(value: number): string {
  return numberFormatter.format(value)
}

export function formatAnalyticsDay(value: string, hasYear: boolean): string {
  const [year, month, day] = value.split('-').map(Number)

  if (!year || !month || !day) return value

  const date = new Date(year, month - 1, day)

  return hasYear ? dayWithYearFormatter.format(date) : dayFormatter.format(date)
}

export function isChartTypeToggleVisible(totalVisits: number): boolean {
  return totalVisits > 0
}
