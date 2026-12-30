---
title: "5 Bugs We Caught Auditing a Scheduled Cloudflare Worker Before Deploy"
published: true
description: "Fixing the 50-subrequest Durable Object alarm cliff, silent Slack/Discord webhook drops, fail-open Polar re-validation, MCP 404s, and cross-product key bleed."
tags: cloudflare, serverless, webhooks, mcp
---

Most tutorials for building a scheduled SaaS monitor on Cloudflare Workers and Durable Objects leave you with the same clean sketch: store each customer's watches in SQLite, wake up in `alarm()` to fetch every due target in a loop, POST a JSON payload to the customer's webhook URL, and pause polling if a daily license check returns HTTP `401`.

When we audited our staged stateful DNS and RSS change-monitor Worker (`quantforge-watch-worker`) against the real `$0.00/mo` Workers Free limits before deploying it, all five parts of that sketch broke under edge cases that our original 7-test smoke suite never touched. None required a paid plan to fix, and every single one would have caused silent data loss, zombie polling, or broken client setup in production.

Here are the five bugs we found, the exact patches we shipped (now verified by 10 real SQLite unit tests using `node:sqlite`), and the honest trade-offs that remain.

## 1. The 50-subrequest cliff and alarm herding

Each domain DNS watch issues **4 DoH lookups** (`TXT`, `_dmarc`, `MX`, `default._bimi`) plus **1 optional webhook POST** — up to 5 outbound subrequests per watch. On Cloudflare Workers Free, a single invocation gets **50 external subrequests** total.

Our original `alarm()` ran an unbounded `SELECT` with no `ORDER BY` and processed every due watch in one turn. With 13+ due DNS watches, watch #13 threw past the subrequest ceiling, got caught and marked `last_status='error'`, and had its `next_run_at` reset to `nowMs + interval` — herding the whole batch onto the exact same future timestamp so the tail starved forever.

We capped each alarm invocation at `MAX_WATCHES_PER_ALARM = 8` (at most 40 subrequests), reserved `subrequestsLeft = 45`, ordered oldest-first, added deterministic jitter (`0..30s`), and scheduled a 60-second continuation alarm whenever a backlog remains:

```javascript
const MAX_WATCHES_PER_ALARM = 8; // <= 8 DNS watches * 4 DoH + 1 webhook = 40 subrequests (< 50 Free limit)

function deterministicJitterMs(id) {
  let h = 0;
  const s = String(id || '');
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return (h % 31) * 1000;
}

// Inside alarm(): oldest due watches first, bounded subrequest budget
let subrequestsLeft = 45;
const due = this.ctx.storage.sql
  .exec(
    'SELECT id, kind, target, interval_sec, webhook_url, webhook_secret FROM watches WHERE next_run_at <= ? ORDER BY next_run_at ASC LIMIT ?',
    nowMs,
    MAX_WATCHES_PER_ALARM
  )
  .toArray();
```

## 2. Silent Slack/Discord 4xx drops and fake "retry" logging

If you POST a custom JSON object (`{ watch_id, severity, changes }`) straight to a Slack Incoming Webhook (`hooks.slack.com`) or a Discord webhook (`discord.com`), both endpoints reject it with HTTP `4xx` because Slack expects `{ text }` and Discord expects `{ content }`. Worse, our first draft only logged `delivered = 0` in SQLite with no retry queue — any transient `500` permanently dropped the alert.

We added two small fixes:

- **`formatOutboundWebhookPayload()`** detects Slack and Discord hosts and wraps the alert summary in `{ text }` or `{ content }` (capped at 1,900 chars for Discord) while keeping structured JSON for generic HTTPS endpoints.
- **A bounded SQLite retry queue** stored right inside `alert_log` (`retry_count`, `next_retry_at`, `payload_json`, `webhook_url`, `webhook_secret`) with exponential backoff (`60s`, `300s`, `1800s`, max 3 attempts), processed at the top of `alarm()` before polling new watches.

```javascript
function formatOutboundWebhookPayload(webhookUrl, eventObj) {
  let host = '';
  try { host = new URL(webhookUrl).hostname.toLowerCase(); } catch { host = ''; }
  const label = eventObj.kind === 'dns'
    ? `DNS change on ${eventObj.domain} (${eventObj.severity}): ${(eventObj.changes || []).map((c) => c.field || c.type || 'change').join(', ')}`
    : `New RSS item(s) on ${eventObj.url}: ${(eventObj.added || []).length} item(s)`;
  if (host === 'hooks.slack.com') {
    return JSON.stringify({ text: `[QuantForge Watch] ${label}` });
  }
  if (host === 'discord.com' || host === 'discordapp.com' || host.endsWith('.discord.com')) {
    return JSON.stringify({ content: `[QuantForge Watch] ${label}`.slice(0, 1900) });
  }
  return JSON.stringify(eventObj);
}
```

## 3. Fail-open 24-hour license re-validation

Our `TenantWatchDO.alarm()` re-validates the stored Polar.sh license key every 24 hours so revoked subscriptions stop consuming polls. The bug was subtle: we only stopped the alarm when `check.status === 401`. If Polar returned `503` (upstream outage, network error, or a misconfigured `POLAR_LICENSE_BENEFIT_ID` secret), the code happily pushed `next_revalidate_at` out another 24 hours and kept polling indefinitely — turning a fail-closed check into fail-open forever.

We added a bounded 72-hour grace window (`REVALIDATE_MAX_GRACE_MS = 72 * 60 * 60 * 1000`) with hourly retries. Real transient outages recover automatically without knocking paying customers offline, while sustained `503` or missing secrets cleanly fail closed with `REVALIDATE_GRACE_EXCEEDED`:

```javascript
if (check.ok) {
  this.setMeta('revalidate_first_error_at', '');
  this.setMeta('next_revalidate_at', String(nowMs + REVALIDATE_INTERVAL_MS));
} else if (check.status === 401) {
  this.setMeta('subscription_active', '0');
  if (typeof this.ctx.storage.deleteAlarm === 'function') {
    await this.ctx.storage.deleteAlarm();
  }
  return { stopped: true, reason: check.errorCode };
} else {
  const firstErr = Number(this.getMeta('revalidate_first_error_at') || '0') || nowMs;
  this.setMeta('revalidate_first_error_at', String(firstErr));
  if (nowMs - firstErr >= REVALIDATE_MAX_GRACE_MS) {
    this.setMeta('subscription_active', '0');
    if (typeof this.ctx.storage.deleteAlarm === 'function') {
      await this.ctx.storage.deleteAlarm();
    }
    return { stopped: true, reason: 'REVALIDATE_GRACE_EXCEEDED' };
  }
  this.setMeta('next_revalidate_at', String(nowMs + REVALIDATE_RETRY_INTERVAL_MS));
}
```

## 4. MCP `tools/list` with no `tools/call` (and `404` on `notifications/initialized`)

Our first staged `/mcp` handler answered `initialize` and advertised three tools (`check_watch_once`, `add_watch`, `list_watches`) in `tools/list`, yet fell through to HTTP `404` / `-32601 Method not found` for both `notifications/initialized` and `tools/call`. Standard MCP clients either abort right after handshake or show dead tools.

Adding explicit `202` handling for `notifications/initialized` and wiring `tools/call` to the same handlers (mapping HTTP `402` to JSON-RPC `-32002`) fixed the handshake end-to-end and kept REST and MCP billing boundaries identical.

## 5. Cross-product Polar key bleed and privacy-safe funnel counting

Two last boundary bugs surfaced when we checked the rest of our shared organization:

- **One-way `benefit_id` isolation**: On Polar.sh, sharing one organization across multiple products lets any org-wide license key validate everywhere unless **every** product sends `benefit_id`. Setting `"POLAR_REQUIRE_BENEFIT_ID": "1"` fail-closed (HTTP `503` when unset) in both `quantforge-watch-worker` and `domain-dns-rdap-deliverability-auditor` closes both directions before new products go live.
- **Zero-PII anonymous client counting**: Raw Cloudflare GraphQL request totals stay heavily inflated by crawlers and probes — our latest 7-day snapshot on `2026-12-30` shows `26,252` estimated requests across three live Workers versus **`61`** non-sampled `EdgeGuardDO` free tool calls (`~430x` noise). Adding a `seen_clients` SQLite table keyed by `(day, truncated SHA-256 hash)` gives exact `unique_free_clients` counts inside `/health?telemetry=1` without storing raw IPs or forcing users to register an email just to try a free sandbox.

## Honest caveats

Code-level tests are not live traffic. `quantforge-watch-worker` passes `10/10` local unit tests against `node:sqlite`, including batching, Slack retry, 72-hour fail-closed grace, rate limits (`429`/`402`), and MCP dispatch — **but** it is still staged locally, awaiting live Polar.sh organization approval and real webhook delivery tests before accepting payments. We also have zero guarantee that fixing infrastructure reliability creates demand on its own.

If you want to inspect the open-source local MCP server, n8n workflow templates (including the new preview monitor workflow `08_quantforge_watch_dns_rss_monitor.json`), or live endpoints:

- **Open-source MIT repo (local stdio MCP server & 8 n8n workflows)**: [github.com/quantforge-data/quantforge-mcp-hub](https://github.com/quantforge-data/quantforge-mcp-hub)
- **Cloud batch & media actors**: [apify.com/quantforge_data](https://apify.com/quantforge_data)
- **Live telemetry & engineering notes**: [quantforge-hub.quantforge-data.workers.dev/lab](https://quantforge-hub.quantforge-data.workers.dev/lab?utm_source=devto_en&utm_campaign=art8_alarm_subrequests)

---
*Note: All metrics, code snippets, and free-tier quotas above come directly from official Cloudflare and Polar docs, our local unit tests, and live Worker logs. We use AI tools to help draft and organize these writeups, and verify the data and code ourselves.*
