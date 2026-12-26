import { z } from 'zod'
import { assertPublicHttpUrl, estimateTokens, runDataforScript } from '../utils/datafor'

const bodySchema = z.object({
  url: z.string().trim().min(4).max(2048),
  onlyMainContent: z.boolean().optional().default(true),
})

interface UrlScraperResult {
  ok: boolean
  metadata?: {
    url?: string
    duration_ms?: number
    scraped_at?: string
  }
  markdown?: string
}

export default defineEventHandler(async (event) => {
  const parsedBody = bodySchema.safeParse(await readBody(event))
  if (!parsedBody.success) {
    throw createError({ statusCode: 400, statusMessage: 'Please enter a valid URL.' })
  }

  const targetUrl = assertPublicHttpUrl(parsedBody.data.url).toString()
  const config = useRuntimeConfig(event)
  const startedAt = Date.now()

  const [rawHtmlResult, dataforResponse] = await Promise.all([
    fetch(targetUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; datafor-token-lens/1.0)' },
      signal: AbortSignal.timeout(12_000),
    })
      .then(async (r) => (r.ok ? await r.text() : ''))
      .catch(() => ''),
    runDataforScript<UrlScraperResult>(config.dataforApiKey, 'url_scraper', {
      url: targetUrl,
      formats: ['markdown'],
      only_main_content: parsedBody.data.onlyMainContent,
    }),
  ])

  const markdown = dataforResponse.result?.markdown ?? ''
  const cleanBytes = Buffer.byteLength(markdown, 'utf8')
  const cleanTokens = estimateTokens(markdown)
  const rawBytes = rawHtmlResult ? Buffer.byteLength(rawHtmlResult, 'utf8') : null
  const rawTokens = rawHtmlResult ? estimateTokens(rawHtmlResult) : null
  const reductionFactor = rawTokens && cleanTokens > 0 ? Number((rawTokens / cleanTokens).toFixed(1)) : null
  const savingsPct = rawTokens && rawTokens > 0 ? Math.max(0, Math.round((1 - cleanTokens / rawTokens) * 100)) : null

  return {
    url: targetUrl,
    onlyMainContent: parsedBody.data.onlyMainContent,
    latencyMs: Date.now() - startedAt,
    workerDurationMs: dataforResponse.result?.metadata?.duration_ms ?? null,
    cost: dataforResponse.cost,
    balanceAfter: dataforResponse.balance_after,
    correlationId: dataforResponse.correlation_id,
    rawBytes,
    rawTokens,
    cleanBytes,
    cleanTokens,
    reductionFactor,
    savingsPct,
    markdown,
  }
})
