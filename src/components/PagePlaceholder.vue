<script setup lang="ts">
defineProps<{
  title: string
  description: string
  icon: string
}>()
</script>

<template>
  <section class="mx-auto max-w-2xl space-y-6">
    <div class="space-y-2">
      <div class="flex flex-wrap items-center gap-2">
        <h1 class="text-3xl font-semibold tracking-tight text-highlighted">{{ title }}</h1>
        <span class="rounded-full bg-warning/10 px-2.5 py-1 text-xs font-medium text-warning">
          В разработке
        </span>
      </div>
      <p class="text-muted">{{ description }}</p>
    </div>

    <UCard>
      <div class="flex flex-col items-start gap-4">
        <div
          class="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary"
        >
          <UIcon :name="icon" class="size-6" />
        </div>
        <p class="text-sm text-muted">
          Раздел появится на следующем этапе. Сейчас здесь настроен каркас приложения.
        </p>
        <UButton to="/links" variant="soft" color="neutral" icon="i-lucide-arrow-left">
          К ссылкам
        </UButton>
      </div>
    </UCard>
  </section>
</template>
