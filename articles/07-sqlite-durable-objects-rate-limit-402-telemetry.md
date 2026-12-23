---
title: "Why new Map() Rate Limits Fail on Cloudflare Workers (and Our $0 SQLite DO Fix)"
published: true
description: "Replacing isolate-local Map rate limits with a $0 SQLite Durable Object, non-sampled 402 funnel telemetry, zero-cost /health checks, and UTM allowlisting."
tags: cloudflare, serverless, mcp, telemetry
---

Most tutorials for adding a rate limit to a Cloudflare Worker still show the same ten-line pattern: drop a module-scope `const buckets = new Map()` at the top of `index.js`, increment a counter per IP, and read Cloudflare's GraphQL analytics later to see how many real users hit your API.

When we audited three live MCP and REST Workers (`rss-atom-ai-digest-reader`, `domain-dns-rdap-deliverability-auditor`, and `academic-research-papers-mcp`) running on the `$0.00/mo` Workers Free tier, that default setup broke on three fronts at once: isolate evictions silently wiped per-IP daily quotas, raw GraphQL request counts (`~28,859 req/7d` across the three scripts) were too noisy to separate tool calls from crawlers and probes, and a denylist-based UTM filter let `38` unverified `ai-powered` hits pass as "external" traffic alongside only `11` verified referrals.

We replaced the in-memory `Map` with a single SQLite-backed Durable Object (`EdgeGuardDO`) on the Workers Free tier, added non-sampled daily funnel counters without touching DO quota on `/health` probes, standardized our HTTP `402` / MCP `-32002` error contract, and switched referral tracking to a strict allowlist. Here is the exact code, the free-tier budget math, and the honest trade-offs.

## 1. The `$0/mo` SQLite Durable Object budget

On the Workers Free plan, Cloudflare allows SQLite-backed Durable Objects (legacy key-value DOs are Paid-only) with daily limits resetting at `00:00 UTC`:

| Resource | Workers Free Limit | How `EdgeGuardDO` uses it |
|---|---:|---|
| Requests | `100,000 / day` | 1 DO request per free tool call (`/check-rl`) + 1 async write on `402` (`/inc`) |
| Duration | `13,000 GB-s / day` | Sub-millisecond SQLite upserts; idle hibernation incurs zero duration |
| Rows read | `5,000,000 / day` | Single primary-key lookup per call (`ip_hash`) |
| Rows written | `100,000 / day` | 1–2 upserts per tool call; lazy prune runs once per UTC day |
| SQL stored data | `5 GB` | Daily `rl_buckets` + 14-day `funnel_daily` rolling table |

Wiring it up in `wrangler.jsonc` takes six lines:

```jsonc
"durable_objects": {
  "bindings": [
    { "name": "EDGE_GUARD_DO", "class_name": "EdgeGuardDO" }
  ]
},
"migrations": [
  { "tag": "v1", "new_sqlite_classes": ["EdgeGuardDO"] }
]
```

## 2. Two tiny tables, hashed IPs, and zero-cost `/health`

Inside `EdgeGuardDO`, we keep two SQLite tables:

- `rl_buckets` stores truncated `SHA-256` IP hashes (first 16 bytes -> 32 hex chars, zero raw IP persistence) with minute (`20 req/min`) and day (`60 req/day`) counters.
- `funnel_daily` stores allowlisted event counts per UTC day (`free_calls_total`, `free_402_emitted`, `free_429_emitted`, and `polar_validate_*` for Bearer key checks).

To keep storage tiny and avoid Cron overhead, old rows are pruned lazily on the first request of each new UTC day (`DELETE FROM rl_buckets WHERE day_win < ?` and `DELETE FROM funnel_daily WHERE day < ?` with a 14-day retention window).

```javascript
_ensureSchema() {
  if (this._inited) return;
  this.ctx.storage.sql.exec(
    'CREATE TABLE IF NOT EXISTS rl_buckets (ip_hash TEXT PRIMARY KEY, min_win INTEGER NOT NULL, min_cnt INTEGER NOT NULL, day_win INTEGER NOT NULL, day_cnt INTEGER NOT NULL)'
  );
  this.ctx.storage.sql.exec(
    'CREATE TABLE IF NOT EXISTS funnel_daily (day TEXT NOT NULL, metric TEXT NOT NULL, cnt INTEGER NOT NULL, PRIMARY KEY (day, metric))'
  );
  this._inited = true;
}

_incMetric(dayStr, metric, n = 1) {
  if (!EDGE_GUARD_ALLOWED_METRICS.has(metric)) return;
  const delta = Math.max(1, Math.min(100, Math.trunc(Number(n) || 1)));
  this.ctx.storage.sql.exec(
    'INSERT INTO funnel_daily (day, metric, cnt) VALUES (?, ?, ?) ON CONFLICT(day, metric) DO UPDATE SET cnt = cnt + excluded.cnt',
    dayStr,
    metric,
    delta
  );
}
```

The subtle cost trap is uptime monitoring. If `GET /health` queries the Durable Object every time a bot, monitor, or scanner polls your root health endpoint, you burn DO requests on zero-value traffic. Instead, plain `GET /health` only checks whether the binding exists (`rl_backend: getEdgeGuardStub(env) ? 'sqlite_do' : 'memory'`). Only an explicit `GET /health?telemetry=1` reads `funnel_daily` from SQLite.

## 3. GraphQL traffic vs actual tool calls (why sampling lies)

Comparing raw Cloudflare GraphQL `cf_requests_7d` against our non-sampled `EdgeGuardDO` counters makes the gap impossible to ignore. Note the windows carefully: `cf_requests_7d` spans 7 days, whereas `EdgeGuardDO` went live on `2026-12-21` (just over 2 days of data through `2026-12-23`), and those small tool-call counts **include our own post-deploy smoke checks**:

| Worker | `cf_requests_7d` (noisy, sampled) | `cf_requests_24h` | DO `free_calls_total` (`12-21..12-23`) | DO `free_402_emitted` | DO `free_429_emitted` |
|---|---:|---:|---:|---:|---:|
| `rss-atom-ai-digest-reader` | `8,499` | `1,191` | `7` | `2` | `0` |
| `domain-dns-rdap-deliverability-auditor` | `8,428` | `1,150` | `5` | `1` | `0` |
| `academic-research-papers-mcp` | `11,932` | `1,674` | `8` | `1` | `0` |

Even accounting for the shorter 2-day window, raw Worker traffic runs above `1,150–1,674 req/24h` per endpoint while actual sandbox tool calls are in the single digits per day. Making pricing or scaling decisions from adaptive-sampled edge request totals would have been pure guesswork.

## 4. Denylist vs allowlist in UTM attribution

The exact same measurement mistake showed up on our public metrics JSON (`/lab/metrics.json`). We originally calculated `external_utm_clicks_total` with a denylist of internal sources (`lab_en`, `lab_ja`, `internal_probe`, `hub`, `self`, plus `*_unlock`).

When we inspected `utm_by_source` on `2026-12-23`, an unverified external tag (`ai-powered`) had climbed to **`38` of `49`** "external" clicks (`77.6%`), dwarfing our verified referrals (`11` total):

- `github_pages`: `5`
- `devto_en`: `3`
- `github_hub`: `3`
- `ai-powered` (unverified, slipped past denylist): `38`
- Internal sources excluded: `10` (`lab_ja=3`, `lab_en=3`, `dns_pro_unlock=2`, `kit_unlock=2`)

Switching to an explicit allowlist (`VERIFIED_OWN_CHANNEL_UTM_SOURCES`: `devto_en`, `devto_ja`, `github_pages`, `github_hub`, `n8n_template`, `glama`, `mcpso`) immediately stopped unverified query strings from inflating referral reporting.

## 5. Consistent HTTP `402` / MCP `-32002` upsell contracts (and fail-closed billing)

Once you can actually count `free_402_emitted`, the free-tier limit response needs to be consistent across both REST and MCP transports so clients can handle upgrades deterministically:

- **HTTP REST**: status `402` with `x-quantforge-upgrade-url` header and structured JSON payload containing `upgrade_url` and the exact limit that tripped.
- **MCP JSON-RPC (`POST /mcp`)**: HTTP `402` with JSON-RPC error code `-32002` (and `-32029` on rate-limit `429`), passing the identical upgrade payload inside `error.data`.
- **Fail-closed billing readiness**: on `domain-dns-rdap-deliverability-auditor`, `direct_billing_ready` and `direct_subscription.active` stay `false` unless `POLAR_ORGANIZATION_ID`, `POLAR_CHECKOUT_URL`, and `POLAR_BILLING_ACTIVE === '1'` are all explicitly set. An unverified test-mode organization never advertises itself as ready to accept live payments.

## 6. Honest trade-offs of a single global DO shard

We chose `env.EDGE_GUARD_DO.idFromName('edge_guard_v1')` — one global Durable Object per Worker — for two practical reasons: strict cross-colo quota accuracy and a single SQLite read for `/health?telemetry=1`.

The downsides are real:

1. **Cross-region latency**: requests arriving far from the DO's placement pay one extra RTT for `/check-rl`.
2. **Single-object write ceiling**: fine for free sandboxes capped at `60 req/day/IP` and single-digit daily calls, not for high-QPS public APIs. If traffic grows past hobby scale, shard `rl_buckets` by the first byte of `ip_hash` (e.g., 16 or 256 shards) while keeping daily counters aggregated asynchronously.
3. **Graceful fallback**: if the DO stub is unbound or throws, `checkFreeEdgeRateLimitAsync()` falls back to the in-memory limiter rather than taking down healthy traffic, while `/health` exposes `rl_backend: "memory"` so regressions are immediately visible.

If you want to inspect the open-source local MCP server, n8n workflow templates, or try the live endpoints:

- **Open-source MIT repo (local stdio MCP server & 7 n8n workflows)**: [github.com/quantforge-data/quantforge-mcp-hub](https://github.com/quantforge-data/quantforge-mcp-hub)
- **Cloud batch & media actors**: [apify.com/quantforge_data](https://apify.com/quantforge_data)
- **Live telemetry & engineering notes**: [quantforge-hub.quantforge-data.workers.dev/lab](https://quantforge-hub.quantforge-data.workers.dev/lab?utm_source=devto_en&utm_campaign=art7_sqlite_do)

---
*Note: All metrics, code snippets, and free-tier quotas above come directly from official Cloudflare docs and our live Worker logs. We use AI tools to help draft and organize these writeups, and verify the data and code ourselves.*
