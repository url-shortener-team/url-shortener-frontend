<script setup lang="ts">
import type { FormError, FormSubmitEvent } from '@nuxt/ui'

import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, reactive, ref, watch } from 'vue'

import {
  type ApiKeyItem,
  createApiKey,
  type CreatedApiKey,
  deleteApiKey,
  getApiKeyErrorMessage,
  getApiKeys,
} from '@/api/apiKeys'
import { ApiError } from '@/api/client'

interface CreateApiKeyForm {
  name: string
}

const queryClient = useQueryClient()
const toast = useToast()

const createError = ref('')
const createForm = reactive<CreateApiKeyForm>({ name: '' })
const createOpen = ref(false)
const createdKey = ref<CreatedApiKey>()
const deleteOpen = ref(false)
const deleteTarget = ref<ApiKeyItem>()

const { data, error, isError, isFetching, isPending, refetch } = useQuery({
  queryFn: getApiKeys,
  queryKey: ['api-keys'],
})

const keys = computed(() => data.value ?? [])
const errorMessage = computed(() => (isError.value ? getApiKeyErrorMessage(error.value) : ''))
const createTitle = computed(() => (createdKey.value ? 'API-ключ создан' : 'Новый API-ключ'))
const deleteDescription = computed(() =>
  deleteTarget.value
    ? `Ключ «${deleteTarget.value.name}» перестанет работать. Это действие нельзя отменить.`
    : '',
)

const { isPending: isCreating, mutateAsync: createKeyMutation } = useMutation({
  mutationFn: createApiKey,
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['api-keys'] })
  },
})

const { isPending: isDeleting, mutateAsync: deleteKeyMutation } = useMutation({
  mutationFn: deleteApiKey,
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['api-keys'] })
  },
})

watch(createOpen, (isOpen) => {
  if (!isOpen) {
    resetCreateForm()
  }
})

watch(deleteOpen, (isOpen) => {
  if (!isOpen) {
    deleteTarget.value = undefined
  }
})

async function confirmDelete(): Promise<void> {
  if (!deleteTarget.value) return

  try {
    await deleteKeyMutation(deleteTarget.value.id)
    toast.add({
      color: 'success',
      title: 'API-ключ удалён',
    })
    deleteOpen.value = false
  } catch (error) {
    toast.add({
      color: 'error',
      description: getApiKeyErrorMessage(error),
      title: 'Не удалось удалить ключ',
    })

    if (error instanceof ApiError && error.status === 404) {
      await queryClient.invalidateQueries({ queryKey: ['api-keys'] })
      deleteOpen.value = false
    }
  }
}

async function copyCreatedKey(): Promise<void> {
  if (!createdKey.value) return

  try {
    await navigator.clipboard.writeText(createdKey.value.key)
    toast.add({
      color: 'success',
      title: 'API-ключ скопирован',
    })
  } catch {
    toast.add({
      color: 'error',
      title: 'Не удалось скопировать ключ',
    })
  }
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

async function onSubmit(event: FormSubmitEvent<CreateApiKeyForm>): Promise<void> {
  createError.value = ''

  try {
    createdKey.value = await createKeyMutation({
      name: event.data.name.trim(),
    })
  } catch (error) {
    createError.value = getApiKeyErrorMessage(error)
  }
}

function openCreate(): void {
  createOpen.value = true
}

function openDelete(key: ApiKeyItem): void {
  deleteTarget.value = key
  deleteOpen.value = true
}

function resetCreateForm(): void {
  createForm.name = ''
  createError.value = ''
  createdKey.value = undefined
}

function validateCreateForm(state: Partial<CreateApiKeyForm>): FormError[] {
  const name = state.name?.trim() ?? ''

  if (!name) {
    return [{ message: 'Введите название ключа.', name: 'name' }]
  }

  if (name.length > 100) {
    return [{ message: 'Название должно содержать не больше 100 символов.', name: 'name' }]
  }

  return []
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-default text-default">
    <AppHeader />

    <UMain class="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl font-semibold">API Keys</h1>
          <p class="mt-1 text-sm text-muted">Управляйте ключами для доступа к API.</p>
        </div>

        <div class="flex items-center gap-2">
          <UButton
            color="primary"
            icon="i-lucide-plus"
            label="Создать ключ"
            size="sm"
            @click="openCreate"
          />
          <UBadge
            v-if="!isPending"
            class="h-7 px-2"
            color="neutral"
            :label="keys.length"
            variant="subtle"
          />
          <UButton
            aria-label="Обновить список"
            color="neutral"
            icon="i-lucide-refresh-cw"
            :loading="isFetching"
            size="sm"
            square
            variant="ghost"
            @click="refetch()"
          />
        </div>
      </div>

      <div v-if="isPending" class="space-y-3">
        <UCard v-for="index in 3" :key="index" variant="subtle">
          <div class="space-y-3">
            <USkeleton class="h-5 w-52" />
            <USkeleton class="h-4 w-40" />
          </div>
        </UCard>
      </div>

      <UAlert
        v-else-if="isError"
        color="error"
        :description="errorMessage"
        icon="i-lucide-circle-alert"
        title="Не удалось загрузить API-ключи"
        variant="subtle"
        :actions="[
          {
            color: 'neutral',
            icon: 'i-lucide-refresh-cw',
            label: 'Повторить',
            onClick: () => refetch(),
            variant: 'outline',
          },
        ]"
      />

      <UEmpty
        v-else-if="keys.length === 0"
        description="Создайте ключ, чтобы обращаться к API."
        icon="i-lucide-key-round"
        title="API-ключей пока нет"
        variant="naked"
      />

      <div v-else class="space-y-3">
        <UCard v-for="key in keys" :key="key.id" variant="subtle">
          <div class="flex items-center justify-between gap-4">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <UIcon class="size-4 shrink-0 text-muted" name="i-lucide-key-round" />
                <p class="truncate font-medium">{{ key.name }}</p>
              </div>
              <p class="mt-1 text-sm text-muted">Создан: {{ formatDate(key.created_at) }}</p>
            </div>

            <UButton
              aria-label="Удалить API-ключ"
              color="error"
              icon="i-lucide-trash-2"
              size="sm"
              square
              variant="ghost"
              @click="openDelete(key)"
            />
          </div>
        </UCard>
      </div>

      <UModal v-model:open="createOpen" :title="createTitle" :ui="{ footer: 'justify-end' }">
        <template #body>
          <div v-if="createdKey" class="space-y-4">
            <p class="text-sm text-muted">
              Название: <span class="text-default">{{ createdKey.name }}</span>
            </p>

            <div class="rounded-lg border border-default bg-elevated/40 p-4">
              <p class="text-xs font-medium text-muted">API-ключ</p>
              <code class="mt-2 block break-all font-mono text-sm">{{ createdKey.key }}</code>
              <UButton
                class="mt-3"
                color="primary"
                icon="i-lucide-copy"
                label="Скопировать ключ"
                size="sm"
                @click="copyCreatedKey"
              />
            </div>

            <UAlert
              color="warning"
              description="После закрытия окна ключ больше не будет показан."
              icon="i-lucide-triangle-alert"
              title="Скопируйте ключ сейчас"
              variant="subtle"
            />
          </div>

          <UForm
            v-else
            id="create-api-key-form"
            class="space-y-4"
            :disabled="isCreating"
            :state="createForm"
            :validate="validateCreateForm"
            @submit="onSubmit"
          >
            <UFormField name="name" required>
              <template #label>
                <span class="inline-flex items-center gap-1">
                  Название
                  <FieldHint
                    label="Подсказка по названию ключа"
                    text="Название нужно, чтобы отличать ключи друг от друга."
                  />
                </span>
              </template>

              <UInput
                v-model="createForm.name"
                aria-label="Название"
                maxlength="100"
                placeholder="Например, «CI/CD»"
              />
            </UFormField>

            <UAlert
              v-if="createError"
              color="error"
              icon="i-lucide-circle-alert"
              :title="createError"
              variant="subtle"
            />
          </UForm>
        </template>

        <template #footer>
          <template v-if="createdKey">
            <UButton color="primary" label="Готово" @click="createOpen = false" />
          </template>
          <template v-else>
            <UButton color="neutral" label="Отмена" variant="outline" @click="createOpen = false" />
            <UButton color="primary" form="create-api-key-form" :loading="isCreating" type="submit">
              Создать ключ
            </UButton>
          </template>
        </template>
      </UModal>

      <UModal
        v-model:open="deleteOpen"
        :description="deleteDescription"
        title="Удалить API-ключ?"
        :ui="{ footer: 'justify-end' }"
      >
        <template #footer>
          <UButton
            color="neutral"
            label="Отмена"
            :disabled="isDeleting"
            variant="outline"
            @click="deleteOpen = false"
          />
          <UButton color="error" label="Удалить" :loading="isDeleting" @click="confirmDelete" />
        </template>
      </UModal>
    </UMain>
  </div>
</template>
