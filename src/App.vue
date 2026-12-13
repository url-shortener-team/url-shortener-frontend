<script setup lang="ts">
import { ru } from '@nuxt/ui/locale'
import { RouterView } from 'vue-router'
</script>

<template>
  <UApp :locale="ru">
    <RouterView />
  </UApp>
</template>
