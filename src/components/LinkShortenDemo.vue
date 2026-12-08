<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const longText = 'example.com/articles/kak-sozdat-korotkuyu-ssylku'
const shortText = 'example.com/aB3xK'
const longChars = [...longText]
const shortChars = [...shortText]
const holdTicks = 30

function useLinkDemo() {
  const visibleLong = ref(longChars.length)
  const visibleShort = ref(0)

  type Phase = 'build' | 'hide' | 'hold' | 'longHold' | 'pause'

  let phase: Phase = 'longHold'
  let phaseTicks = 0
  let timer: ReturnType<typeof globalThis.setInterval> | undefined

  function resetDemo(): void {
    visibleLong.value = longChars.length
    visibleShort.value = 0
    phase = 'longHold'
    phaseTicks = 0
  }

  function tick(): void {
    if (phase === 'longHold') {
      phaseTicks += 1

      if (phaseTicks >= holdTicks) {
        phase = 'hide'
        phaseTicks = 0
      }

      return
    }

    if (phase === 'hide') {
      if (visibleLong.value > 0) {
        visibleLong.value -= 1
        return
      }

      phase = 'pause'
      phaseTicks = 0
      return
    }

    if (phase === 'pause') {
      phaseTicks += 1

      if (phaseTicks >= 16) {
        phase = 'build'
        phaseTicks = 0
      }

      return
    }

    if (phase === 'build') {
      if (visibleShort.value < shortChars.length) {
        visibleShort.value += 1
        return
      }

      phase = 'hold'
      phaseTicks = 0
      return
    }

    phaseTicks += 1

    if (phaseTicks >= holdTicks) {
      resetDemo()
    }
  }

  onMounted(() => {
    if (globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      visibleLong.value = 0
      visibleShort.value = shortChars.length
      return
    }

    timer = globalThis.setInterval(tick, 60)
  })

  onBeforeUnmount(() => {
    if (timer !== undefined) {
      globalThis.clearInterval(timer)
    }
  })

  return { visibleLong, visibleShort }
}

const { visibleLong, visibleShort } = useLinkDemo()
</script>

<template>
  <div
    class="relative mx-auto h-7 w-full max-w-lg overflow-hidden text-[clamp(9px,2.8vw,14px)]"
    aria-hidden="true"
  >
    <span
      class="absolute inset-0 flex items-center justify-center whitespace-pre text-center font-mono text-muted/70"
    >
      <span
        v-for="(char, index) in longChars"
        :key="`long-${index}`"
        class="link-char"
        :class="{ 'link-char--hidden': index >= visibleLong }"
      >
        {{ char }}
      </span>
    </span>
    <span
      class="absolute inset-0 flex items-center justify-center whitespace-pre text-center font-mono font-medium text-primary"
    >
      <span
        v-for="(char, index) in shortChars"
        :key="`short-${index}`"
        class="link-char"
        :class="{ 'link-char--hidden': index >= visibleShort }"
      >
        {{ char }}
      </span>
    </span>
  </div>
</template>

<style scoped>
.link-char {
  display: inline-block;
  transition:
    opacity 260ms ease,
    transform 260ms ease;
}

.link-char--hidden {
  opacity: 0;
  transform: translateY(8px);
}
</style>
