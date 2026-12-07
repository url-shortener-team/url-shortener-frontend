<template>
  <section class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="space-y-2">
        <h1 class="text-3xl font-semibold tracking-tight text-highlighted">Ссылки</h1>
        <p class="text-muted">Здесь будут ваши сокращённые ссылки и статистика переходов.</p>
      </div>
      <UButton color="primary" icon="i-lucide-plus" disabled>Создать ссылку</UButton>
    </div>

    <UCard>
      <div class="flex flex-col items-center gap-4 py-8 text-center">
        <div
          class="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary"
        >
          <UIcon name="i-lucide-link-2" class="size-7" />
        </div>
        <div class="space-y-1">
          <h2 class="text-lg font-semibold text-highlighted">Пока нет ссылок</h2>
          <p class="max-w-md text-sm text-muted">
            После подключения API здесь появится список ссылок, а создать новую можно будет в один
            клик.
          </p>
        </div>
        <UButton to="/login" variant="soft" color="primary" icon="i-lucide-log-in"> Войти </UButton>
      </div>
    </UCard>

    <div class="grid gap-4 sm:grid-cols-3">
      <UCard>
        <div class="space-y-2">
          <UIcon name="i-lucide-link-2" class="size-5 text-primary" />
          <h2 class="font-semibold text-highlighted">Короткие ссылки</h2>
          <p class="text-sm text-muted">Создание ссылок с выбранным коротким кодом.</p>
        </div>
      </UCard>
      <UCard>
        <div class="space-y-2">
          <UIcon name="i-lucide-chart-no-axes-column-increasing" class="size-5 text-primary" />
          <h2 class="font-semibold text-highlighted">Аналитика</h2>
          <p class="text-sm text-muted">Переходы, устройства и источники трафика.</p>
        </div>
      </UCard>
      <UCard>
        <div class="space-y-2">
          <UIcon name="i-lucide-key-round" class="size-5 text-primary" />
          <h2 class="font-semibold text-highlighted">API Keys</h2>
          <p class="text-sm text-muted">Доступ к API для внешних интеграций.</p>
        </div>
      </UCard>
    </div>
  </section>
</template>
