<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { getAuthErrorMessage, getOAuthErrorMessage } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const errorMessage = ref('')
const loading = ref(true)

function getOAuthError(): string | undefined {
  const value = route.query.oauth_error

  return typeof value === 'string' && value.length > 0 ? value : undefined
}

onMounted(async () => {
  const oauthError = getOAuthError()

  if (oauthError) {
    errorMessage.value = getOAuthErrorMessage(oauthError)
    loading.value = false
    return
  }

  try {
    await auth.completeOAuth()
    await router.replace('/links')
  } catch (error) {
    errorMessage.value = getAuthErrorMessage(error, 'oauth')
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <UMain class="flex min-h-screen items-center justify-center bg-default px-4 py-10 text-default">
    <UPageCard class="w-full max-w-md" variant="subtle">
      <div class="flex flex-col items-center gap-4 py-4 text-center">
        <UIcon
          :class="loading ? 'size-8 animate-spin text-primary' : 'size-8 text-error'"
          :name="loading ? 'i-lucide-loader-circle' : 'i-lucide-circle-alert'"
        />

        <h1 class="font-display text-xl font-semibold">
          {{ loading ? 'Завершаем вход…' : 'Не удалось войти' }}
        </h1>

        <p v-if="loading" class="text-sm text-muted">Проверяем сессию GitHub.</p>

        <UAlert
          v-if="errorMessage"
          color="error"
          icon="i-lucide-circle-alert"
          :title="errorMessage"
          variant="subtle"
        />

        <UButton v-if="errorMessage" color="primary" to="/login" variant="soft">
          Вернуться ко входу
        </UButton>
      </div>
    </UPageCard>
  </UMain>
</template>
