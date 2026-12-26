import { createError } from 'h3'

export interface DataforEnvelope<T = Record<string, unknown>> {
  correlation_id: string
  transaction_id: string
  script_name: string
  cost: number
  balance_after: number
  result: T
}

const PRIVATE_HOST_RE =
  /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.0\.0\.0|\[::1\]|172\.(1[6-9]|2\d|3[01])\.)/i

export function assertPublicHttpUrl(rawUrl: string): URL {
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'Invalid URL format.' })
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw createError({ statusCode: 400, statusMessage: 'Only http:// and https:// URLs are allowed.' })
  }
  if (PRIVATE_HOST_RE.test(parsed.hostname) || parsed.hostname.endsWith('.local')) {
    throw createError({ statusCode: 400, statusMessage: 'Private or local network URLs are blocked.' })
  }
  return parsed
}

export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4))
}

export async function runDataforScript<T = Record<string, unknown>>(
  apiKey: string,
  scriptName: string,
  params: Record<string, unknown>,
): Promise<DataforEnvelope<T>> {
  if (!apiKey) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Server missing DATAFOR_API_KEY in .env.',
    })
  }

  const res = await fetch('https://api.datafor.dev/v1/run', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ script_name: scriptName, params }),
  })

  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw createError({
      statusCode: res.status === 400 || res.status === 401 || res.status === 402 || res.status === 429 ? res.status : 502,
      statusMessage: `datafor.dev HTTP ${res.status}: ${body.slice(0, 220)}`,
    })
  }

  return (await res.json()) as DataforEnvelope<T>
}
