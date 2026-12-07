<script setup lang="ts">
import PagePlaceholder from '@/components/PagePlaceholder.vue'

const props = defineProps<{
  id: string
}>()
</script>

<template>
  <PagePlaceholder
    title="Аналитика ссылки"
    :description="`Статистика переходов для ссылки ${props.id}.`"
    icon="i-lucide-chart-no-axes-column-increasing"
  />
</template>
