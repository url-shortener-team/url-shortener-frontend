<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  label: string
  text: string
}>()

const isOpen = ref(false)

function openOnClick(): void {
  isOpen.value = true
}
</script>

<template>
  <UTooltip v-model:open="isOpen" :text="props.text">
    <UButton
      :aria-label="props.label"
      color="neutral"
      icon="i-lucide-info"
      size="xs"
      square
      type="button"
      variant="ghost"
      @click.stop="openOnClick"
    />
  </UTooltip>
</template>
