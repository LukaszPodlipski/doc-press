<script setup lang="ts">
import type { NuxtError } from '#app'
import * as locales from '@nuxt/ui/locale'

const props = defineProps<{ error: NuxtError }>()

const { t, locale } = useI18n()
const notFound = computed(() => props.error.statusCode === 404)

useSeoMeta({
  title: () => (notFound.value ? t('error.notFoundTitle') : t('error.title')),
  robots: 'noindex',
})
</script>

<template>
  <UApp :locale="locales[locale]">
    <NuxtLayout>
      <UContainer class="max-w-2xl py-16 sm:py-24">
        <p class="text-base font-medium text-primary tabular-nums">{{ error.statusCode }}</p>
        <h1
          class="mt-3 font-serif text-4xl leading-[1.1] font-semibold text-balance text-highlighted sm:text-5xl"
        >
          {{ notFound ? $t('error.notFoundHeading') : $t('error.heading') }}
        </h1>
        <p class="mt-4 text-lg text-pretty text-toned">
          {{ notFound ? bindShortWords($t('error.notFoundDescription')) : $t('error.description') }}
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
          <UButton :label="$t('error.home')" size="lg" @click="clearError({ redirect: '/' })" />
          <UButton
            :label="$t('common.allArticles')"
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
