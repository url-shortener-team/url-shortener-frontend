<script setup lang="ts">
import { ru } from '@nuxt/ui/locale'
import { RouterView } from 'vue-router'

const toaster = { max: 3, progress: false }
</script>

<template>
  <UApp :locale="ru" :toaster="toaster">
    <RouterView />
  </UApp>
</template>
