# datafor.dev Token Lens & Trendyol Explorer

A focused **Nuxt 3 + Vue 3 + TypeScript** developer demo built with the [datafor.dev](https://datafor.dev) API (`POST /v1/run`).

## What it demonstrates

1. **Token Savings Lens (`url_scraper`, 1 credit):** Compares raw HTML size & estimated LLM token count (`~4 chars/token`) against clean Markdown returned by `datafor.dev` (`only_main_content: true`), plus live latency, credit cost, and remaining balance.
2. **Trendyol Live Price & Rating Explorer (`trendyol_search`, 1 credit):** Queries Trendyol products in structured JSON, computes cheapest/median/highest prices, and renders a clean product grid with raw JSON inspection.
3. **Copyable Snippets:** Every query generates ready-to-run `curl` and TypeScript snippets using `$DATAFOR_API_KEY`.

## Quick start (< 2 minutes)

```bash
git clone https://github.com/emrahtepe/datafor-token-lens.git
cd datafor-token-lens
npm install
cp .env.example .env
# Add your free API key from https://app.datafor.dev/api-keys into .env
npm run dev
```

Open `http://localhost:3000`.

## Security & Architecture Notes

- **Server-only API key:** `DATAFOR_API_KEY` is read exclusively in Nitro server routes via `runtimeConfig` and never sent to the browser.
- **Input & SSRF validation:** All inputs are validated with `zod`; `url_scraper` targets are restricted to public `http://` / `https://` hosts (blocking `localhost` and RFC 1918 private IP ranges).
- **HTTP security headers:** Configured via `routeRules` (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).

## Built by

[Emrah Tepe](https://emrahtepe.com) — Senior Frontend Developer (Vue 3, Nuxt, Angular, TypeScript)
