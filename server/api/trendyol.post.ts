import { z } from 'zod'
import { runDataforScript } from '../utils/datafor'

const bodySchema = z.object({
  query: z.string().trim().min(2).max(120),
})

interface RawTrendyolProduct {
  rank?: number
  id?: number | string
  title?: string
  brand?: string
  url?: string
  image?: string
  price?: number | { current?: number; selling?: number; original?: number }
  selling_price?: number
  discounted_price?: number
  rating?: number | { average?: number; score?: number; count?: number }
  rating_score?: number
  rating_count?: number
  merchant?: string | { name?: string }
  merchant_name?: string
}

interface TrendyolSearchResult {
  ok: boolean
  metadata?: {
    query?: string
    total_products?: number
    total_results?: number
    scraped_at?: string
  }
  summary?: {
    total_products?: number
    total_results?: number
    cheapest_price?: number
    most_expensive_price?: number
  }
  products?: RawTrendyolProduct[]
}

function readPrice(p: RawTrendyolProduct): number | null {
  if (typeof p.discounted_price === 'number') return p.discounted_price
  if (typeof p.selling_price === 'number') return p.selling_price
  if (typeof p.price === 'number') return p.price
  if (p.price && typeof p.price === 'object') {
    return p.price.current ?? p.price.selling ?? p.price.original ?? null
  }
  return null
}

function readRating(p: RawTrendyolProduct): { score: number | null; count: number | null } {
  if (typeof p.rating === 'object' && p.rating !== null) {
    return {
      score: p.rating.average ?? p.rating.score ?? null,
      count: p.rating.count ?? p.rating_count ?? null,
    }
  }
  return {
    score: typeof p.rating === 'number' ? p.rating : (p.rating_score ?? null),
    count: p.rating_count ?? null,
  }
}

export default defineEventHandler(async (event) => {
  const parsedBody = bodySchema.safeParse(await readBody(event))
  if (!parsedBody.success) {
    throw createError({ statusCode: 400, statusMessage: 'Please enter a search query (2-120 chars).' })
  }

  const config = useRuntimeConfig(event)
  const startedAt = Date.now()
  const response = await runDataforScript<TrendyolSearchResult>(config.dataforApiKey, 'trendyol_search', {
    query: parsedBody.data.query,
    pages: 1,
  })

  const rawProducts = response.result?.products ?? []
  const products = rawProducts.slice(0, 12).map((p) => {
    const rating = readRating(p)
    const merchant = typeof p.merchant === 'string' ? p.merchant : (p.merchant?.name ?? p.merchant_name ?? null)
    return {
      rank: p.rank ?? null,
      id: String(p.id ?? ''),
      title: p.title ?? 'Untitled product',
      brand: p.brand ?? null,
      url: p.url ?? null,
      image: p.image ?? null,
      price: readPrice(p),
      ratingScore: rating.score,
      ratingCount: rating.count,
      merchant,
    }
  })

  const numericPrices = products.map((p) => p.price).filter((v): v is number => typeof v === 'number').sort((a, b) => a - b)
  const medianPrice = numericPrices.length
    ? numericPrices[Math.floor(numericPrices.length / 2)]
    : null

  return {
    query: parsedBody.data.query,
    latencyMs: Date.now() - startedAt,
    cost: response.cost,
    balanceAfter: response.balance_after,
    correlationId: response.correlation_id,
    summary: {
      totalProducts: response.result?.summary?.total_products ?? rawProducts.length,
      totalResults: response.result?.summary?.total_results ?? null,
      cheapestPrice: response.result?.summary?.cheapest_price ?? numericPrices[0] ?? null,
      medianPrice,
      mostExpensivePrice: response.result?.summary?.most_expensive_price ?? numericPrices[numericPrices.length - 1] ?? null,
    },
    products,
  }
})
