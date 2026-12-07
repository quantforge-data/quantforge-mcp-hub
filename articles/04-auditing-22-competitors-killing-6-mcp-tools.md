---
title: "We Audited 22 Apify Competitors and Killed 6 of Our Own MCP Tools (Real Numbers Inside)"
published: true
description: "Why cumulative run counts lie, how our free Cloudflare Workers cannibalized our paid Actors, and the real numbers behind pivoting to cloud FFmpeg, Tesseract OCR, and flat-rate WebP."
tags: mcp, ai, cloudflare, programming
---

Last week we shipped 16 stateless AI & MCP tools across Cloudflare Workers ($0/mo) and Apify Store. It felt productive—until we stopped looking at vanity metrics and ran a ruthless primary-API audit across **22 direct competitors** and our own production code.

The audit exposed four uncomfortable structural truths. Instead of waiting 30 days on broken unit economics, we immediately froze 6 of our own tools, re-priced 7, capped our free edge sandboxes, and rebuilt around heavy binary workloads that LLMs and edge workers cannot trivially replicate.

Here are the exact numbers, real bugs, and architectural lessons—plus the zero-dependency `npx` bridge and 7 n8n templates you can run today.

---

## 1. The "Cumulative Runs per User" Illusion

When picking niches on developer marketplaces, it is tempting to divide lifetime `totalRuns / totalUsers` and assume a high ratio means sticky automated bot traffic.

It doesn't. Lifetime `totalRuns` mixes in the author's own debugging loops and automated platform health checks. When we queried Apify's pure external 30-day metric (`publicActorRunStats30Days`) across 22 competitors, the reality split cleanly into two worlds:

| Category | Benchmark Competitor (Public API) | External 30-Day Runs (`r30`) | 30-Day MAU | `r30 / MAU` | Verdict |
|---|---|---:|---:|---:|---|
| **RSS Feed Automation** | `santamaria-automations/rss-feed-reader` | **76,123** | 72 | **1,057.3** | Real recurring cron demand |
| **Scanned PDF + OCR** | `memo23/pdf-text-extractor` | **22,945** | 143 | **160.5** | Huge demand (15× non-OCR PDF!) |
| **DNS / WHOIS / RDAP** | `santamaria-automations/domain-whois-dns` | **3,036** | 32 | **94.9** | High-frequency B2B enrichment |
| **Academic R&D MCP** | `themineworks` (scholarly) | **2,815** | 32 | **88.0** | High WTP ($0.10–$0.2375/call) |
| **Cloud FFmpeg / Media** | `gazidev` + `whitewalk` (40-actor market) | **1,074+** | 297 (market) | High WTP | **$0.05–$0.25/op**, 11-mo stale leader (89% SR) |
| **OpenFDA Recalls** | `scrapers_lat/openfda-food-recalls-scraper` | **8** | 4 | 2.0 | **Dead market — Killed** |
| **U.S. Federal Register** | `pink_comic/federal-register-search` | **3** | 3 | 1.0 | **Dead market — Killed** |
| **SEC Form 4 Insider** | `ryanclinton/sec-insider-trading` | **10** | 10 | 1.0 | **Dead market — Killed** |

We had built three U.S. regulatory wrappers and three lightweight quant/HTML wrappers thinking "official public-domain APIs = easy recurring B2B SaaS." The 30-day external run data proved the demand simply isn't there on developer stores—anyone who needs 60 Federal Register rows just calls `GET api.federalregister.gov` in 10 lines of Python.

**Action taken:** We immediately paused 6 low-barrier tools (`openfda`, `federal-register`, `sec-form4`, `crypto-perp`, `doc-to-llm`, `quant-arb-risk-calc`), disabled their cron jobs (saving ~72 KV writes/day), and enforced a hard **WIP cap of 8 active products (`1-in-1-out`)**.

---

## 2. How Our Free Cloudflare Workers Cannibalized 100% of Paid Revenue

Our original funnel sounded great on paper:
> *"Give away fast Cloudflare Workers MCP endpoints (`🔓` zero-auth) so developers try them in Claude Code/Cursor, then upgrade to Apify Store for paid batches."*

When we diffed our production `worker/index.js` against our paid Apify `worker_engine.mjs`, **5 out of 7 were byte-for-byte identical**—and the free Workers had zero rate limits or batch caps!
- Our free RSS Worker processed **10 feeds / 500 items** at 1ms latency.
- Our free DNS Worker processed **50 domains per request** in parallel.
- Our free ETL Worker merged **50 datasets / 10,000 rows** for $0.

Why would any rational engineer pay for a slower cloud container when our own free edge endpoint gave away 100% of the paid capacity?

**Action taken:** Every active free Cloudflare Worker now enforces an explicit **interactive single-unit sandbox cap** (1 feed / 10 items, 1 domain, 1 URL, `<=2` datasets / 100 rows, `<=5` academic papers) and returns a structured **`HTTP 402`** JSON payload with an `upgrade_url` pointing to the batch Apify Actor (or Polar.sh Bearer Pro key for direct API access).

---

## 3. Why Thin Wrappers Fail Math—and Heavy Binaries Win

On a `$0.002/batch` thin wrapper, after marketplace fees and compute overhead, net profit is roughly **`$0.0015/run`**. Reaching even `$15/mo` requires **~10,000 paid runs per month**.

Contrast that with **heavy binary workloads that cannot run on Cloudflare Workers Free** (10ms CPU / 128 MB RAM / no native binaries):

1. **FFmpeg 7 Cloud Media MCP (`$0.05 / op`)**:
   - 8 unified tools (`probe_media`, `extract_audio`, `generate_thumbnail`, `extract_keyframes`, `trim_media`, `compress_video`, `transcode_media`, `create_gif`) with strict `shell=False` arg-list validation, fail-closed SSRF blocking across redirects, and **`-map_metadata -1`** automatic GPS/device/author PII stripping.
   - **Two real FFmpeg 7 (Debian Trixie) bugs we hit in container CI:**
     1. Single-frame JPEG extraction (`-frames:v 1`) fails with `error code: -22 / exit 234` unless you explicitly pass `-update 1 -pix_fmt yuvj420p -strict -1`.
     2. `select='gt(scene,0.3)'` exits with code `234` on static clips instead of returning empty—requiring automatic fallback to uniform `fps=` sampling with `-fps_mode vfr`.
   - Baking `RUN python main.py --self-test` directly into the `Dockerfile` verifies all 7 live binary operations at build time before a single user hits it.
2. **Scanned PDF + Auto Local Tesseract OCR (`$0.005 / page`)**:
   - Pure `pypdf` falls flat on scanned PDFs—where competitors with OCR see **15× higher recurring runs**. Adding local PyMuPDF + Tesseract OCR (`ocr_mode: "auto"` on pages with `< 30` chars) inside the 512 MB container keeps fixed infra cost at **$0/mo** with zero external Vision API keys.
3. **Flat-Rate WebP Optimizer & EXIF GPS Stripper (`$0.004 / image`)**:
   - Up to 50 images/batch, LANCZOS resizing, pixel-buffer rebuild (`Image.frombytes`) that strips 100% of GPS/EXIF/XMP/ICC tags, and **zero resolution-tier surcharges**.

---

## 4. Try Our Active MCP Suite in 1 Command (Zero Dependencies)

You don't need to install anything globally or register an API key to test our active Remote MCP servers in Claude Desktop, Cursor, Windsurf, or Claude Code.

### Local Stdio Bridge via `npx` (Node.js 18+, 0 npm dependencies)

```bash
# List all 10 built-in QuantForge Remote MCP servers
npx -y github:quantforge-data/quantforge-mcp-hub --list

# Connect any stdio MCP client (e.g. Domain DNS/SPF/DMARC or Academic Papers/BibTeX)
npx -y github:quantforge-data/quantforge-mcp-hub --server dns-rdap
npx -y github:quantforge-data/quantforge-mcp-hub --server academic-papers
```

### Native Streamable HTTP MCP (Claude Code)

```bash
claude mcp add --transport http domain-dns https://domain-dns-rdap-deliverability-auditor.ryu-7f5.workers.dev/mcp
claude mcp add --transport http academic-papers https://academic-research-papers-mcp.ryu-7f5.workers.dev/mcp
claude mcp add --transport http rss-digest https://rss-atom-ai-digest-reader.ryu-7f5.workers.dev/mcp
```

### Ready-to-Import n8n Workflows & Resources

- **GitHub Hub & 7 BYOK n8n Templates (Release v1.1.0 — FFmpeg, PDF+OCR, WebP, RSS, DNS/SEO)**: https://github.com/quantforge-data/quantforge-mcp-hub
- **Interactive Web Hub & Glama Connectors (Grade A×7 / B×3)**: https://quantforge-hub.ryu-7f5.workers.dev
- **Apify Storefront (Batch & Heavy Binary Cloud Actors — $5/mo Free Apify Credits apply)**: https://apify.com/quantforge_data

If you're building MCP tools or automation Actors right now, stop trusting lifetime run totals and check your free-vs-paid cannibalization boundary first. Happy to share more exact numbers in the comments!
