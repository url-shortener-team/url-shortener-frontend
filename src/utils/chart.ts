export function clamp(value: number, max: number): number {
  return Math.min(max, Math.max(0, value))
}

export function getAnalyticsYAxisTicks(values: number[]): number[] {
  let max = 0

  for (const value of values) {
    if (value > max) max = value
  }

  if (max <= 0) return [0, 1]

  const rawStep = max / 5
  const power = 10 ** Math.floor(Math.log10(rawStep))
  const fraction = rawStep / power
  let niceFraction = 10

  if (fraction <= 1) niceFraction = 1
  else if (fraction <= 2) niceFraction = 2
  else if (fraction <= 5) niceFraction = 5

  const step = Math.max(1, Math.round(niceFraction * power))
  const top = Math.max(step, Math.ceil(max / step) * step)
  const ticks: number[] = []

  for (let value = 0; value <= top; value += step) {
    ticks.push(value)
  }

  return ticks
}

export function getChartMinWidth(dataLength: number, type: 'bar' | 'line'): number {
  return dataLength * (type === 'bar' ? 14 : 10)
}

export function getChartScrollStep(clientWidth: number): number {
  return Math.max(160, Math.round(clientWidth * 0.75))
}

export function getScrollLeftFromTrackPosition(
  clientX: number,
  trackLeft: number,
  trackWidth: number,
  maxScroll: number,
): number {
  return trackWidth <= 0 || maxScroll <= 0
    ? 0
    : clamp((clientX - trackLeft) / trackWidth, 1) * maxScroll
}

export function getScrollThumbLeft(
  clientWidth: number,
  scrollLeft: number,
  scrollWidth: number,
  thumbWidth: number,
): number {
  const maxScroll = scrollWidth - clientWidth

  return maxScroll > 0 ? (scrollLeft / maxScroll) * (100 - thumbWidth) : 0
}

export function getScrollThumbWidth(clientWidth: number, scrollWidth: number): number {
  return scrollWidth ? Math.max(12, Math.min(100, (clientWidth / scrollWidth) * 100)) : 0
}
