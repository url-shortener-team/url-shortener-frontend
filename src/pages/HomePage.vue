<script setup lang="ts">
import LinkShortenDemo from '@/components/LinkShortenDemo.vue'

const steps = [
  {
    description: 'Вставьте URL и получите короткий код.',
    icon: 'i-lucide-link-2',
    title: 'Создайте ссылку',
  },
  {
    description: 'TTL, лимит переходов и пароль.',
    icon: 'i-lucide-shield-check',
    title: 'Настройте доступ',
  },
  {
    description: 'Переходы за 7, 30 дней и всё время.',
    icon: 'i-lucide-chart-no-axes-column-increasing',
    title: 'Смотрите статистику',
  },
]
</script>

<template>
  <div class="landing relative min-h-screen bg-default text-default">
    <div class="landing-grid pointer-events-none absolute inset-0 z-0" aria-hidden="true"></div>

    <UHeader
      title="URL Shortener"
      to="/"
      :toggle="false"
      :ui="{ root: 'relative z-50 border-b border-default bg-default backdrop-blur-none' }"
    >
      <template #title>
        <UAvatar
          icon="i-lucide-link-2"
          size="md"
          color="primary"
          :ui="{ root: 'rounded-lg bg-primary shadow-sm', icon: 'text-white' }"
        />
        <span class="font-display">URL Shortener</span>
      </template>

      <template #right>
        <UButton
          to="/login"
          variant="ghost"
          color="neutral"
          size="sm"
          icon="i-lucide-log-in"
          aria-label="Войти"
          class="sm:hidden"
        />
        <UButton
          to="/login"
          variant="ghost"
          color="neutral"
          size="sm"
          class="hidden sm:inline-flex"
        >
          Войти
        </UButton>
        <UButton to="/register" color="primary" size="sm" class="hidden sm:inline-flex">
          Создать аккаунт
        </UButton>
      </template>
    </UHeader>

    <UPageHero
      as="main"
      description="Сокращайте ссылки, настраивайте доступ и смотрите статистику переходов в одном месте."
      :ui="{
        container: 'gap-0 py-12 sm:py-16 lg:py-20',
        title: 'font-display text-5xl font-semibold leading-[1.02] sm:text-6xl',
        description: 'mx-auto mt-5 max-w-xl text-lg',
        body: 'mt-8',
      }"
    >
      <template #title>
        Короче.<br />
        <span class="text-primary">Удобнее.</span> Быстрее.
      </template>

      <template #body>
        <LinkShortenDemo />

        <UPageGrid class="mx-auto mt-12 max-w-4xl gap-4 sm:grid-cols-1 md:grid-cols-3">
          <UPageCard
            v-for="(step, index) in steps"
            :key="step.title"
            :title="step.title"
            :description="step.description"
            variant="subtle"
            :ui="{
              wrapper: 'w-full text-center',
              header: 'w-full',
              body: 'w-full text-center',
              title: 'text-center',
              description: 'text-center',
            }"
          >
            <template #header>
              <div class="flex w-full items-center justify-between">
                <UIcon :name="step.icon" class="size-5 text-primary" />
                <span class="font-mono text-xs text-primary">
                  {{ index + 1 }}
                </span>
              </div>
            </template>
          </UPageCard>
        </UPageGrid>
      </template>
    </UPageHero>
  </div>
</template>

<style scoped>
.landing-grid {
  background-image:
    linear-gradient(to right, rgb(226 232 240 / 0.65) 1px, transparent 1px),
    linear-gradient(to bottom, rgb(226 232 240 / 0.65) 1px, transparent 1px);
  background-size: 64px 64px;
  mask-image: linear-gradient(to bottom, black, transparent 72%);
}
</style>
