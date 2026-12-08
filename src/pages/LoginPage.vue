<template>
  <UMain class="flex min-h-screen items-center justify-center bg-default px-4 text-default">
    <UEmpty
      :actions="[
        {
          color: 'primary',
          icon: 'i-lucide-arrow-left',
          label: 'На главную',
          to: '/',
        },
      ]"
      icon="i-lucide-log-in"
      title="Вход"
      variant="naked"
    />
  </UMain>
</template>
