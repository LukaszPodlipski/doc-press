<script setup lang="ts">
import type { NuxtError } from '#app'
import { pl } from '@nuxt/ui/locale'

const props = defineProps<{ error: NuxtError }>()

const notFound = computed(() => props.error.statusCode === 404)

useSeoMeta({
  title: () => (notFound.value ? 'Nie znaleziono strony' : 'Błąd'),
  robots: 'noindex',
})
</script>

<template>
  <UApp :locale="pl">
    <NuxtLayout>
      <UContainer class="max-w-2xl py-16 sm:py-24">
        <p class="text-base font-medium text-primary tabular-nums">{{ error.statusCode }}</p>
        <h1
          class="mt-3 font-serif text-4xl leading-[1.1] font-semibold text-balance text-highlighted sm:text-5xl"
        >
          {{ notFound ? 'Nie znaleźliśmy tej strony' : 'Coś poszło nie tak' }}
        </h1>
        <p class="mt-4 text-lg text-pretty text-toned">
          {{
            notFound
              ? bindShortWords('Strona mogła zostać usunięta albo w adresie jest literówka.')
              : 'Spróbuj odświeżyć stronę za chwilę.'
          }}
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
          <UButton label="Strona główna" size="lg" @click="clearError({ redirect: '/' })" />
          <UButton
            label="Wszystkie artykuły"
            color="neutral"
            variant="outline"
            size="lg"
            @click="clearError({ redirect: '/articles' })"
          />
        </div>
      </UContainer>
    </NuxtLayout>
  </UApp>
</template>
