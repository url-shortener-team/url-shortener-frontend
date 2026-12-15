<script setup lang="ts">
import type { FormError, FormSubmitEvent, SelectItem } from '@nuxt/ui'

import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { reactive, ref } from 'vue'

import { createLink, getCreateLinkErrorMessage } from '@/api/links'
import {
  buildCreateLinkPayload,
  createInitialLinkForm,
  type CreateLinkFormState,
  validateCreateLinkForm,
  validateCreateLinkPassword,
} from '@/utils/createLink'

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

const form = reactive<CreateLinkFormState>(createInitialLinkForm())

const { isPending: isCreating, mutateAsync } = useMutation({
  mutationFn: createLink,
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['links'] })
  },
})

async function onSubmit(event: FormSubmitEvent<CreateLinkFormState>): Promise<void> {
  const isPasswordValid = await passwordFormRef.value?.validate()

  if (isPasswordValid === false) return

  errorMessage.value = ''

  try {
    const createdLink = await mutateAsync(buildCreateLinkPayload(event.data))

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

function validate(state: Partial<CreateLinkFormState>): FormError[] {
  errorMessage.value = ''

  return validateCreateLinkForm(state)
}

function validatePassword(state: Partial<CreateLinkFormState>): FormError[] {
  return validateCreateLinkPassword(state)
}
</script>

<template>
  <UCard class="w-full" variant="subtle">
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
