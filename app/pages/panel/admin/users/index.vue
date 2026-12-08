<script setup lang="ts">
import type { DropdownMenuItem, TableColumn, TabsItem } from '@nuxt/ui'

definePageMeta({ layout: 'panel', roles: ['admin'] })
useSeoMeta({ title: 'Konta', robots: 'noindex, nofollow' })

const PAGE_SIZE = 20
const { d } = useI18n()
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

const ROLE_GROUPS: Record<Role, string> = {
  doctor: 'Lekarze',
  reviewer: 'Recenzenci',
  admin: 'Administratorzy',
}

const role = ref<'all' | Role>('all')
const search = ref('')
const page = ref(1)

watch([role, search], () => {
  page.value = 1
})

const normalize = (value: string) =>
  value.toLocaleLowerCase('pl').normalize('NFD').replace(/\p{M}/gu, '').trim()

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
  { label: 'Wszystkie', value: 'all', badge: matching.value.length },
  ...(Object.keys(ROLE_GROUPS) as Role[]).map((value) => ({
    label: ROLE_GROUPS[value],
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

const columns: TableColumn<Account>[] = [
  { id: 'name', header: 'Imię i nazwisko', meta: { class: { td: 'whitespace-normal' } } },
  { accessorKey: 'role', header: 'Rola', meta: wideOnly },
  {
    id: 'profile',
    header: 'PWZ i specjalizacje',
    meta: { class: { th: 'max-lg:hidden', td: 'whitespace-normal max-lg:hidden' } },
  },
  { accessorKey: 'isActive', header: 'Status', meta: wideOnly },
  { accessorKey: 'createdAt', header: 'Utworzono', meta: wideOnly },
  { id: 'actions', meta: { class: { td: 'text-right' } } },
]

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
      title: isActive ? 'Aktywowano konto' : 'Dezaktywowano konto',
      description: accountName(account),
      icon: 'i-lucide-check',
    })
    confirmOpen.value = false
    await refresh()
  } catch {
    toast.add({
      title: 'Nie udało się zmienić statusu konta',
      description: 'Spróbuj ponownie za chwilę.',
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
      title: 'Usunięto konto',
      description: accountName(account),
      icon: 'i-lucide-check',
    })
    confirmOpen.value = false
    await refresh()
  } catch {
    toast.add({
      title: 'Nie udało się usunąć konta',
      description: 'Spróbuj ponownie za chwilę.',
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
            label: 'Dezaktywuj',
            icon: 'i-lucide-user-x',
            onSelect: () => ask('deactivate', account),
          }
        : {
            label: 'Aktywuj',
            icon: 'i-lucide-user-check',
            onSelect: () => setActive(account, true),
          },
    ],
    [
      {
        label: 'Usuń',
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
      title: 'Dezaktywować konto?',
      description: `${name} utraci dostęp do panelu.`,
      button: { label: 'Dezaktywuj konto' },
      run: () => setActive(account, false),
    }
  }
  return {
    title: 'Usunąć konto na stałe?',
    description: accountDeleteWarning(name, account.role),
    button: { label: 'Usuń konto', icon: 'i-lucide-trash-2' },
    run: () => deleteAccount(account),
  }
})
</script>

<template>
  <UDashboardPanel id="admin-users">
    <template #header>
      <UDashboardNavbar title="Konta" :ui="{ title: 'font-serif text-xl' }">
        <template #right>
          <UButton to="/panel/admin/users/new" label="Nowe konto" icon="i-lucide-user-plus" />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div v-if="error" class="flex flex-wrap items-center gap-4">
        <p class="flex items-center gap-2 text-error">
          <UIcon name="i-lucide-circle-alert" class="size-5 shrink-0" />
          Nie udało się wczytać kont.
        </p>
        <UButton label="Spróbuj ponownie" color="neutral" variant="outline" @click="refresh()" />
      </div>

      <template v-else>
        <UInput
          v-model="search"
          icon="i-lucide-search"
          placeholder="Szukaj po nazwisku lub e-mailu"
          aria-label="Szukaj po nazwisku lub e-mailu"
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
          :empty="accounts.length ? 'Żadne konto nie pasuje do wyszukiwania.' : 'Brak kont.'"
          aria-label="Konta"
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
              <p class="tabular-nums">PWZ {{ row.original.doctorProfile.pwzNumber }}</p>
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
            <span class="sr-only">Akcje</span>
          </template>
          <template #actions-cell="{ row }">
            <span v-if="row.original.id === me?.id" class="text-muted">Twoje konto</span>
            <UDropdownMenu v-else :items="rowActions(row.original)" :content="{ align: 'end' }">
              <UButton
                icon="i-lucide-ellipsis"
                color="neutral"
                variant="ghost"
                :loading="changing === row.original.id && !confirmOpen"
                :aria-label="`Akcje konta: ${accountName(row.original)}`"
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
              label="Anuluj"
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
