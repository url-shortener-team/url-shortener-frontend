<script setup lang="ts">
import type { AuthFormField, FormError, FormSubmitEvent } from '@nuxt/ui'

import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { type Credentials, getAuthErrorMessage } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'
import { validateRegisterCredentials } from '@/utils/authForms'

const auth = useAuthStore()
const router = useRouter()
const errorMessage = ref('')
const loading = ref(false)

const fields: AuthFormField[] = [
  {
    autocomplete: 'username',
    help: '3–64 символа: латинские буквы, цифры, «_» или «-».',
    icon: 'i-lucide-user',
    label: 'Имя пользователя',
    name: 'username',
    placeholder: 'username',
    required: true,
    type: 'text',
  },
  {
    autocomplete: 'new-password',
    help: 'От 15 до 128 символов.',
    icon: 'i-lucide-lock',
    label: 'Пароль',
    name: 'password',
    placeholder: 'Придумайте пароль',
    required: true,
    type: 'password',
  },
]

async function onSubmit(event: FormSubmitEvent<Credentials>): Promise<void> {
  errorMessage.value = ''
  loading.value = true

  try {
    await auth.register({
      password: event.data.password,
      username: event.data.username.trim(),
    })
    await router.replace('/links')
  } catch (error) {
    errorMessage.value = getAuthErrorMessage(error, 'register')
  } finally {
    loading.value = false
  }
}

function validate(state: Partial<Credentials>): FormError[] {
  errorMessage.value = ''

  return validateRegisterCredentials(state)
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
          icon="i-lucide-user-plus"
          :loading="loading"
          :submit="{ block: true, label: 'Создать аккаунт' }"
          title="Регистрация"
          :validate="validate"
          @submit="onSubmit"
        >
          <template #description>
            Уже есть аккаунт?
            <ULink class="font-medium text-primary" to="/login">Войти</ULink>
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
