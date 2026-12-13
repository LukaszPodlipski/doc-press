<script setup lang="ts">
import * as locales from '@nuxt/ui/locale'

const { locale, t } = useI18n()
const absoluteUrl = useAbsoluteUrl()

useHead({
  htmlAttrs: { lang: locale },
  link: [
    { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
    { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
    { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
  ],
  meta: [{ name: 'theme-color', content: '#00bba7' }],
})

useSeoMeta({
  titleTemplate: (title) => (title && title !== 'DocPress' ? `${title} · DocPress` : 'DocPress'),
  ogSiteName: 'DocPress',
  ogType: 'website',
  ogLocale: 'pl_PL',
  ogImage: absoluteUrl('/og-image.png'),
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageType: 'image/png',
  ogImageAlt: () => t('seo.ogImageAlt'),
  twitterCard: 'summary_large_image',
})
</script>

<template>
  <UApp :locale="locales[locale]">
    <NuxtLoadingIndicator />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
