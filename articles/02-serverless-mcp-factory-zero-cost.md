---
title: "6 Real Bugs We Hit Running Free Cloudflare Workers + Apify MCP Tools"
published: false
description: "Notes from building dual-channel MCP tools on Cloudflare Workers Free Tier ($0/mo) and Apify Store, and six production bugs we only caught after running live traffic."
tags: cloudflare, mcp, architecture, serverless
---

Over a recent sprint, we built a set of small MCP and data utilities spanning document cleanup, RSS parsing, technical SEO, corporate DNS/RDAP, and public federal feeds while keeping recurring cloud hosting costs at `$0.00/month`.

Instead of writing a glossy launch post, here is the actual setup we used (Cloudflare Workers Free Tier + Apify Store Actors) and **6 real bugs** that only showed up once live traffic hit them.

## 1. Why we split Cloudflare Workers and Apify Store

Both platforms have opposite strengths:
- **Cloudflare Workers** are instant to test (`claude mcp add --transport http ...`, ~1ms startup, no login or credit card), but they don't give you marketplace discovery, scheduled dataset storage, or usage billing out of the box.
- **Apify Store** has built-in search, Pay-Per-Event billing, Schedules, Webhooks, and CSV/JSON/Parquet exports, but requires an account token to test and suffers from cold-start discovery.

So we shared a single zero-dependency Web-Standards JS engine (`fetch`, `URL`, `crypto.subtle`) across both:

```text
Shared Zero-Dependency ESM Engine (Web Standards)
   ├── Cloudflare Workers Free Tier ($0.00/mo)
   │     ├── Zero-Auth Streamable HTTP MCP sandboxes (protocol 2025-03-26)
   │     ├── Edge Cron -> Workers KV Snapshots (128 / 1,000 daily writes = 12.8%)
   │     └── Docs Hub + /llms.txt + /sitemap.xml + /connectors
   │
   └── Apify Store Actors (256 MB Cap, LIMITED_PERMISSIONS)
         ├── Pay-Per-Event batch & scheduled runs
         ├── Standby MCP + Datasets + Webhooks + n8n templates
         └── Thin wrappers for prebuilt Edge KV JSONL snapshots
```

### Real free-tier usage we measured
- **Cloudflare Workers**: 100,000 req/day free, 10ms CPU, `$0` egress (well within the 100-script account limit).
- **Cloudflare Workers KV**: 100,000 reads/day and 1,000 writes/day free. Our original scheduled snapshot crons used **128 / 1,000 daily writes (12.8%)**:
  - `challenge-snapshots` (hourly Crypto Perp + hourly Polymarket + 6h SEC Form 4): `104` writes/day
  - `sec-form-d-snapshots` (`35 */6 * * *`): `8` writes/day
  - `openfda-recall-snapshots` (`40 */6 * * *`, 75 latest recalls): `8` writes/day
  - `federal-register-snapshots` (`45 */6 * * *`, 60 latest rules/notices): `8` writes/day

*(Update: after auditing actual demand, we later paused the low-traffic crons to save ~72 KV writes/day.)*

## 2. Six production bugs we only caught live

### Bug 1: Bybit CloudFront HTTP 403 geo-blocks from Cloudflare Edge
When our hourly `crypto-perp-funding-arb` cron ran from Cloudflare's edge network, Bybit's CloudFront distribution returned `HTTP 403: The Amazon CloudFront distribution is configured to block access from your country` in 15ms, and shared edge IPs occasionally triggered `HTTP 429` on OKX.

**Fix:** Isolate each venue's fetch so one blocked PoP never kills the whole snapshot. We record explicit `live_venues: ["hyperliquid", "okx"]` and `degraded_venues: ["bybit"]` with per-venue `http_status` and `error` fields in `summary.json`. In our live probe, Hyperliquid (`179` contracts) + OKX (`544` contracts) still yielded `145` matched symbols with zero downtime.

### Bug 2: Cross-venue ticker collisions (`PURR` had a 114x price gap)
Joining perpetual contracts across exchanges by canonical symbol (`BTC`, `ETH`, `SOL`) looks clean until two completely different assets share the same ticker. On live data, **`PURR`** showed a **114x mark-price discrepancy** between venues, which would produce nonsense carry signals.

**Fix:** Enforce `0.80 <= venueA_mark / venueB_mark <= 1.25` on every cross-venue match, and log rejected pairs in `price_mismatch_rejections_count`.

### Bug 3: Polymarket `negRiskAugmented: true` fake underrounds
When scanning multi-outcome NegRisk prediction markets for probability sums `< 1.0`, events flagged `negRiskAugmented: true` include an inactive `"Other"` placeholder bucket. Summing only visible outcomes makes `price_sum < 1.0` look like an arbitrage when none exists.

**Fix:** Compute an explicit `is_complete_outcome_set` boolean per basket and default to `exclude_augmented: true` (live snapshot: 40 active events -> 1,401 records, 14 multi-outcome baskets, 6 underrounds, 963 two-sided books). We also excluded Kalshi (`kalshi_excluded: true`) after reading Section 3.1 of the Kalshi Developer Agreement, which bars caching and redistribution.

### Bug 4: Apify dataset schema strictness + `finally { await Actor.exit(); }` silent data loss
This was the trickiest bug of the sprint. On `rss-atom-ai-digest-reader`, our initial `dataset_schema.json` declared `"podcast_duration": { "type": "string" }`. When a normal blog RSS item had `podcast_duration: null`, Apify's Dataset API threw HTTP 400 `schema-validation-error`.

Because the Actor did this:

```js
try {
  // Actor.pushData(items) throws HTTP 400
} finally {
  await Actor.exit(); // swallowed the exception!
}
```

Apify marked the run as **`SUCCEEDED (exitCode 0)` with an empty `[]` dataset**.

**Fix:**
1. Declare nullable properties in `dataset_schema.json` with JSON Schema unions (`["string", "null"]`, `["integer", "null"]`).
2. Replace `finally { await Actor.exit(); }` with explicit `try { ... await Actor.exit(); } catch (err) { await Actor.fail(err.message); }`.
3. Never trust exit code `0` alone: always run `apify-cli call --output-dataset` and assert non-empty records after pushing.

### Bug 5: Hidden `4096 MB` default memory and pre-PPE `Actor.charge()` truncation
Two Apify quirks we caught by inspecting `GET /v2/acts/{slug}` directly:
- Even if `actor.json` specifies `minMemoryMbytes: 128` and `maxMemoryMbytes: 512`, Apify's API still defaults `defaultRunOptions.memoryMbytes` to **`4096 MB`** and `actorStandby.memoryMbytes` to **`1024 MB`**. Under Pay-Per-Event (`profit = 0.8 * revenue - platform costs`), running a lightweight JSON tool at 4 GB burns 8x–16x more compute than needed. Explicitly pinning both to `256 MB` via the API fixed the margin.
- Before monetization is turned on for an Actor, calling `Actor.charge()` doesn't throw; it silently returns `charged_count=0, event_charge_limit_reached=False`. If you slice your output by `charged_count`, you output nothing. Checking `Actor.get_charging_manager().get_pricing_info().is_pay_per_event` first prevents accidental truncation.

### Bug 6: Apify's 5-Actors/24h publication cap and Official MCP Registry bug `#1468`
When publishing 6 Actors in one day, the 6th returned `HTTP 400 daily-publication-limit-exceeded` (Apify caps new public listings at 5 per 24 hours). Having the Cloudflare Workers endpoints ready let us test and share the MCP servers immediately while waiting for the 24h queue to reset.

Also, while submitting to the Official MCP Registry (`description <= 100` chars), we ran into documented issue `modelcontextprotocol/registry#1468`: interactive `mcp-publisher login github` cannot publish to GitHub Organization namespaces unless you use a `read:org` PAT, GitHub Actions OIDC, or HTTP domain verification (`/.well-known/mcp-registry-auth`).

## 3. Trying the active MCP servers

No API key, `npm install`, or Docker needed for the active free sandboxes:

```bash
claude mcp add --transport http rss-digest https://rss-atom-ai-digest-reader.quantforge-data.workers.dev/mcp
claude mcp add --transport http domain-dns https://domain-dns-rdap-deliverability-auditor.quantforge-data.workers.dev/mcp
claude mcp add --transport http academic-papers https://academic-research-papers-mcp.quantforge-data.workers.dev/mcp
claude mcp add --transport http dataset-etl https://dataset-etl-dedupe-normalizer.quantforge-data.workers.dev/mcp
```

If you need scanned PDF OCR to RAG Markdown with built-in PII redaction (`$5 / 1,000 pages`, 100% word recall across our 16-doc single-column & hybrid benchmark), try our flagship Actor directly: [**PDF to Markdown & Scanned OCR Extractor**](https://apify.com/quantforge_data/pdf-to-llm-markdown-extractor). All open-source MCP configs and 7 BYOK n8n templates live on [GitHub](https://github.com/quantforge-data/quantforge-mcp-hub). If you've hit other Cloudflare Workers or Apify Standby MCP edge cases, I'd love to hear about them in the comments.
