<script setup lang="ts">
import { computed, ref } from 'vue'

type Tab = 'lens' | 'trendyol'

interface TokenLensResponse {
  url: string
  onlyMainContent: boolean
  latencyMs: number
  workerDurationMs: number | null
  cost: number
  balanceAfter: number
  correlationId: string
  rawBytes: number | null
  rawTokens: number | null
  cleanBytes: number
  cleanTokens: number
  reductionFactor: number | null
  savingsPct: number | null
  markdown: string
}

interface TrendyolProduct {
  rank: number | null
  id: string
  title: string
  brand: string | null
  url: string | null
  image: string | null
  price: number | null
  ratingScore: number | null
  ratingCount: number | null
  merchant: string | null
}

interface TrendyolResponse {
  query: string
  latencyMs: number
  cost: number
  balanceAfter: number
  correlationId: string
  summary: {
    totalProducts: number
    totalResults: number | null
    cheapestPrice: number | null
    medianPrice: number | null
    mostExpensivePrice: number | null
  }
  products: TrendyolProduct[]
}

const activeTab = ref<Tab>('lens')
const copied = ref<string | null>(null)

// Tab 1: Token Lens
const targetUrl = ref('https://datafor.dev')
const onlyMainContent = ref(true)
const lensLoading = ref(false)
const lensError = ref<string | null>(null)
const lensData = ref<TokenLensResponse | null>(null)

const urlPresets = [
  { label: 'datafor.dev', url: 'https://datafor.dev' },
  { label: 'emrahtepe.com', url: 'https://emrahtepe.com' },
  { label: 'Vue.js Docs', url: 'https://vuejs.org/guide/introduction.html' },
]

// Tab 2: Trendyol Explorer
const trendyolQuery = ref('mekanik klavye')
const trendyolLoading = ref(false)
const trendyolError = ref<string | null>(null)
const trendyolData = ref<TrendyolResponse | null>(null)
const showRawJson = ref(false)

const trendyolPresets = ['mekanik klavye', 'kahve makinesi', 'bluetooth kulaklık']

async function runTokenLens() {
  lensLoading.value = true
  lensError.value = null
  try {
    lensData.value = await $fetch<TokenLensResponse>('/api/token-lens', {
      method: 'POST',
      body: { url: targetUrl.value, onlyMainContent: onlyMainContent.value },
    })
  } catch (err: any) {
    lensError.value = err?.data?.statusMessage || err?.message || 'Request failed.'
  } finally {
    lensLoading.value = false
  }
}

async function runTrendyolSearch() {
  trendyolLoading.value = true
  trendyolError.value = null
  try {
    trendyolData.value = await $fetch<TrendyolResponse>('/api/trendyol', {
      method: 'POST',
      body: { query: trendyolQuery.value },
    })
  } catch (err: any) {
    trendyolError.value = err?.data?.statusMessage || err?.message || 'Request failed.'
  } finally {
    trendyolLoading.value = false
  }
}

const curlSnippet = computed(() => {
  if (activeTab.value === 'lens') {
    return `curl -X POST https://api.datafor.dev/v1/run \\\n  -H "x-api-key: $DATAFOR_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"script_name":"url_scraper","params":{"url":"${targetUrl.value}","formats":["markdown"],"only_main_content":${onlyMainContent.value}}}'`
  }
  return `curl -X POST https://api.datafor.dev/v1/run \\\n  -H "x-api-key: $DATAFOR_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"script_name":"trendyol_search","params":{"query":"${trendyolQuery.value}","pages":1}}'`
})

const tsSnippet = computed(() => {
  const payload =
    activeTab.value === 'lens'
      ? `{ script_name: 'url_scraper', params: { url: '${targetUrl.value}', formats: ['markdown'], only_main_content: ${onlyMainContent.value} } }`
      : `{ script_name: 'trendyol_search', params: { query: '${trendyolQuery.value}', pages: 1 } }`

  return `const res = await fetch('https://api.datafor.dev/v1/run', {\n  method: 'POST',\n  headers: { 'x-api-key': process.env.DATAFOR_API_KEY!, 'Content-Type': 'application/json' },\n  body: JSON.stringify(${payload}),\n});\nconst { result, cost, balance_after } = await res.json();`
})

async function copyCode(label: string, text: string) {
  await navigator.clipboard.writeText(text)
  copied.value = label
  setTimeout(() => {
    if (copied.value === label) copied.value = null
  }, 1800)
}

function formatNumber(n: number | null | undefined): string {
  return typeof n === 'number' ? n.toLocaleString('en-US') : '-'
}

function formatTry(n: number | null | undefined): string {
  return typeof n === 'number' ? `${n.toLocaleString('tr-TR')} TL` : '-'
}
</script>

<template>
  <div class="min-h-screen bg-slate-950 text-slate-100 antialiased">
    <header class="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div>
          <div class="flex items-center gap-2.5">
            <span class="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-sm font-bold text-emerald-400 ring-1 ring-emerald-500/30">
              df
            </span>
            <h1 class="text-lg font-semibold tracking-tight text-white">datafor.dev Token Lens</h1>
          </div>
          <p class="mt-0.5 text-xs text-slate-400">
            Measure live LLM token savings &amp; inspect structured Trendyol e-commerce JSON in one Nuxt 3 + TypeScript app
          </p>
        </div>

        <nav class="flex rounded-lg bg-slate-900 p-1 ring-1 ring-slate-800" aria-label="Demo mode">
          <button
            type="button"
            class="rounded-md px-3.5 py-1.5 text-xs font-medium transition"
            :class="activeTab === 'lens' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'"
            @click="activeTab = 'lens'"
          >
            1. Token Savings Lens (url_scraper)
          </button>
          <button
            type="button"
            class="rounded-md px-3.5 py-1.5 text-xs font-medium transition"
            :class="activeTab === 'trendyol' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'"
            @click="activeTab = 'trendyol'"
          >
            2. Trendyol Explorer (trendyol_search)
          </button>
        </nav>
      </div>
    </header>

    <main class="mx-auto max-w-6xl space-y-6 px-5 py-7">
      <!-- TAB 1: TOKEN SAVINGS LENS -->
      <section v-if="activeTab === 'lens'" class="space-y-5">
        <form
          class="rounded-xl border border-slate-800 bg-slate-900/70 p-4 shadow-sm"
          @submit.prevent="runTokenLens"
        >
          <div class="flex flex-col gap-3 sm:flex-row">
            <label class="sr-only" for="target-url">Public URL to inspect</label>
            <input
              id="target-url"
              v-model="targetUrl"
              type="url"
              required
              placeholder="https://example.com"
              class="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              :disabled="lensLoading"
              class="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              {{ lensLoading ? 'Measuring...' : 'Run url_scraper (1 credit)' }}
            </button>
          </div>

          <div class="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
            <div class="flex flex-wrap items-center gap-2">
              <span>Presets:</span>
              <button
                v-for="p in urlPresets"
                :key="p.url"
                type="button"
                class="rounded-md border border-slate-700/80 bg-slate-950 px-2.5 py-1 text-slate-300 hover:border-emerald-500/60 hover:text-white"
                @click="targetUrl = p.url; runTokenLens()"
              >
                {{ p.label }}
              </button>
            </div>
            <label class="inline-flex cursor-pointer items-center gap-2">
              <input v-model="onlyMainContent" type="checkbox" class="accent-emerald-500" />
              <span>only_main_content</span>
            </label>
          </div>
        </form>

        <p v-if="lensError" role="alert" class="rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
          {{ lensError }}
        </p>

        <div v-if="lensData" class="space-y-5">
          <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div class="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <p class="text-xs text-slate-400">Raw HTML Tokens (~4 ch/tok)</p>
              <p class="mt-1 text-2xl font-bold text-slate-200">{{ formatNumber(lensData.rawTokens) }}</p>
              <p class="mt-0.5 text-xs text-slate-500">{{ formatNumber(lensData.rawBytes) }} bytes</p>
            </div>
            <div class="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4">
              <p class="text-xs text-emerald-300">datafor.dev Clean Markdown</p>
              <p class="mt-1 text-2xl font-bold text-emerald-400">{{ formatNumber(lensData.cleanTokens) }}</p>
              <p class="mt-0.5 text-xs text-emerald-300/70">{{ formatNumber(lensData.cleanBytes) }} bytes</p>
            </div>
            <div class="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <p class="text-xs text-slate-400">Token Reduction</p>
              <p class="mt-1 text-2xl font-bold text-white">
                {{ lensData.reductionFactor ? `${lensData.reductionFactor}x fewer` : 'N/A' }}
              </p>
              <p class="mt-0.5 text-xs text-emerald-400">
                {{ lensData.savingsPct !== null ? `${lensData.savingsPct}% saved` : 'Direct HTML fetch blocked by origin' }}
              </p>
            </div>
            <div class="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <p class="text-xs text-slate-400">Run Telemetry</p>
              <p class="mt-1 text-2xl font-bold text-white">{{ lensData.workerDurationMs ?? lensData.latencyMs }} ms</p>
              <p class="mt-0.5 text-xs text-slate-400">
                Cost: {{ lensData.cost }} cr · Balance: {{ formatNumber(lensData.balanceAfter) }}
              </p>
            </div>
          </div>

          <div class="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div class="mb-2 flex items-center justify-between">
              <h2 class="text-sm font-semibold text-white">Clean Markdown Returned for AI Agents</h2>
              <span class="font-mono text-xs text-slate-500">id: {{ lensData.correlationId }}</span>
            </div>
            <pre class="max-h-96 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-200 whitespace-pre-wrap">{{ lensData.markdown }}</pre>
          </div>
        </div>
      </section>

      <!-- TAB 2: TRENDYOL EXPLORER -->
      <section v-else class="space-y-5">
        <form
          class="rounded-xl border border-slate-800 bg-slate-900/70 p-4 shadow-sm"
          @submit.prevent="runTrendyolSearch"
        >
          <div class="flex flex-col gap-3 sm:flex-row">
            <label class="sr-only" for="trendyol-query">Trendyol search query</label>
            <input
              id="trendyol-query"
              v-model="trendyolQuery"
              type="text"
              required
              placeholder="e.g. mekanik klavye"
              class="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              :disabled="trendyolLoading"
              class="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              {{ trendyolLoading ? 'Searching...' : 'Run trendyol_search (1 credit)' }}
            </button>
          </div>

          <div class="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
            <div class="flex flex-wrap items-center gap-2">
              <span>Presets:</span>
              <button
                v-for="q in trendyolPresets"
                :key="q"
                type="button"
                class="rounded-md border border-slate-700/80 bg-slate-950 px-2.5 py-1 text-slate-300 hover:border-emerald-500/60 hover:text-white"
                @click="trendyolQuery = q; runTrendyolSearch()"
              >
                {{ q }}
              </button>
            </div>
            <label class="inline-flex cursor-pointer items-center gap-2">
              <input v-model="showRawJson" type="checkbox" class="accent-emerald-500" />
              <span>Show normalized JSON</span>
            </label>
          </div>
        </form>

        <p v-if="trendyolError" role="alert" class="rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
          {{ trendyolError }}
        </p>

        <div v-if="trendyolData" class="space-y-5">
          <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div class="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <p class="text-xs text-slate-400">Matches Returned</p>
              <p class="mt-1 text-2xl font-bold text-white">{{ formatNumber(trendyolData.summary.totalProducts) }}</p>
              <p class="mt-0.5 text-xs text-slate-500">Total catalog: {{ formatNumber(trendyolData.summary.totalResults) }}</p>
            </div>
            <div class="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4">
              <p class="text-xs text-emerald-300">Cheapest Listing</p>
              <p class="mt-1 text-2xl font-bold text-emerald-400">{{ formatTry(trendyolData.summary.cheapestPrice) }}</p>
              <p class="mt-0.5 text-xs text-emerald-300/70">Median: {{ formatTry(trendyolData.summary.medianPrice) }}</p>
            </div>
            <div class="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <p class="text-xs text-slate-400">Highest Listing</p>
              <p class="mt-1 text-2xl font-bold text-white">{{ formatTry(trendyolData.summary.mostExpensivePrice) }}</p>
              <p class="mt-0.5 text-xs text-slate-500">Page 1 snapshot</p>
            </div>
            <div class="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <p class="text-xs text-slate-400">Run Telemetry</p>
              <p class="mt-1 text-2xl font-bold text-white">{{ trendyolData.latencyMs }} ms</p>
              <p class="mt-0.5 text-xs text-slate-400">
                Cost: {{ trendyolData.cost }} cr · Balance: {{ formatNumber(trendyolData.balanceAfter) }}
              </p>
            </div>
          </div>

          <pre
            v-if="showRawJson"
            class="max-h-96 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-emerald-300"
          >{{ JSON.stringify(trendyolData.products, null, 2) }}</pre>

          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <article
              v-for="item in trendyolData.products"
              :key="item.id || item.title"
              class="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-4 transition hover:border-slate-700"
            >
              <div>
                <div class="flex items-start justify-between gap-2">
                  <span class="rounded bg-slate-800 px-2 py-0.5 text-xs font-medium text-emerald-400">
                    {{ item.brand || 'Brand' }}
                  </span>
                  <span v-if="item.ratingScore" class="text-xs text-amber-300">
                    ★ {{ item.ratingScore }} <span v-if="item.ratingCount" class="text-slate-500">({{ item.ratingCount }})</span>
                  </span>
                </div>
                <h3 class="mt-2 line-clamp-2 text-sm font-medium text-white">{{ item.title }}</h3>
              </div>

              <div class="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3">
                <span class="text-base font-bold text-emerald-400">{{ formatTry(item.price) }}</span>
                <a
                  v-if="item.url"
                  :href="item.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-xs font-medium text-slate-300 underline decoration-slate-600 underline-offset-4 hover:text-white"
                >
                  Open listing →
                </a>
              </div>
            </article>
          </div>
        </div>
      </section>

      <!-- COPYABLE DEV SNIPPETS -->
      <section class="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Run This Exact Call Yourself (1 credit)
          </h2>
          <div class="flex gap-2">
            <button
              type="button"
              class="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-300 hover:border-emerald-500 hover:text-white"
              @click="copyCode('curl', curlSnippet)"
            >
              {{ copied === 'curl' ? 'Copied curl!' : 'Copy curl' }}
            </button>
            <button
              type="button"
              class="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-300 hover:border-emerald-500 hover:text-white"
              @click="copyCode('ts', tsSnippet)"
            >
              {{ copied === 'ts' ? 'Copied TypeScript!' : 'Copy TypeScript' }}
            </button>
          </div>
        </div>
        <pre class="mt-3 overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-300">{{ tsSnippet }}</pre>
      </section>
    </main>
  </div>
</template>
