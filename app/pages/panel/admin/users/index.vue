<script setup lang="ts">
import type { DropdownMenuItem, TableColumn, TabsItem } from '@nuxt/ui'

definePageMeta({ layout: 'panel', roles: ['admin'] })
const { d, t, locale } = useI18n()
useSeoMeta({ title: () => t('panelNav.accounts'), robots: 'noindex, nofollow' })
const { accountDeleteWarning } = useDeleteWarnings()

const PAGE_SIZE = 20
const toast = useToast()
const { user: me } = useUserSession()

const {
  data: accounts,
  error,
  refresh,
} = await useFetch('/api/panel/admin/users', {
  key: 'admin-users',
  default: () => [],
})

type Account = (typeof accounts.value)[number]

const ROLE_TABS: Role[] = ['doctor', 'reviewer', 'admin']

const role = ref<'all' | Role>('all')
const search = ref('')
const page = ref(1)

watch([role, search], () => {
  page.value = 1
})

const normalize = (value: string) =>
  value.toLocaleLowerCase(locale.value).normalize('NFD').replace(/\p{M}/gu, '').trim()

function accountName(account: Account) {
  return doctorName({ ...account, title: account.doctorProfile?.title ?? null })
}

function avatarOf({ firstName, lastName, avatarUrl }: Account) {
  return {
    name: `${firstName} ${lastName}`,
    initials: doctorInitials(firstName, lastName),
    photoUrl: avatarUrl ?? undefined,
  }
}

const matching = computed(() => {
  const query = normalize(search.value)
  return accounts.value.filter(
    (account) =>
      !query ||
      normalize(`${account.firstName} ${account.lastName} ${account.email}`).includes(query),
  )
})

const tabs = computed<TabsItem[]>(() => [
  { label: t('common.all'), value: 'all', badge: matching.value.length },
  ...ROLE_TABS.map((value) => ({
    label: t(`roleGroup.${value}`),
    value,
    badge: matching.value.filter((account) => account.role === value).length,
  })),
])

const visible = computed(() =>
  role.value === 'all'
    ? matching.value
    : matching.value.filter((account) => account.role === role.value),
)
const pageRows = computed(() =>
  visible.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)

const wideOnly = { class: { th: 'max-sm:hidden', td: 'max-sm:hidden' } }

const columns = computed<TableColumn<Account>[]>(() => [
  { id: 'name', header: t('account.fullName'), meta: { class: { td: 'whitespace-normal' } } },
  { accessorKey: 'role', header: t('account.role'), meta: wideOnly },
  {
    id: 'profile',
    header: t('account.pwzProfile'),
    meta: { class: { th: 'max-lg:hidden', td: 'whitespace-normal max-lg:hidden' } },
  },
  { accessorKey: 'isActive', header: t('common.status'), meta: wideOnly },
  { accessorKey: 'createdAt', header: t('account.createdColumn'), meta: wideOnly },
  { id: 'actions', meta: { class: { td: 'text-right' } } },
])

const pending = ref<{ action: 'deactivate' | 'delete'; account: Account }>()
const confirmOpen = ref(false)
const changing = ref<string>()

function ask(action: 'deactivate' | 'delete', account: Account) {
  pending.value = { action, account }
  confirmOpen.value = true
}

async function setActive(account: Account, isActive: boolean) {
  changing.value = account.id
  try {
    await $fetch(`/api/panel/admin/users/${account.id}`, { method: 'PATCH', body: { isActive } })
    toast.add({
      title: isActive ? t('account.activated') : t('account.deactivated'),
      description: accountName(account),
      icon: 'i-lucide-check',
    })
    confirmOpen.value = false
    await refresh()
  } catch {
    toast.add({
      title: t('account.statusChangeFailed'),
      description: t('common.tryAgainLater'),
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  } finally {
    changing.value = undefined
  }
}

async function deleteAccount(account: Account) {
  changing.value = account.id
  try {
    await $fetch(`/api/panel/admin/users/${account.id}`, { method: 'DELETE' })
    toast.add({
      title: t('account.deleted'),
      description: accountName(account),
      icon: 'i-lucide-check',
    })
    confirmOpen.value = false
    await refresh()
  } catch {
    toast.add({
      title: t('account.deleteFailed'),
      description: t('common.tryAgainLater'),
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  } finally {
    changing.value = undefined
  }
}

function rowActions(account: Account): DropdownMenuItem[][] {
  return [
    [
      account.isActive
        ? {
            label: t('account.deactivate'),
            icon: 'i-lucide-user-x',
            onSelect: () => ask('deactivate', account),
          }
        : {
            label: t('account.activate'),
            icon: 'i-lucide-user-check',
            onSelect: () => setActive(account, true),
          },
    ],
    [
      {
        label: t('common.delete'),
        icon: 'i-lucide-trash-2',
        color: 'error',
        onSelect: () => ask('delete', account),
      },
    ],
  ]
}

const confirmation = computed(() => {
  if (!pending.value) return undefined
  const { action, account } = pending.value
  const name = accountName(account)
  if (action === 'deactivate') {
    return {
      title: t('account.deactivateTitle'),
      description: t('account.deactivateDescription', { name }),
      button: { label: t('account.deactivateButton') },
      run: () => setActive(account, false),
    }
  }
  return {
    title: t('account.deleteTitle'),
    description: accountDeleteWarning(name, account.role),
    button: { label: t('account.deleteButton'), icon: 'i-lucide-trash-2' },
    run: () => deleteAccount(account),
  }
})
</script>

<template>
  <UDashboardPanel id="admin-users">
    <template #header>
      <UDashboardNavbar :title="$t('panelNav.accounts')" :ui="{ title: 'font-serif text-xl' }">
        <template #right>
          <UButton
            to="/panel/admin/users/new"
            :label="$t('adminUsers.new')"
            icon="i-lucide-user-plus"
          />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div v-if="error" class="flex flex-wrap items-center gap-4">
        <p class="flex items-center gap-2 text-error">
          <UIcon name="i-lucide-circle-alert" class="size-5 shrink-0" />
          {{ $t('adminUsers.loadFailed') }}
        </p>
        <UButton :label="$t('common.retry')" color="neutral" variant="outline" @click="refresh()" />
      </div>

      <template v-else>
        <UInput
          v-model="search"
          icon="i-lucide-search"
          :placeholder="$t('adminUsers.searchPlaceholder')"
          :aria-label="$t('adminUsers.searchPlaceholder')"
          class="w-full sm:w-80"
        />

        <UTabs
          v-model="role"
          :items="tabs"
          :content="false"
          variant="link"
          :ui="{
            root: 'border-b border-default',
            list: 'overflow-x-auto',
            indicator: 'bottom-0 h-0.5',
            trigger: 'flex-none cursor-pointer text-base',
          }"
        />

        <UTable
          :data="pageRows"
          :columns="columns"
          :empty="accounts.length ? $t('adminUsers.emptySearch') : $t('adminUsers.empty')"
          :aria-label="$t('panelNav.accounts')"
          class="shrink-0"
          :ui="{ th: 'text-sm', td: 'text-sm text-toned' }"
        >
          <template #name-cell="{ row }">
            <div class="flex items-start gap-3">
              <DoctorAvatar :doctor="avatarOf(row.original)" size="md" />
              <div class="min-w-0">
                <NuxtLink
                  :to="`/panel/admin/users/${row.original.id}`"
                  class="font-medium text-highlighted hover:text-primary hover:underline"
                >
                  {{ accountName(row.original) }}
                </NuxtLink>
                <p class="break-all text-muted">{{ row.original.email }}</p>
                <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 sm:hidden">
                  <span>{{ $t(`role.${row.original.role}`) }}</span>
                  <AccountStatusBadge :active="row.original.isActive" />
                </div>
              </div>
            </div>
          </template>
          <template #role-cell="{ row }">{{ $t(`role.${row.original.role}`) }}</template>
          <template #profile-cell="{ row }">
            <template v-if="row.original.doctorProfile">
              <p class="tabular-nums">
                {{ $t('account.pwzShort', { number: row.original.doctorProfile.pwzNumber }) }}
              </p>
              <p class="text-muted">
                {{ row.original.doctorProfile.specializations.map(({ name }) => name).join(', ') }}
              </p>
            </template>
          </template>
          <template #isActive-cell="{ row }">
            <AccountStatusBadge :active="row.original.isActive" />
          </template>
          <template #createdAt-cell="{ row }">
            {{ d(new Date(row.original.createdAt), 'shortDate') }}
          </template>
          <template #actions-header>
            <span class="sr-only">{{ $t('common.actions') }}</span>
          </template>
          <template #actions-cell="{ row }">
            <span v-if="row.original.id === me?.id" class="text-muted">{{
              $t('adminUsers.yourAccount')
            }}</span>
            <UDropdownMenu v-else :items="rowActions(row.original)" :content="{ align: 'end' }">
              <UButton
                icon="i-lucide-ellipsis"
                color="neutral"
                variant="ghost"
                :loading="changing === row.original.id && !confirmOpen"
                :aria-label="$t('adminUsers.rowActions', { name: accountName(row.original) })"
              />
            </UDropdownMenu>
          </template>
        </UTable>

        <UPagination
          v-if="visible.length > PAGE_SIZE"
          v-model:page="page"
          :total="visible.length"
          :items-per-page="PAGE_SIZE"
          class="self-center"
        />
      </template>

      <UModal
        v-model:open="confirmOpen"
        :title="confirmation?.title"
        :description="confirmation?.description"
        :dismissible="!changing"
      >
        <template #footer="{ close }">
          <div class="flex w-full flex-wrap justify-end gap-2">
            <UButton
              :label="$t('common.cancel')"
              color="neutral"
              variant="ghost"
              :disabled="!!changing"
              @click="close"
            />
            <UButton
              v-bind="confirmation?.button"
              color="error"
              :loading="!!changing"
              @click="confirmation?.run()"
            />
          </div>
        </template>
      </UModal>
    </template>
  </UDashboardPanel>
</template>
