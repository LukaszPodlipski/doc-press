export default defineNuxtConfig({
  compatibilityDate: '2026-10-01',
  devtools: { enabled: true },

  modules: [
    '@nuxt/ui',
    '@nuxt/eslint',
    '@nuxt/image',
    '@nuxtjs/i18n',
    '@nuxt/test-utils/module',
    '@pinia/nuxt',
    'nuxt-auth-utils',
  ],

  css: ['~/assets/css/main.css'],

  ui: {
    colorMode: false,
  },

  fonts: {
    defaults: {
      weights: [400, 500, 600, 700],
      subsets: ['latin', 'latin-ext'],
    },
  },

  i18n: {
    locales: [{ code: 'pl', language: 'pl-PL', file: 'pl.json' }],
    defaultLocale: 'pl',
    strategy: 'no_prefix',
    detectBrowserLanguage: false,
  },

  experimental: {
    defaults: {
      nuxtLink: {
        prefetchOn: { visibility: false, interaction: true },
      },
    },
  },

  runtimeConfig: {
    databaseUrl: '',
    migrateOnStart: false,
    session: {
      maxAge: 60 * 60 * 8,
    },
    s3: {
      endpoint: '',
      region: 'us-east-1',
      accessKeyId: '',
      secretAccessKey: '',
      bucket: '',
    },
  },

  nitro: {
    compressPublicAssets: true,
    typescript: {
      tsConfig: {
        include: ['../tests/server/**/*'],
      },
    },
  },

  eslint: {
    config: {
      stylistic: false,
    },
  },
})
