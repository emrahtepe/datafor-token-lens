export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  devtools: { enabled: false },
  modules: ['@nuxtjs/tailwindcss'],
  runtimeConfig: {
    dataforApiKey: process.env.DATAFOR_API_KEY || '',
  },
  app: {
    head: {
      title: 'datafor.dev Token Lens & Trendyol Explorer',
      htmlAttrs: { lang: 'en' },
      meta: [
        { name: 'description', content: 'Live LLM token-savings inspector and Trendyol e-commerce explorer powered by datafor.dev API.' },
      ],
    },
  },
  routeRules: {
    '/**': {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
    },
  },
})
