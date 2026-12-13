<script setup lang="ts">
const route = useRoute()
const { t, locale } = useI18n()

const {
  data: doctors,
  error,
  refresh,
} = await useFetch('/api/doctors', {
  key: 'public-doctors',
  default: () => [],
})

const specializations = computed(() => {
  const names = new Set(doctors.value.flatMap((doctor) => doctor.specializations))
  return [...names]
    .sort((a, b) => a.localeCompare(b, locale.value))
    .map((name) => ({ name, slug: slugify(name) }))
})
const specialization = computed(() =>
  specializations.value.find(({ slug }) => slug === route.query.specialization),
)
const shown = computed(() =>
  specialization.value
    ? doctors.value.filter((doctor) => doctor.specializations.includes(specialization.value!.name))
    : doctors.value,
)

useSeoMeta({
  title: () =>
    specialization.value
      ? t('doctors.titleWithSpecialization', { specialization: specialization.value.name })
      : t('doctors.title'),
  description: () => t('doctors.description'),
  ogTitle: () => t('doctors.title'),
  ogDescription: () => t('doctors.description'),
})

const chip =
  'inline-flex min-h-11 items-center rounded-full border px-4 text-base transition-colors hover:border-primary hover:text-primary'
const chipState = (active: boolean) =>
  active ? 'border-primary font-medium text-primary' : 'border-default text-default'
</script>

<template>
  <UContainer class="py-10 sm:py-14">
    <div class="border-b-3 border-double border-default pb-5">
      <h1
        class="font-serif text-4xl font-semibold tracking-[-0.015em] text-highlighted sm:text-5xl"
      >
        {{ $t('doctors.title') }}
      </h1>
      <p class="mt-3 max-w-2xl text-base text-pretty text-muted">
        {{ $t('doctors.description') }}
      </p>
    </div>

    <div v-if="error" class="flex flex-wrap items-center gap-4 pt-8">
      <p class="flex items-center gap-2 text-error">
        <UIcon name="i-lucide-circle-alert" class="size-5 shrink-0" />
        {{ $t('doctors.loadFailed') }}
      </p>
      <UButton :label="$t('common.retry')" color="neutral" variant="outline" @click="refresh()" />
    </div>

    <template v-else>
      <nav
        v-if="specializations.length > 1"
        :aria-label="$t('doctors.specializations')"
        class="mt-6"
      >
        <ul class="flex flex-wrap gap-2">
          <li>
            <NuxtLink
              to="/doctors"
              :class="[chip, chipState(!specialization)]"
              :aria-current="!specialization ? 'page' : undefined"
            >
              {{ $t('doctors.all') }}
            </NuxtLink>
          </li>
          <li v-for="item in specializations" :key="item.slug">
            <NuxtLink
              :to="{ query: { specialization: item.slug } }"
              :class="[chip, chipState(item.slug === specialization?.slug)]"
              :aria-current="item.slug === specialization?.slug ? 'page' : undefined"
            >
              {{ item.name }}
            </NuxtLink>
          </li>
        </ul>
      </nav>

      <ul v-if="shown.length" class="mt-10 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="(doctor, index) in shown" :key="doctor.id">
          <NuxtLink
            :to="`/doctors/${doctor.id}`"
            class="group flex items-center gap-5 rounded-md"
            :aria-label="
              $t('doctors.profile', {
                name: doctor.title ? bindTitle(doctor.title, doctor.name) : doctor.name,
              })
            "
          >
            <DoctorAvatar :doctor="doctor" size="2xl" />
            <div class="min-w-0">
              <DoctorStamp :doctor="doctor" :tilt="index % 2 ? 0.8 : -1.2" />
              <p class="mt-2.5 text-sm text-muted group-hover:text-primary">
                {{
                  doctor.articleCount
                    ? $t('common.articleCount', doctor.articleCount)
                    : $t('doctors.noArticles')
                }}
              </p>
            </div>
          </NuxtLink>
        </li>
      </ul>
      <p v-else class="pt-10 text-lg text-muted">
        {{ doctors.length ? $t('doctors.noneWithSpecialization') : $t('doctors.none') }}
      </p>
    </template>
  </UContainer>
</template>
