<script setup lang="ts">
import type { DropdownMenuItem, NavigationMenuItem } from '@nuxt/ui'

import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const navItems = computed<NavigationMenuItem[]>(() => [
  {
    active: route.path === '/links' || route.path.startsWith('/links/'),
    icon: 'i-lucide-link-2',
    label: 'Ссылки',
    to: '/links',
  },
  {
    active: route.path === '/api-keys',
    icon: 'i-lucide-key-round',
    label: 'API Keys',
    to: '/api-keys',
  },
])

const userMenuItems = computed<DropdownMenuItem[][]>(() => [
  [
    {
      label: auth.user?.username ?? 'Пользователь',
      type: 'label',
    },
  ],
  [
    {
      icon: 'i-lucide-log-out',
      label: 'Выйти',
      onSelect: logout,
    },
  ],
])

async function logout(): Promise<void> {
  await auth.logout()
  await router.replace({ name: 'home' })
}
</script>

<template>
  <UHeader
    mode="slideover"
    to="/links"
    :menu="{ side: 'right' }"
    :ui="{
      content: 'lg:hidden w-64 max-w-[calc(100vw-2rem)]',
      root: 'relative z-50 border-b border-default bg-default backdrop-blur-none',
    }"
  >
    <template #title>
      <UAvatar
        color="primary"
        icon="i-lucide-link-2"
        size="md"
        :ui="{ root: 'rounded-lg bg-primary shadow-sm', icon: 'text-white' }"
      />
      <span class="font-display">URL Shortener</span>
    </template>

    <UNavigationMenu class="hidden lg:flex" :items="navItems" />

    <template #right>
      <UDropdownMenu :content="{ align: 'end' }" :items="userMenuItems">
        <UButton class="gap-2" color="neutral" variant="ghost">
          <UAvatar icon="i-lucide-user" size="sm" />
          <span class="hidden max-w-40 truncate sm:inline">{{ auth.user?.username }}</span>
          <UIcon class="size-4 text-muted" name="i-lucide-chevron-down" />
        </UButton>
      </UDropdownMenu>
    </template>

    <template #content="{ close }">
      <div class="flex h-full flex-col">
        <div class="flex h-14 shrink-0 items-center px-3">
          <UButton
            aria-label="Закрыть меню"
            color="neutral"
            icon="i-lucide-x"
            size="sm"
            square
            variant="ghost"
            @click="close"
          />
        </div>

        <div class="flex-1 overflow-y-auto p-4">
          <UNavigationMenu :items="navItems" orientation="vertical" />
        </div>
      </div>
    </template>
  </UHeader>
</template>
