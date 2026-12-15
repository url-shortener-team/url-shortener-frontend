<script setup lang="ts">
import type { FormError, FormSubmitEvent } from '@nuxt/ui'

import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { reactive, ref, watch } from 'vue'

import { ApiError } from '@/api/client'
import {
  getUpdateLinkErrorMessage,
  type LinkItem,
  updateLink,
  type UpdateLinkPayload,
} from '@/api/links'
import {
  buildUpdateLinkPayload,
  createInitialEditLinkForm,
  editLinkExpiryOptions,
  type EditLinkFormState,
  validateEditLinkForm,
} from '@/utils/editLink'

const props = defineProps<{
  link?: LinkItem
}>()

const open = defineModel<boolean>('open', { default: false })

const queryClient = useQueryClient()
const toast = useToast()
const errorMessage = ref('')
const form = reactive<EditLinkFormState>(createInitialEditLinkForm())

const { isPending, mutateAsync } = useMutation({
  mutationFn: ({ id, payload }: { id: string; payload: UpdateLinkPayload }) =>
    updateLink(id, payload),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['links'] })
  },
})

watch(
  () => [open.value, props.link] as const,
  ([isOpen, link]) => {
    if (!isOpen || !link) return

    Object.assign(form, createInitialEditLinkForm(link))
    errorMessage.value = ''
  },
  { immediate: true },
)

async function onSubmit(event: FormSubmitEvent<EditLinkFormState>): Promise<void> {
  if (!props.link) return

  errorMessage.value = ''

  try {
    await mutateAsync({
      id: props.link.id,
      payload: buildUpdateLinkPayload(props.link, event.data),
    })
    toast.add({
      color: 'success',
      title: 'Ссылка обновлена',
    })
    open.value = false
  } catch (error) {
    errorMessage.value = getUpdateLinkErrorMessage(error)

    if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
      await queryClient.invalidateQueries({ queryKey: ['links'] })
    }
  }
}

function validate(state: Partial<EditLinkFormState>): FormError[] {
  errorMessage.value = ''

  return validateEditLinkForm(state, props.link?.use_count ?? 0)
}
</script>

<template>
  <UModal
    v-model:open="open"
    description="Изменение параметров активной ссылки"
    title="Редактировать ссылку"
    :ui="{ footer: 'justify-end' }"
  >
    <template #body>
      <div v-if="props.link">
        <UForm
          id="edit-link-form"
          class="space-y-4"
          :disabled="isPending"
          :state="form"
          :validate="validate"
          @submit="onSubmit"
        >
          <UFormField name="title">
            <template #label>
              <span class="inline-flex items-center gap-1">
                Название
                <FieldHint
                  label="Подсказка по названию"
                  text="Оставьте поле пустым, чтобы убрать название."
                />
              </span>
            </template>

            <UInput
              v-model="form.title"
              aria-label="Название"
              autocomplete="off"
              placeholder="Без названия"
            />
          </UFormField>

          <UFormField label="Срок действия" name="expiry_mode">
            <USelect
              v-model="form.expiry_mode"
              aria-label="Срок действия"
              :items="editLinkExpiryOptions"
            />
          </UFormField>

          <UFormField
            v-if="form.expiry_mode === 'ttl'"
            label="Время жизни, секунды"
            name="ttl_seconds"
          >
            <UInput
              v-model="form.ttl_seconds"
              aria-label="Время жизни, секунды"
              min="1"
              placeholder="3600"
              type="number"
            />
          </UFormField>

          <UFormField v-if="form.expiry_mode === 'date'" label="Истекает" name="expires_at">
            <UInput v-model="form.expires_at" aria-label="Истекает" type="datetime-local" />
          </UFormField>

          <UFormField name="max_uses">
            <template #label>
              <span class="inline-flex items-center gap-1">
                Максимум переходов
                <FieldHint
                  label="Подсказка по лимиту переходов"
                  :text="`Лимит не может быть меньше числа переходов (${props.link.use_count}). Оставьте пустым, чтобы убрать ограничение.`"
                />
              </span>
            </template>

            <UInput
              v-model="form.max_uses"
              aria-label="Максимум переходов"
              :min="Math.max(1, props.link.use_count)"
              placeholder="Без ограничения"
              type="number"
            />
          </UFormField>

          <UAlert
            v-if="errorMessage"
            color="error"
            icon="i-lucide-circle-alert"
            :title="errorMessage"
            variant="subtle"
          />
        </UForm>
      </div>
    </template>

    <template #footer>
      <UButton
        color="neutral"
        label="Отмена"
        :disabled="isPending"
        variant="outline"
        @click="open = false"
      />
      <UButton color="primary" form="edit-link-form" :loading="isPending" type="submit">
        Сохранить
      </UButton>
    </template>
  </UModal>
</template>
