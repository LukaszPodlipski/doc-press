export default defineNuxtConfig({
  compatibilityDate: '2026-10-01',
  devtools: { enabled: true },

  modules: [
    '@nuxt/ui',
    '@nuxt/eslint',
    '@nuxt/image',
    '@nuxt/test-utils/module',
    '@pinia/nuxt',
    'nuxt-auth-utils',
  ],

  css: ['~/assets/css/main.css'],

  // Public pages are rendered on the server (SEO, NFR1); the panel is an SPA.
  routeRules: {
    '/panel/**': { ssr: false },
  },

  runtimeConfig: {
    databaseUrl: '',
    migrateOnStart: false,
    s3: {
      endpoint: '',
      region: 'us-east-1',
      accessKeyId: '',
      secretAccessKey: '',
      bucket: '',
    },
  },

  eslint: {
    config: {
      stylistic: false,
    },
  },
})
