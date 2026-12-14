<script setup lang="ts">
import type { ChartData } from '@nuxt/ui'

import { barY, defineChart, group, lineY, ruleY } from '@tanstack/charts'
import { crosshair } from '@tanstack/charts/crosshair'
import { scaleBand } from '@tanstack/charts/scales/band'
import { scaleLinear } from '@tanstack/charts/scales/linear'
import { scaleOrdinal } from '@tanstack/charts/scales/ordinal'
import { scalePoint } from '@tanstack/charts/scales/point'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

interface ChartRow {
  category: string
  value: number
  x: string
}

interface DragState {
  pointerId: number
  startScrollLeft: number
  startX: number
}

const props = withDefaults(
  defineProps<{
    data: ChartData[]
    height?: number
    surface?: 'card' | 'plain'
    type: 'bar' | 'line'
  }>(),
  { height: 300, surface: 'card' },
)

const numberFormatter = new Intl.NumberFormat('ru-RU')

const axisOverlayRef = ref<HTMLElement>()
const axisWidth = ref(0)
const clientWidth = ref(0)
const dragState = ref<DragState>()
const isScrollable = ref(false)
const resizeObserver = ref<ResizeObserver>()
const root = ref<HTMLElement>()
const scrollContainer = ref<HTMLElement>()
const scrollLeft = ref(0)
const scrollWidth = ref(0)
const trackRef = ref<HTMLElement>()

const minWidth = computed(() => props.data.length * (props.type === 'bar' ? 14 : 10))
const rows = computed<ChartRow[]>(() =>
  props.data.map((row) => ({
    category: 'visits',
    value: Number(row.visits),
    x: String(row.date),
  })),
)
const yTicks = computed(() => {
  let max = 0

  for (const row of rows.value) {
    if (row.value > max) max = row.value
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
})
const definition = computed(() => {
  const ticks = yTicks.value
  const top = ticks.at(-1) ?? 1
  const colorScale = scaleOrdinal().domain(['visits']).range(['var(--ts-chart-1)'])
  const channels = { color: 'category', x: 'x', y: 'value', z: 'category' } as const
  const marks =
    props.type === 'bar'
      ? [
          barY(rows.value, {
            ...channels,
            inset: 1,
            layout: group({ padding: 0.1 }),
            radius: { end: 4 },
          }),
          ruleY([0]),
        ]
      : [
          lineY(rows.value, { ...channels, points: true, strokeWidth: 2 }),
          crosshair({ x: true, y: false }),
        ]

  return defineChart({
    color: { scale: colorScale },
    focus: 'group-x',
    marks,
    maxFocusDistance: Infinity,
    scales: {
      x: {
        axis: {},
        scale:
          props.type === 'bar' ? () => scaleBand().padding(0.2) : () => scalePoint().padding(0),
      },
      y: {
        axis: {
          ticks: {
            format: formatCount,
            values: ticks,
          },
        },
        grid: true,
        scale: scaleLinear().domain([0, top]),
      },
    },
    svgAnimation: true,
  })
})
const overlayBackground = computed(() =>
  props.surface === 'plain'
    ? 'var(--ui-bg)'
    : 'color-mix(in oklab, var(--ui-bg-elevated) 50%, var(--ui-bg))',
)
const thumbWidth = computed(() =>
  scrollWidth.value
    ? Math.max(12, Math.min(100, (clientWidth.value / scrollWidth.value) * 100))
    : 0,
)
const thumbLeft = computed(() => {
  const maxScroll = scrollWidth.value - clientWidth.value

  return maxScroll > 0 ? (scrollLeft.value / maxScroll) * (100 - thumbWidth.value) : 0
})

onMounted(() => {
  updateScrollState()
  resizeObserver.value = new ResizeObserver(() => {
    updateScrollState()
    syncAxisOverlay()
  })

  if (root.value) resizeObserver.value.observe(root.value)
  if (scrollContainer.value) resizeObserver.value.observe(scrollContainer.value)

  requestAnimationFrame(syncAxisOverlay)
})

onBeforeUnmount(() => {
  resizeObserver.value?.disconnect()
})

watch(
  () => [props.data, props.height, props.type],
  async () => {
    await nextTick()
    updateScrollState()
    syncAxisOverlay()
  },
)

function clamp(value: number, max: number): number {
  return Math.min(max, Math.max(0, value))
}

function formatCount(value: number): string {
  return numberFormatter.format(value)
}

function getSvg(): SVGSVGElement | undefined {
  return root.value?.querySelector<SVGSVGElement>('svg.ts-chart') ?? undefined
}

function onThumbPointerDown(event: PointerEvent): void {
  const container = scrollContainer.value
  const track = trackRef.value

  if (!container || !track || event.button !== 0) return

  event.preventDefault()
  dragState.value = {
    pointerId: event.pointerId,
    startScrollLeft: container.scrollLeft,
    startX: event.clientX,
  }
  track.setPointerCapture(event.pointerId)
}

function onTrackLostPointerCapture(): void {
  dragState.value = undefined
}

function onTrackPointerDown(event: PointerEvent): void {
  if (event.button === 0) scrollToTrackPosition(event.clientX)
}

function onTrackPointerMove(event: PointerEvent): void {
  const state = dragState.value
  const container = scrollContainer.value
  const track = trackRef.value

  if (!state || !container || !track || state.pointerId !== event.pointerId) return

  const maxScroll = container.scrollWidth - container.clientWidth
  const availableTrack = track.clientWidth * (1 - thumbWidth.value / 100)

  if (availableTrack <= 0 || maxScroll <= 0) return

  const delta = ((event.clientX - state.startX) / availableTrack) * maxScroll

  container.scrollLeft = clamp(state.startScrollLeft + delta, maxScroll)
  updateScrollState()
}

function onTrackPointerUp(event: PointerEvent): void {
  const state = dragState.value

  if (!state || state.pointerId !== event.pointerId) return

  const track = trackRef.value

  if (track?.hasPointerCapture(event.pointerId)) {
    track.releasePointerCapture(event.pointerId)
  }

  dragState.value = undefined
}

function scrollChart(direction: -1 | 1): void {
  const container = scrollContainer.value

  if (!container) return

  const amount = Math.max(160, Math.round(container.clientWidth * 0.75))

  container.scrollBy({ behavior: 'smooth', left: direction * amount })
}

function scrollToTrackPosition(clientX: number): void {
  const container = scrollContainer.value
  const track = trackRef.value

  if (!container || !track) return

  const rect = track.getBoundingClientRect()
  const ratio = clamp((clientX - rect.left) / rect.width, 1)
  const maxScroll = container.scrollWidth - container.clientWidth

  container.scrollLeft = ratio * maxScroll
  updateScrollState()
}

// UChart scrolls the whole SVG, so clone its Y axis into a fixed overlay to keep ticks visible.
function syncAxisOverlay(): void {
  const svg = getSvg()
  const overlay = axisOverlayRef.value

  if (!svg || !overlay) {
    axisWidth.value = 0
    return
  }

  const firstGridLine = svg.querySelector<SVGLineElement>(':scope g[data-ts-key="grid"] line')
  const plotLeft = Number(firstGridLine?.getAttribute('x1') ?? '')
  const width = Number.isFinite(plotLeft) && plotLeft > 0 ? Math.ceil(plotLeft) + 1 : 0

  axisWidth.value = width

  if (!width) {
    overlay.replaceChildren()
    return
  }

  const clone = svg.cloneNode(true) as SVGSVGElement

  clone.querySelector('g[data-ts-key="grid"]')?.remove()
  clone.querySelector('g[data-ts-key="marks"]')?.remove()

  const axes = clone.querySelector<SVGGElement>('g[data-ts-key="axes"]')

  if (axes) {
    for (const child of axes.querySelectorAll<SVGElement>(':scope > *')) {
      if (!(child.dataset.tsKey ?? '').startsWith('y-')) {
        child.remove()
      }
    }
  }

  clone.removeAttribute('aria-label')
  clone.removeAttribute('aria-roledescription')
  clone.removeAttribute('class')
  clone.removeAttribute('role')
  clone.removeAttribute('tabindex')
  clone.setAttribute('aria-hidden', 'true')
  clone.setAttribute('focusable', 'false')
  clone.setAttribute('height', String(props.height))
  clone.setAttribute('viewBox', `0 0 ${width} ${props.height}`)
  clone.setAttribute('width', String(width))
  clone.style.display = 'block'
  clone.style.height = `${props.height}px`
  clone.style.overflow = 'hidden'
  clone.style.width = `${width}px`

  overlay.replaceChildren(clone)
}

function updateScrollState(): void {
  const container = scrollContainer.value

  if (!container) {
    clientWidth.value = 0
    isScrollable.value = false
    scrollLeft.value = 0
    scrollWidth.value = 0
    return
  }

  clientWidth.value = container.clientWidth
  scrollLeft.value = container.scrollLeft
  scrollWidth.value = container.scrollWidth
  isScrollable.value = container.scrollWidth - container.clientWidth > 1
}

defineExpose({ getSvg })
</script>

<template>
  <div>
    <div class="relative">
      <div
        ref="scrollContainer"
        class="chart-scroll overflow-x-auto overscroll-x-contain"
        @scroll="updateScrollState"
      >
        <div ref="root" :style="{ minWidth: `${minWidth}px` }">
          <UChart
            aria-label="График переходов по дням"
            :categories="[{ color: 'primary', key: 'visits', label: 'Переходы' }]"
            :data="props.data"
            :definition="definition"
            :format="formatCount"
            :height="props.height"
            index="date"
            :type="props.type"
          >
            <template #tooltip="{ rows: tooltipRows, title }">
              <p class="font-medium text-highlighted">{{ title }}</p>
              <div class="mt-1 flex items-center gap-2">
                <span
                  class="size-2 shrink-0 rounded-full"
                  :style="{ backgroundColor: tooltipRows[0]?.color ?? 'var(--ui-primary)' }"
                />
                <span class="text-muted">Переходы</span>
                <span class="ms-auto ps-4 tabular-nums">
                  {{ formatCount(Number(tooltipRows[0]?.value ?? 0)) }}
                </span>
              </div>
            </template>
          </UChart>
        </div>
      </div>

      <div
        v-show="isScrollable && axisWidth > 0 && scrollLeft > 1"
        ref="axisOverlayRef"
        aria-hidden="true"
        class="pointer-events-none absolute top-0 left-0 z-10 overflow-hidden text-xs text-muted select-none"
        :style="{
          backgroundColor: overlayBackground,
          height: `${props.height}px`,
          width: `${axisWidth}px`,
        }"
      />
    </div>

    <div
      v-if="isScrollable"
      ref="trackRef"
      aria-label="Прокрутка графика по горизонтали"
      aria-orientation="horizontal"
      :aria-valuemax="Math.max(0, scrollWidth - clientWidth)"
      aria-valuemin="0"
      :aria-valuenow="Math.round(scrollLeft)"
      class="relative mt-3 h-3 cursor-pointer touch-none rounded-full bg-accented select-none focus-visible:outline-3 focus-visible:outline-primary/25"
      role="scrollbar"
      tabindex="0"
      @keydown.left.prevent="scrollChart(-1)"
      @keydown.right.prevent="scrollChart(1)"
      @lostpointercapture="onTrackLostPointerCapture"
      @pointercancel="onTrackPointerUp"
      @pointerdown="onTrackPointerDown"
      @pointermove="onTrackPointerMove"
      @pointerup="onTrackPointerUp"
    >
      <div
        class="absolute inset-y-0.5 rounded-full bg-primary"
        :class="dragState ? 'cursor-grabbing bg-primary/80' : 'cursor-grab hover:bg-primary/85'"
        :style="{ left: `${thumbLeft}%`, width: `${thumbWidth}%` }"
        @pointerdown.stop="onThumbPointerDown"
      />
    </div>
  </div>
</template>

<style scoped>
/* Native scrollbars are hidden or overlay-only in some browsers, so render our own track. */
.chart-scroll {
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.chart-scroll::-webkit-scrollbar {
  display: none;
}
</style>
