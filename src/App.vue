<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <UApp>
    <div class="flex min-h-screen flex-col bg-default text-default">
      <header class="sticky top-0 z-40 border-b border-default bg-default/80 backdrop-blur">
        <div
          class="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3"
        >
          <RouterLink
            to="/links"
            class="flex items-center gap-2 text-base font-semibold text-highlighted"
          >
            <span
              class="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary"
            >
              <UIcon name="i-lucide-link" class="size-5" />
            </span>
            <span>Сокращатель ссылок</span>
          </RouterLink>

          <nav class="flex flex-wrap items-center gap-1" aria-label="Основная навигация">
            <UButton to="/links" variant="ghost" color="neutral" size="sm" icon="i-lucide-links">
              Ссылки
            </UButton>
            <UButton
              to="/api-keys"
              variant="ghost"
              color="neutral"
              size="sm"
              icon="i-lucide-key-round"
            >
              API Keys
            </UButton>
            <UButton to="/login" variant="outline" color="neutral" size="sm" icon="i-lucide-log-in">
              Войти
            </UButton>
          </nav>
        </div>
      </header>

      <main class="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <RouterView />
      </main>

      <footer class="border-t border-default">
        <div
          class="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-sm text-muted"
        >
          <span>Учебный проект команды URL Shortener</span>
          <span>Vue 3 · Nuxt UI · Tailwind CSS</span>
        </div>
      </footer>
    </div>
  </UApp>
</template>
