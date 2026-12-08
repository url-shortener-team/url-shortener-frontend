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
      icon="i-lucide-user-plus"
      title="Регистрация"
      variant="naked"
    />
  </UMain>
</template>
