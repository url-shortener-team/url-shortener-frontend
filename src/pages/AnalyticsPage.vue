<script setup lang="ts">
import type { ChartData, DropdownMenuItem, TabsItem } from '@nuxt/ui'

import { useQuery } from '@tanstack/vue-query'
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'

import { type AnalyticsPeriod, getAnalyticsErrorMessage, getLinkAnalytics } from '@/api/links'

type ChartType = 'bar' | 'line'

const route = useRoute()
const toast = useToast()

const chartType = ref<ChartType>('bar')
const fullscreenChartHeight = ref(500)
const isFullscreenOpen = ref(false)
const pageChartRef = ref<{ getSvg: () => SVGSVGElement | undefined }>()
const period = ref<AnalyticsPeriod>('7d')

const periodItems: TabsItem[] = [
  { label: '7 дней', value: '7d' },
  { label: '30 дней', value: '30d' },
  { label: 'Всё время', value: 'all' },
]

const chartTypeItems: TabsItem[] = [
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

const linkId = computed(() => {
  const id = route.params.id

  return Array.isArray(id) ? (id[0] ?? '') : (id ?? '')
})

const {
  data: analytics,
  error,
  isError,
  isFetching,
  isPending,
  refetch,
} = useQuery({
  queryFn: () => getLinkAnalytics(linkId.value, period.value),
  queryKey: computed(() => ['link-analytics', linkId.value, period.value]),
  retry: false,
})

const errorMessage = computed(() => (isError.value ? getAnalyticsErrorMessage(error.value) : ''))
const chartData = computed<ChartData[]>(() =>
  (analytics.value?.days ?? []).map((day) => ({
    date: formatDay(day.date, period.value === 'all'),
    visits: day.count,
  })),
)

const downloadItems: DropdownMenuItem[] = [
  {
    icon: 'i-lucide-image-down',
    label: 'Скачать PNG',
    onSelect: () => {
      void downloadChart('png')
    },
  },
  {
    icon: 'i-lucide-file-code',
    label: 'Скачать SVG',
    onSelect: () => {
      void downloadChart('svg')
    },
  },
  {
    icon: 'i-lucide-file-text',
    label: 'Скачать CSV',
    onSelect: () => downloadCsv(),
  },
]

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.download = filename
  link.href = url
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

async function downloadChart(format: 'png' | 'svg'): Promise<void> {
  const svg = getChartSvg()

  if (!svg) return

  try {
    const filename = `analytics-${period.value}-${chartType.value}.${format}`

    if (format === 'svg') {
      const blob = new Blob([serializeChartSvg(svg)], {
        type: 'image/svg+xml;charset=utf-8',
      })

      downloadBlob(blob, filename)
    } else {
      downloadBlob(await renderPng(svg), filename)
    }

    toast.add({
      color: 'success',
      title: 'График скачан',
    })
  } catch {
    toast.add({
      color: 'error',
      title: 'Не удалось скачать график',
    })
  }
}

function downloadCsv(): void {
  const data = analytics.value

  if (!data) return

  const rows = [['Дата', 'Переходы'], ...data.days.map((day) => [day.date, String(day.count)])]
  const csv = `\u{FEFF}${rows.map((row) => row.join(';')).join('\r\n')}`

  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `analytics-${period.value}.csv`)
  toast.add({
    color: 'success',
    title: 'Данные скачаны',
  })
}

function formatCount(value: number): string {
  return numberFormatter.format(value)
}

function formatDay(value: string, hasYear: boolean): string {
  const [year, month, day] = value.split('-').map(Number)

  if (!year || !month || !day) return value

  const date = new Date(year, month - 1, day)

  return hasYear ? dayWithYearFormatter.format(date) : dayFormatter.format(date)
}

function getChartSvg(): SVGSVGElement | undefined {
  return pageChartRef.value?.getSvg()
}

function getSvgDimensions(svg: SVGSVGElement): { height: number; width: number } {
  const viewBox = svg.viewBox.baseVal

  return {
    height: Math.max(1, Math.round(viewBox.height || svg.clientHeight)),
    width: Math.max(1, Math.round(viewBox.width || svg.clientWidth)),
  }
}

function openFullscreen(): void {
  fullscreenChartHeight.value = Math.min(720, Math.max(300, globalThis.innerHeight - 240))
  isFullscreenOpen.value = true
}

async function renderPng(svg: SVGSVGElement): Promise<Blob> {
  const { height, width } = getSvgDimensions(svg)
  const serialized = serializeChartSvg(svg)
  const svgUrl = URL.createObjectURL(
    new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' }),
  )

  try {
    const image = new Image()

    await new Promise<void>((resolve, reject) => {
      image.addEventListener('load', () => resolve(), { once: true })
      image.addEventListener('error', () => reject(new Error('Не удалось отрисовать график')), {
        once: true,
      })
      image.src = svgUrl
    })

    const scale = 2
    const canvas = document.createElement('canvas')

    canvas.width = width * scale
    canvas.height = height * scale

    const context = canvas.getContext('2d')

    if (!context) throw new Error('Canvas недоступен')

    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Не удалось создать PNG'))
      }, 'image/png')
    })
  } finally {
    URL.revokeObjectURL(svgUrl)
  }
}

function serializeChartSvg(svg: SVGSVGElement): string {
  const clone = svg.cloneNode(true) as SVGSVGElement
  const sourceElements = [svg, ...svg.querySelectorAll<SVGElement>('*')]
  const targetElements = [clone, ...clone.querySelectorAll<SVGElement>('*')]
  const styleProperties = [
    'dominant-baseline',
    'fill',
    'fill-opacity',
    'font-family',
    'font-size',
    'font-weight',
    'opacity',
    'stroke',
    'stroke-dasharray',
    'stroke-linecap',
    'stroke-linejoin',
    'stroke-opacity',
    'stroke-width',
    'text-anchor',
  ]

  for (const [index, source] of sourceElements.entries()) {
    const target = targetElements[index]

    if (!target) continue

    const computedStyle = globalThis.getComputedStyle(source)

    for (const property of styleProperties) {
      const value = computedStyle.getPropertyValue(property)

      if (value) target.style.setProperty(property, value)
    }
  }

  const { height, width } = getSvgDimensions(svg)

  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('height', String(height))
  clone.setAttribute('width', String(width))

  const background = document.createElementNS('http://www.w3.org/2000/svg', 'rect')

  background.setAttribute('fill', '#ffffff')
  background.setAttribute('height', '100%')
  background.setAttribute('width', '100%')
  clone.insertBefore(background, clone.firstChild)

  return new XMLSerializer().serializeToString(clone)
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-default text-default">
    <AppHeader />

    <UMain class="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl font-semibold">Аналитика ссылки</h1>
          <p class="mt-1 text-sm text-muted">Статистика переходов по дням за выбранный период.</p>
        </div>

        <div class="flex items-center gap-2">
          <UButton
            color="neutral"
            icon="i-lucide-arrow-left"
            label="К ссылкам"
            size="sm"
            to="/links"
            variant="outline"
          />
          <UButton
            aria-label="Обновить аналитику"
            color="neutral"
            icon="i-lucide-refresh-cw"
            :loading="isFetching"
            size="sm"
            square
            variant="ghost"
            @click="refetch()"
          />
        </div>
      </div>

      <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
        <UTabs
          v-model="period"
          class="w-full sm:w-fit"
          :content="false"
          :items="periodItems"
          size="sm"
        />

        <div v-if="analytics && analytics.total_visits > 0">
          <UTabs
            v-model="chartType"
            class="w-full sm:w-fit"
            :content="false"
            :items="chartTypeItems"
            size="sm"
          />
        </div>
      </div>

      <div v-if="isPending" class="space-y-4">
        <UCard variant="subtle">
          <div class="space-y-3">
            <USkeleton class="h-4 w-40" />
            <USkeleton class="h-9 w-28" />
          </div>
        </UCard>
        <UCard variant="subtle">
          <div class="space-y-4">
            <USkeleton class="h-4 w-48" />
            <USkeleton class="h-[300px] w-full" />
          </div>
        </UCard>
      </div>

      <UAlert
        v-else-if="isError"
        color="error"
        :description="errorMessage"
        icon="i-lucide-circle-alert"
        title="Не удалось загрузить аналитику"
        variant="subtle"
        :actions="[
          {
            color: 'neutral',
            icon: 'i-lucide-refresh-cw',
            label: 'Повторить',
            onClick: () => refetch(),
            variant: 'outline',
          },
        ]"
      />

      <div v-else-if="analytics" class="space-y-4">
        <UCard variant="subtle">
          <p class="text-sm text-muted">Всего переходов</p>
          <p class="mt-1 font-display text-3xl font-semibold">
            {{ formatCount(analytics.total_visits) }}
          </p>
        </UCard>

        <UCard variant="subtle">
          <template v-if="analytics.total_visits === 0">
            <UEmpty
              description="За выбранный период переходов по ссылке нет."
              icon="i-lucide-chart-no-axes-column-increasing"
              title="Переходов пока нет"
              variant="naked"
            />
          </template>

          <template v-else>
            <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 class="font-display text-lg font-semibold">Переходы по дням</h2>
                <p class="mt-1 text-sm text-muted">Дни без переходов показаны со значением 0.</p>
              </div>

              <div class="flex items-center gap-1">
                <UDropdownMenu :content="{ align: 'end' }" :items="downloadItems">
                  <UButton
                    aria-label="Скачать график"
                    color="neutral"
                    icon="i-lucide-download"
                    size="sm"
                    square
                    variant="ghost"
                  />
                </UDropdownMenu>
                <UButton
                  aria-label="Развернуть график"
                  color="neutral"
                  icon="i-lucide-maximize-2"
                  size="sm"
                  square
                  variant="ghost"
                  @click="openFullscreen"
                />
              </div>
            </div>

            <AnalyticsChart ref="pageChartRef" :data="chartData" :height="300" :type="chartType" />
          </template>
        </UCard>
      </div>
    </UMain>

    <UModal
      v-model:open="isFullscreenOpen"
      description="Дни без переходов показаны со значением 0."
      fullscreen
      title="Переходы по дням"
    >
      <template #body>
        <AnalyticsChart
          v-if="analytics && analytics.total_visits > 0"
          :data="chartData"
          :height="fullscreenChartHeight"
          surface="plain"
          :type="chartType"
        />
      </template>
    </UModal>
  </div>
</template>
