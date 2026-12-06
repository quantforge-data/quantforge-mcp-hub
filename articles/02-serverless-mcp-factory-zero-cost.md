# Shipping 16 Deterministic AI/MCP Tools Across 7 Tracks at $0/Month Edge Infra: Dual-Channel Cloudflare Workers + Apify Standby Architecture & 6 Real Production Pitfalls

> How we deployed 10 zero-auth Streamable HTTP MCP servers (Official MCP Registry 10/10, Glama A×7/B×3) and 15 Apify Store PPE Actors on Cloudflare Workers Free Tier ($0/mo) and the 6 real bugs we hit.

Over the last sprint, we built and shipped a portfolio of **12 deterministic data and utility tools spanning 6 completely different categories**—Quant/Trading math & feeds, Document/RAG utilities, U.S. Federal Regulatory feeds (SEC Form D, OpenFDA, Federal Register), RSS/Atom aggregation, Technical SEO/`llms.txt` auditing, and Corporate Domain DNS/RDAP deliverability auditing—while keeping **recurring cloud infrastructure cost at exactly $0.00/month**.

Rather than keeping our mistakes behind closed doors, this post lays out the exact **Dual-Channel architecture** (Cloudflare Workers Free Tier + Apify Store Actors) and **6 real production traps** we discovered only after pushing live traffic.

- **Public GitHub Content Hub (10 MCP Configs, Examples & 4 BYOK n8n Templates)**: https://github.com/quantforge-data/quantforge-mcp-hub
- **Live Web Hub (`/llms.txt` + all 10 zero-auth MCP URLs)**: https://quantforge-hub.ryu-7f5.workers.dev
- **Apify Creator Storefront (15 PPE Actors)**: https://apify.com/quantforge_data

---

## 1. The Dual-Channel Architecture ($0/Month Fixed Cost)

Early on, we noticed a sharp trade-off between two distribution channels:
- **Bare Cloudflare Workers** give developers instant zero-friction access (`claude mcp add --transport http ...`, 1ms cold start, zero login, zero card), but have no built-in marketplace search, dataset storage, scheduling UI, or usage billing.
- **Apify Store** provides built-in Actor search, Pay-Per-Event (PPE) monetization, `mcp.apify.com` integration, Schedules, Webhooks, and CSV/JSON/Parquet Datasets—but has a cold-start discovery problem ("Publishing your Actor is not enough to bring users") and requires an account token to test.

So we paired both channels from a **single shared zero-dependency Web-Standards JS engine** (`fetch`, `URL`, `crypto.subtle`):

```text
Shared Zero-Dependency ESM Engine (Web Standards)
   ├── Channel 1: Cloudflare Workers Free Tier ($0.00/mo)
   │     ├── 7 Zero-Auth Streamable HTTP MCP Servers (protocol 2025-03-26)
   │     ├── Edge Cron -> Workers KV Snapshots (128 / 1,000 daily writes = 12.8%)
   │     └── Unified Product Hub + /llms.txt + /sitemap.xml + /connectors
   │
   └── Channel 2: Apify Store Actors (256 MB Cap, LIMITED_PERMISSIONS)
         ├── 11 Actors (Pay-Per-Event: $0.001 - $0.005 / record, FREE/BRONZE/SILVER/GOLD)
         ├── Standby MCP + Scheduled Datasets + Webhooks + n8n templates
         └── Thin Python/Node wrappers streaming prebuilt Edge KV JSONL snapshots
```

### Actual Free-Tier Budget Consumption (Measured Live)
- **Cloudflare Workers**: 100,000 req/day free tier, 10ms CPU, `$0` egress. Currently using **9 core Workers + 1 Hub Worker** well inside the 100-script limit.
- **Cloudflare Workers KV**: 100,000 reads/day, 1,000 writes/day, 1 GB free tier. Our scheduled Cron snapshot producers consume **128 / 1,000 daily writes (12.8%)**:
  - `challenge-snapshots` (hourly Crypto Perp + hourly Polymarket + 6h SEC Form 4): `104` writes/day
  - `sec-form-d-snapshots` (`35 */6 * * *`): `8` writes/day
  - `openfda-recall-snapshots` (`40 */6 * * *`, 75 latest Drug/Food/Device recalls): `8` writes/day
  - `federal-register-snapshots` (`45 */6 * * *`, 60 latest rules/notices): `8` writes/day

---

## 2. Six Real Production Pitfalls We Hit (And How We Fixed Each)

### Pitfall 1: Bybit CloudFront HTTP 403 Geo-Block from Cloudflare Edge & OKX 429s
When our hourly `crypto-perp-funding-arb` Cron ran inside Cloudflare's edge network, Bybit's CloudFront distribution returned:
`HTTP 403: The Amazon CloudFront distribution is configured to block access from your country` (in 15ms), and shared edge IPs occasionally triggered HTTP 429 on OKX.

**Fix — Graceful Venue Degradation**: Never fail a multi-venue snapshot job because one venue blocks an edge PoP. Our snapshot producer isolates each venue's fetch, records explicit `live_venues: ["hyperliquid", "okx"]` and `degraded_venues: ["bybit"]` with per-venue `http_status` and `error` fields in `summary.json`, and continues publishing cross-venue spreads (in our 2026-12-06 empirical probe: Hyperliquid `179` contracts + OKX `544` contracts yielded `145` cross-venue matched symbols with zero downtime).

### Pitfall 2: Cross-Venue Ticker Collisions (`PURR` 114x Price Mismatch)
Naive cross-exchange perpetual arbitrage code joins contracts by canonical symbol string (`BTC`, `ETH`, `SOL`). On live data, we caught two completely different underlying assets sharing the ticker **`PURR`**, with a **114x mark-price discrepancy** between venues. Without a guard, that produces absurd bogus basis and carry signals.

**Fix — Mark-Price Ratio Sanity Guard**: Every cross-venue match now enforces `0.80 <= venueA_mark / venueB_mark <= 1.25`. Out-of-range pairs are rejected and counted transparently in `price_mismatch_rejections_count` (1 rejection logged on our live snapshot).

### Pitfall 3: Polymarket `negRiskAugmented: true` Fake Underrounds (and Kalshi ToS Sec 3.1)
When scanning multi-outcome NegRisk prediction markets for sum-of-probabilities `< 1.0` (underrounds), we found that Polymarket events flagged `negRiskAugmented: true` include an inactive placeholder `"Other"` bucket. Summing the visible active outcomes makes `price_sum < 1.0` even though no riskless arbitrage exists.

**Fix**: We compute an explicit `is_complete_outcome_set` boolean on every multi-outcome basket and expose `exclude_augmented: true` as a first-class filter (empirical snapshot: 40 active events → 1,401 records, 14 multi-outcome baskets, 6 underrounds, 963 two-sided books). We also explicitly exclude Kalshi (`kalshi_excluded: true`) after reviewing Kalshi Developer Agreement Sec 3.1, which prohibits caching, aggregation, redistribution, and AI training.

### Pitfall 4: Apify Dataset Schema Strictness × `finally { await Actor.exit(); }` Silent Data Loss
This was the nastiest debugging lesson of the sprint. On `rss-atom-ai-digest-reader`, our initial `dataset_schema.json` declared `"podcast_duration": { "type": "string" }`. When a regular blog RSS item had `podcast_duration: null`, Apify's Dataset API threw HTTP 400 `schema-validation-error`.

Because our Actor used:
```js
try {
  // ... Actor.pushData(items) throws 400
} finally {
  await Actor.exit(); // <-- SWALLOWED THE EXCEPTION!
}
```
Apify reported the run as **`SUCCEEDED (exitCode 0)` with an empty `[]` dataset**!

**Fix**:
1. Declare all nullable properties in `dataset_schema.json` as JSON Schema union types (`["string", "null"]`, `["integer", "null"]`).
2. Replace `finally { await Actor.exit(); }` with explicit `try { ... await Actor.exit(); } catch (err) { await Actor.fail(err.message); }`.
3. Never trust exit code `0` alone—always run `apify-cli call --output-dataset` and assert non-empty records after every push.

### Pitfall 5: Hidden `4096 MB` Default Memory Cap & Pre-PPE `Actor.charge()` Truncation
Two Apify-specific traps we caught via direct `GET /v2/acts/{slug}` audits:
- Even if `actor.json` specifies `minMemoryMbytes: 128` and `maxMemoryMbytes: 512`, Apify's API still defaults `defaultRunOptions.memoryMbytes` to **`4096` MB** and `actorStandby.memoryMbytes` to **`1024` MB**. Under Apify's PPE profit formula (`profit = 0.8 * revenue - platform costs`), running a lightweight JSON filter Actor at 4 GB burns **8x–16x** more platform compute than necessary. Pinning both `defaultRunOptions` and `actorStandby` to **`256 MB`** plus `apify-actor-start: $0.00005` fixed the unit economics cleanly.
- Before monetization is turned on for an Actor, calling `Actor.charge()` doesn't throw—it silently returns `charged_count=0, event_charge_limit_reached=False`. If you slice your output array by `charged_count`, you return zero items! Checking `Actor.get_charging_manager().get_pricing_info().is_pay_per_event` first prevents accidental truncation.

### Pitfall 6: Apify's 5-Actors/24h Publication Cap & Official MCP Registry Org Bug `#1468`
When rolling out Wave 3 (6 new Actors in one day), pushing the 6th public listing returned `HTTP 400 daily-publication-limit-exceeded` (5 public Actors / 24h cap). Because every utility already shipped Dual-Channel, **5 of those 6 Wave 3 tools went live immediately on Day 0 as zero-auth Cloudflare Workers MCP servers**, while the Apify builds stay pre-verified (`256 MB`, `LIMITED_PERMISSIONS`) in queue for the 24h window reset.

Similarly, when preparing Official MCP Registry manifests (`description <= 100` chars), we confirmed a documented upstream bug (`modelcontextprotocol/registry#1468`): interactive `mcp-publisher login github` cannot publish to GitHub Organization namespaces—only personal namespaces (`io.github.<user>/*`) work via device flow unless you use a `read:org` PAT or GitHub Actions OIDC.

---

## 3. Try All 10 Live Zero-Auth MCP Servers Right Now

No API key, no `npm install`, no Docker:

```bash
claude mcp add --transport http doc-to-llm https://doc-to-llm-markdown-mcp.ryu-7f5.workers.dev/mcp
claude mcp add --transport http dataset-etl https://dataset-etl-dedupe-normalizer.ryu-7f5.workers.dev/mcp
claude mcp add --transport http rss-digest https://rss-atom-ai-digest-reader.ryu-7f5.workers.dev/mcp
claude mcp add --transport http seo-llms-auditor https://website-seo-llms-sitemap-auditor.ryu-7f5.workers.dev/mcp
claude mcp add --transport http tech-sec-auditor https://tech-stack-security-headers-auditor.ryu-7f5.workers.dev/mcp
claude mcp add --transport http domain-dns https://domain-dns-rdap-deliverability-auditor.ryu-7f5.workers.dev/mcp
claude mcp add --transport http openfda-recalls https://openfda-recall-snapshots.ryu-7f5.workers.dev/mcp
claude mcp add --transport http federal-register https://federal-register-snapshots.ryu-7f5.workers.dev/mcp
claude mcp add --transport http quant-risk-calc https://quant-arb-risk-calc-mcp.ryu-7f5.workers.dev/mcp
claude mcp add --transport http academic-papers https://academic-research-papers-mcp.ryu-7f5.workers.dev/mcp
```

Full catalog, `curl`/Python/Node examples, and 4 BYOK n8n workflow templates: https://github.com/quantforge-data/quantforge-mcp-hub (and Web Hub: https://quantforge-hub.ryu-7f5.workers.dev). If you've hit other Cloudflare Workers or Apify Standby MCP edge cases in production, I'd love to compare notes in the comments.
