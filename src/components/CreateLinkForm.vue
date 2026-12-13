<script setup lang="ts">
import type { FormError, FormSubmitEvent, SelectItem } from '@nuxt/ui'

import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { reactive, ref } from 'vue'

import { createLink, type CreateLinkPayload, getCreateLinkErrorMessage } from '@/api/links'

interface CreateLinkForm {
  expires_at: string
  expiry_mode: 'date' | 'none' | 'ttl'
  max_uses: string
  original_url: string
  password: string
  short_code: string
  title: string
  ttl_seconds: string
}

const emit = defineEmits<{
  created: []
}>()

const queryClient = useQueryClient()
const toast = useToast()
const errorMessage = ref('')
const createFormRef = ref<{ submit: () => Promise<void> }>()
const passwordFormRef = ref<{ validate: () => Promise<boolean> }>()

const expiryOptions: SelectItem[] = [
  { label: 'Без ограничения', value: 'none' },
  { label: 'Время жизни', value: 'ttl' },
  { label: 'Дата и время', value: 'date' },
]

function getInitialForm(): CreateLinkForm {
  return {
    expires_at: '',
    expiry_mode: 'none',
    max_uses: '',
    original_url: '',
    password: '',
    short_code: '',
    title: '',
    ttl_seconds: '',
  }
}

const form = reactive<CreateLinkForm>(getInitialForm())

const { isPending: isCreating, mutateAsync } = useMutation({
  mutationFn: createLink,
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['links'] })
  },
})

async function onSubmit(event: FormSubmitEvent<CreateLinkForm>): Promise<void> {
  const isPasswordValid = await passwordFormRef.value?.validate()

  if (isPasswordValid === false) return

  errorMessage.value = ''

  try {
    const createdLink = await mutateAsync(toPayload(event.data))

    toast.add({
      color: 'success',
      description: createdLink.short_url,
      title: 'Ссылка создана',
    })
    emit('created')
  } catch (error) {
    errorMessage.value = getCreateLinkErrorMessage(error)
  }
}

async function submitCreateForm(): Promise<void> {
  await createFormRef.value?.submit()
}

function toPayload(state: CreateLinkForm): CreateLinkPayload {
  const payload: CreateLinkPayload = {
    original_url: state.original_url.trim(),
  }

  if (state.title.trim()) {
    payload.title = state.title.trim()
  }

  if (state.short_code.trim()) {
    payload.short_code = state.short_code.trim()
  }

  if (state.expiry_mode === 'ttl') {
    payload.ttl_seconds = Number(state.ttl_seconds)
  } else if (state.expiry_mode === 'date') {
    payload.expires_at = new Date(state.expires_at).toISOString()
  }

  if (state.max_uses !== undefined && state.max_uses !== '') {
    payload.max_uses = Number(state.max_uses)
  }

  if (state.password) {
    payload.password = state.password
  }

  return payload
}

function validate(state: Partial<CreateLinkForm>): FormError[] {
  errorMessage.value = ''

  const errors: FormError[] = []
  const originalUrl = state.original_url?.trim() ?? ''

  if (originalUrl) {
    try {
      const parsed = new URL(originalUrl)

      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.push({
          message: 'URL должен начинаться с http:// или https://.',
          name: 'original_url',
        })
      }
    } catch {
      errors.push({ message: 'Введите корректный URL.', name: 'original_url' })
    }
  } else {
    errors.push({ message: 'Введите URL.', name: 'original_url' })
  }

  const shortCode = state.short_code?.trim() ?? ''

  if (shortCode && !/^[A-Za-z0-9]{3,32}$/.test(shortCode)) {
    errors.push({
      message: 'Короткий код: 3–32 латинские буквы или цифры.',
      name: 'short_code',
    })
  }

  if (state.expiry_mode === 'ttl') {
    const ttl = Number(state.ttl_seconds)

    if (
      state.ttl_seconds === undefined ||
      state.ttl_seconds === '' ||
      !Number.isSafeInteger(ttl) ||
      ttl <= 0
    ) {
      errors.push({ message: 'Укажите положительное число секунд.', name: 'ttl_seconds' })
    }
  } else if (state.expiry_mode === 'date') {
    const expiresAt = state.expires_at?.trim() ?? ''
    const timestamp = expiresAt ? Date.parse(expiresAt) : NaN

    if (!expiresAt || Number.isNaN(timestamp)) {
      errors.push({ message: 'Укажите дату и время.', name: 'expires_at' })
    } else if (timestamp <= Date.now()) {
      errors.push({ message: 'Дата должна быть в будущем.', name: 'expires_at' })
    }
  }

  if (state.max_uses !== undefined && state.max_uses !== '') {
    const maxUses = Number(state.max_uses)

    if (!Number.isSafeInteger(maxUses) || maxUses <= 0) {
      errors.push({ message: 'Укажите положительное целое число.', name: 'max_uses' })
    }
  }

  return errors
}

function validatePassword(state: Partial<CreateLinkForm>): FormError[] {
  return state.password && state.password.length > 256
    ? [{ message: 'Пароль должен содержать не больше 256 символов.', name: 'password' }]
    : []
}
</script>

<template>
  <UCard class="max-w-2xl" variant="subtle">
    <div>
      <UForm
        id="create-link-form"
        ref="createFormRef"
        autocomplete="off"
        class="space-y-4"
        :disabled="isCreating"
        :state="form"
        :validate="validate"
        @submit="onSubmit"
      >
        <UFormField label="Оригинальный URL" name="original_url" required>
          <UInput
            v-model="form.original_url"
            autocomplete="url"
            icon="i-lucide-link"
            placeholder="https://example.com/page"
            type="url"
          />
        </UFormField>

        <UFormField label="Название" name="title">
          <UInput v-model="form.title" autocomplete="off" placeholder="Например, «Документация»" />
        </UFormField>

        <UFormField name="short_code">
          <template #label>
            <span class="inline-flex items-center gap-1">
              Короткий код
              <FieldHint
                label="Подсказка по короткому коду"
                text="3–32 латинские буквы или цифры. Если оставить пустым, код будет случайным."
              />
            </span>
          </template>

          <UInput
            v-model="form.short_code"
            aria-label="Короткий код"
            autocomplete="off"
            placeholder="my-link"
          />
        </UFormField>

        <UFormField label="Срок действия" name="expiry_mode">
          <USelect v-model="form.expiry_mode" :items="expiryOptions" />
        </UFormField>

        <UFormField v-if="form.expiry_mode === 'ttl'" name="ttl_seconds">
          <template #label>
            <span class="inline-flex items-center gap-1">
              Время жизни, секунды
              <FieldHint
                label="Подсказка по времени жизни"
                text="Сколько секунд ссылка будет доступна."
              />
            </span>
          </template>

          <UInput
            v-model="form.ttl_seconds"
            aria-label="Время жизни, секунды"
            autocomplete="off"
            min="1"
            name="ttl_seconds"
            placeholder="3600"
            type="number"
          />
        </UFormField>

        <UFormField v-if="form.expiry_mode === 'date'" label="Истекает" name="expires_at">
          <UInput v-model="form.expires_at" autocomplete="off" type="datetime-local" />
        </UFormField>

        <UFormField name="max_uses">
          <template #label>
            <span class="inline-flex items-center gap-1">
              Максимум переходов
              <FieldHint
                label="Подсказка по лимиту переходов"
                text="Необязательно. После достижения лимита ссылка перестанет работать."
              />
            </span>
          </template>

          <UInput
            v-model="form.max_uses"
            aria-label="Максимум переходов"
            autocomplete="off"
            min="1"
            name="max_uses"
            placeholder="Без ограничения"
            type="number"
          />
        </UFormField>
      </UForm>

      <!-- Keep the password in its own form so password managers do not treat link fields as credentials. -->
      <UForm
        ref="passwordFormRef"
        autocomplete="off"
        class="mt-4 space-y-4"
        :disabled="isCreating"
        :state="form"
        :validate="validatePassword"
        @submit="submitCreateForm"
      >
        <UFormField name="password">
          <template #label>
            <span class="inline-flex items-center gap-1">
              Пароль
              <FieldHint
                label="Подсказка по паролю"
                text="Необязательно. Пароль потребуется при переходе по ссылке."
              />
            </span>
          </template>

          <UInput
            v-model="form.password"
            aria-label="Пароль"
            autocomplete="new-password"
            name="password"
            placeholder="Без пароля"
            type="password"
          />
        </UFormField>
      </UForm>

      <UAlert
        v-if="errorMessage"
        class="mt-4"
        color="error"
        icon="i-lucide-circle-alert"
        :title="errorMessage"
        variant="subtle"
      />
    </div>

    <div class="mt-6 flex flex-wrap justify-end gap-2">
      <UButton color="primary" form="create-link-form" :loading="isCreating" type="submit">
        Создать ссылку
      </UButton>
    </div>
  </UCard>
</template>
