<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, ref } from 'vue'

import {
  deleteLink,
  getLinkErrorMessage,
  getLinks,
  type LinkItem,
  type LinkStatus,
  revokeLink,
} from '@/api/links'
import EditLinkModal from '@/components/EditLinkModal.vue'
import { formatOptionalDateTime } from '@/utils/format'
import { formatLinkUses } from '@/utils/links'

const queryClient = useQueryClient()
const toast = useToast()

const confirmOpen = ref(false)
const editLink = ref<LinkItem>()
const editOpen = ref(false)
const isCreateView = ref(false)
const pendingAction = ref<'delete' | 'revoke'>()
const selectedLink = ref<LinkItem>()

const { data, error, isError, isFetching, isPending, refetch } = useQuery({
  queryFn: getLinks,
  queryKey: ['links'],
})

const links = computed(() => data.value ?? [])
const errorMessage = computed(() => (isError.value ? getLinkErrorMessage(error.value) : ''))

const { isPending: isActionPending, mutateAsync } = useMutation({
  mutationFn: async ({ action, id }: { action: 'delete' | 'revoke'; id: string }) => {
    if (action === 'revoke') {
      await revokeLink(id)
      return
    }

    await deleteLink(id)
  },
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['links'] })
  },
})

const statuses = {
  active: { color: 'success' as const, label: 'Активна' },
  expired: { color: 'neutral' as const, label: 'Истекла' },
  limit_reached: { color: 'warning' as const, label: 'Лимит достигнут' },
  revoked: { color: 'error' as const, label: 'Отозвана' },
} satisfies Record<
  LinkStatus,
  { color: 'error' | 'neutral' | 'success' | 'warning'; label: string }
>

const confirmTitle = computed(() => {
  if (pendingAction.value === 'revoke') return 'Отозвать ссылку?'
  if (pendingAction.value === 'delete') return 'Удалить ссылку?'

  return ''
})

const confirmDescription = computed(() => {
  if (!selectedLink.value) return ''

  return pendingAction.value === 'revoke'
    ? `Ссылка ${selectedLink.value.short_url} перестанет работать.`
    : `Ссылка ${selectedLink.value.short_url} будет удалена без возможности восстановления.`
})

const confirmLabel = computed(() => (pendingAction.value === 'revoke' ? 'Отозвать' : 'Удалить'))

function closeCreate(): void {
  isCreateView.value = false
}

async function confirmAction(): Promise<void> {
  if (!selectedLink.value || !pendingAction.value) return

  const action = pendingAction.value
  const link = selectedLink.value

  try {
    await mutateAsync({ action, id: link.id })
    toast.add({
      color: 'success',
      title: action === 'revoke' ? 'Ссылка отозвана' : 'Ссылка удалена',
    })
    confirmOpen.value = false
    selectedLink.value = undefined
    pendingAction.value = undefined
  } catch (error) {
    toast.add({
      color: 'error',
      description: getLinkErrorMessage(error),
      title: 'Не удалось выполнить действие',
    })
  }
}

async function copyShortUrl(link: LinkItem): Promise<void> {
  try {
    await navigator.clipboard.writeText(link.short_url)
    toast.add({
      color: 'success',
      description: link.short_url,
      title: 'Ссылка скопирована',
    })
  } catch {
    toast.add({
      color: 'error',
      title: 'Не удалось скопировать ссылку',
    })
  }
}

function getActions(link: LinkItem): DropdownMenuItem[] {
  const isInactive = link.status === 'expired' || link.status === 'revoked'

  return [
    {
      disabled: link.status !== 'active',
      icon: 'i-lucide-pencil',
      label: 'Редактировать',
      onSelect: () => openEdit(link),
    },
    {
      disabled: isInactive,
      icon: 'i-lucide-ban',
      label: 'Отозвать',
      onSelect: () => openConfirm(link, 'revoke'),
    },
    {
      color: 'error',
      icon: 'i-lucide-trash-2',
      label: 'Удалить',
      onSelect: () => openConfirm(link, 'delete'),
    },
  ]
}

function getStatus(status: LinkStatus) {
  return statuses[status]
}

function openConfirm(link: LinkItem, action: 'delete' | 'revoke'): void {
  selectedLink.value = link
  pendingAction.value = action
  confirmOpen.value = true
}

function openCreate(): void {
  isCreateView.value = true
}

function openEdit(link: LinkItem): void {
  if (link.status !== 'active') return

  editLink.value = link
  editOpen.value = true
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-default text-default">
    <AppHeader />

    <UMain class="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl font-semibold">
            {{ isCreateView ? 'Новая ссылка' : 'Ссылки' }}
          </h1>
          <p v-if="!isCreateView" class="mt-1 text-sm text-muted">
            Управляйте короткими ссылками и смотрите их статистику.
          </p>
        </div>

        <div class="flex items-center gap-2">
          <UButton
            v-if="isCreateView"
            color="neutral"
            icon="i-lucide-arrow-left"
            label="Назад"
            variant="outline"
            @click="closeCreate"
          />
          <template v-else>
            <UButton
              color="primary"
              icon="i-lucide-plus"
              label="Создать ссылку"
              size="sm"
              @click="openCreate"
            />
            <UBadge
              v-if="!isPending"
              class="h-7 px-2"
              color="neutral"
              :label="links.length"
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
          </template>
        </div>
      </div>

      <CreateLinkForm v-if="isCreateView" @created="closeCreate" />

      <template v-else>
        <div v-if="isPending" class="space-y-3">
          <UCard v-for="index in 3" :key="index" variant="subtle">
            <div class="space-y-3">
              <USkeleton class="h-5 w-56" />
              <USkeleton class="h-4 w-full max-w-xl" />
              <USkeleton class="h-9 w-44" />
            </div>
          </UCard>
        </div>

        <UAlert
          v-else-if="isError"
          color="error"
          :description="errorMessage"
          icon="i-lucide-circle-alert"
          title="Не удалось загрузить ссылки"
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
          v-else-if="links.length === 0"
          description="Когда вы создадите ссылку, она появится здесь."
          icon="i-lucide-link-2"
          title="Ссылок пока нет"
          variant="naked"
        />

        <div v-else class="space-y-3">
          <UCard v-for="link in links" :key="link.id" variant="subtle">
            <div class="flex flex-col gap-4">
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <ULink
                      class="truncate font-mono text-sm font-semibold text-primary"
                      :to="link.short_url"
                      target="_blank"
                    >
                      {{ link.short_url }}
                    </ULink>
                    <UBadge
                      :color="getStatus(link.status).color"
                      :label="getStatus(link.status).label"
                      size="sm"
                      variant="subtle"
                    />
                    <UBadge
                      v-if="link.has_password"
                      color="neutral"
                      icon="i-lucide-lock"
                      label="Пароль"
                      size="sm"
                      variant="subtle"
                    />
                  </div>

                  <p class="mt-2 truncate font-medium">{{ link.title || 'Без названия' }}</p>
                  <ULink
                    class="mt-1 block truncate text-sm text-muted"
                    :title="link.original_url"
                    :to="link.original_url"
                    target="_blank"
                  >
                    {{ link.original_url }}
                  </ULink>
                </div>

                <UDropdownMenu :content="{ align: 'end' }" :items="getActions(link)">
                  <UButton
                    aria-label="Действия со ссылкой"
                    color="neutral"
                    icon="i-lucide-ellipsis-vertical"
                    size="sm"
                    square
                    variant="ghost"
                  />
                </UDropdownMenu>
              </div>

              <div class="grid gap-x-6 gap-y-1 text-xs text-muted sm:grid-cols-2">
                <span>Создана: {{ formatOptionalDateTime(link.created_at) }}</span>
                <span>Переходы: {{ formatLinkUses(link) }}</span>
                <span>Истекает: {{ formatOptionalDateTime(link.expires_at) }}</span>
                <span v-if="link.revoked_at">
                  Отозвана: {{ formatOptionalDateTime(link.revoked_at) }}
                </span>
              </div>

              <div class="flex flex-wrap gap-2">
                <UButton
                  color="neutral"
                  icon="i-lucide-copy"
                  label="Скопировать"
                  size="sm"
                  variant="soft"
                  @click="copyShortUrl(link)"
                />
                <UButton
                  :to="`/links/${link.id}/analytics`"
                  color="neutral"
                  icon="i-lucide-chart-no-axes-column-increasing"
                  label="Аналитика"
                  size="sm"
                  variant="ghost"
                />
              </div>
            </div>
          </UCard>
        </div>
      </template>

      <EditLinkModal v-model:open="editOpen" :link="editLink" />

      <UModal
        v-model:open="confirmOpen"
        :description="confirmDescription"
        :title="confirmTitle"
        :ui="{ footer: 'justify-end' }"
      >
        <template #footer>
          <UButton
            color="neutral"
            label="Отмена"
            :disabled="isActionPending"
            variant="outline"
            @click="confirmOpen = false"
          />
          <UButton
            color="error"
            :label="confirmLabel"
            :loading="isActionPending"
            @click="confirmAction"
          />
        </template>
      </UModal>
    </UMain>
  </div>
</template>
