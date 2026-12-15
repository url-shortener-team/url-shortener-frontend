<script setup lang="ts">
import type { AuthFormField, FormError, FormSubmitEvent } from '@nuxt/ui'

import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { type Credentials, getAuthErrorMessage, githubLoginPath } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'
import { getLoginRedirectTarget, validateLoginCredentials } from '@/utils/authForms'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const errorMessage = ref('')
const loading = ref(false)

const fields: AuthFormField[] = [
  {
    autocomplete: 'username',
    icon: 'i-lucide-user',
    label: 'Имя пользователя',
    name: 'username',
    placeholder: 'username',
    required: true,
    type: 'text',
  },
  {
    autocomplete: 'current-password',
    icon: 'i-lucide-lock',
    label: 'Пароль',
    name: 'password',
    placeholder: 'Введите пароль',
    required: true,
    type: 'password',
  },
]

const providers = [
  {
    block: true,
    color: 'neutral' as const,
    icon: 'i-lucide-github',
    label: 'Войти через GitHub',
    onClick: signInWithGithub,
    variant: 'subtle' as const,
  },
]

function getRedirectTarget(): string {
  return getLoginRedirectTarget(route.query.redirect)
}

async function onSubmit(event: FormSubmitEvent<Credentials>): Promise<void> {
  errorMessage.value = ''
  loading.value = true

  try {
    await auth.login({
      password: event.data.password,
      username: event.data.username.trim(),
    })
    await router.replace(getRedirectTarget())
  } catch (error) {
    errorMessage.value = getAuthErrorMessage(error, 'login')
  } finally {
    loading.value = false
  }
}

function signInWithGithub(): void {
  globalThis.location.assign(githubLoginPath)
}

function validate(state: Partial<Credentials>): FormError[] {
  errorMessage.value = ''

  return validateLoginCredentials(state)
}
</script>

<template>
  <UMain class="flex min-h-screen items-center justify-center bg-default px-4 py-10 text-default">
    <div class="w-full max-w-md">
      <UButton
        class="mb-4"
        color="neutral"
        icon="i-lucide-arrow-left"
        label="На главную"
        size="sm"
        to="/"
        variant="ghost"
      />

      <UPageCard variant="subtle">
        <UAuthForm
          :disabled="loading"
          :fields="fields"
          icon="i-lucide-log-in"
          :loading="loading"
          :providers="providers"
          separator="или"
          :submit="{ block: true, label: 'Войти' }"
          title="Вход"
          :validate="validate"
          @submit="onSubmit"
        >
          <template #description>
            Нет аккаунта?
            <ULink class="font-medium text-primary" to="/register">Зарегистрироваться</ULink>
          </template>

          <template #validation>
            <UAlert
              v-if="errorMessage"
              color="error"
              icon="i-lucide-circle-alert"
              :title="errorMessage"
              variant="subtle"
            />
          </template>
        </UAuthForm>
      </UPageCard>
    </div>
  </UMain>
</template>
