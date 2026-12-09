---
title: "We Checked 22 Apify Competitors and Shut Down 6 of Our Own MCP Tools"
published: true
description: "Why lifetime run counts are misleading, how our free Cloudflare Workers accidentally cannibalized our paid Actors, and why we pivoted toward FFmpeg, Tesseract OCR, and WebP."
tags: mcp, ai, cloudflare, programming
---

Last week we shipped 16 small MCP and data tools across Cloudflare Workers ($0/mo) and Apify Store. Shipping fast felt great until we sat down, pulled the public API stats for **22 direct competitors**, and compared them against our own code.

The data poked holes in almost every assumption we started with. Rather than letting weak tools linger for a month, we paused 6 of them right away, adjusted pricing on 7, added sensible free limits to our edge endpoints, and shifted focus to heavier binary workloads that are annoying to set up locally.

Here is what showed up in the numbers, plus two real FFmpeg 7 bugs we ran into along the way.

## 1. Lifetime runs per user can fool you

When researching developer marketplaces, it is easy to divide lifetime `totalRuns / totalUsers` and think a high ratio means loyal automated traffic.

The catch is that lifetime `totalRuns` includes the author's own test loops and platform health checks. When we looked specifically at Apify's external 30-day run stats (`publicActorRunStats30Days`) across 22 tools, the gap between real recurring demand and dead niches was stark:

| Category | Public Benchmark | External 30d Runs (`r30`) | 30d MAU | `r30 / MAU` | Takeaway |
|---|---|---:|---:|---:|---|
| **RSS feed parsing** | `santamaria-automations/rss-feed-reader` | **76,123** | 72 | **1,057.3** | Real recurring cron traffic |
| **PDF + OCR** | `memo23/pdf-text-extractor` | **22,945** | 143 | **160.5** | ~15x higher demand than plain text-only PDF |
| **DNS / WHOIS / RDAP** | `santamaria-automations/domain-whois-dns` | **3,036** | 32 | **94.9** | Steady B2B enrichment |
| **Academic research MCP** | `themineworks` | **2,815** | 32 | **88.0** | Strong willingness to pay (`$0.10–$0.2375/call`) |
| **Cloud FFmpeg / media** | `gazidev` + `whitewalk` (40 tools) | **1,074+** | 297 (category) | High WTP | `$0.05–$0.25/op`; top MCP stale for 11 months (89% SR) |
| **OpenFDA recalls** | `scrapers_lat/openfda-food-recalls-scraper` | **8** | 4 | 2.0 | Tiny market -> paused |
| **U.S. Federal Register** | `pink_comic/federal-register-search` | **3** | 3 | 1.0 | Tiny market -> paused |
| **SEC Form 4 insider** | `ryanclinton/sec-insider-trading` | **10** | 10 | 1.0 | Tiny market -> paused |

We had built three U.S. government feed wrappers and three light quant/HTML helpers assuming official public APIs would turn into steady automation demand. The 30-day numbers showed why they don't: if someone needs 60 Federal Register items, calling `api.federalregister.gov` directly takes ten lines of Python.

We paused 6 of those tools (`openfda`, `federal-register`, `sec-form4`, `crypto-perp`, `doc-to-llm`, `quant-arb-risk-calc`), turned off their Cloudflare crons (saving ~72 KV writes/day), and capped ourselves at 8 active projects at a time so we aren't spreading attention too thin.

## 2. Our free Cloudflare Workers were cannibalizing our paid tools

Our original plan sounded reasonable: let people try fast, zero-auth MCP endpoints on Cloudflare Workers, then point them to Apify Store for paid batches.

Then we diffed our production `worker/index.js` files against the paid Apify `worker_engine.mjs` files. **Five out of seven were byte-for-byte identical**, and the free Workers had no batch caps at all:

- The free RSS Worker fetched **10 feeds / 500 items** in ~1ms.
- The free DNS Worker checked **50 domains per call** in parallel.
- The free ETL Worker merged **50 datasets / 10,000 rows** for free.

Nobody in their right mind is going to pay for a slower container when the free endpoint already gives away the full batch limit.

Now every active free Worker acts as a genuine interactive sandbox (`1 feed / 10 items`, `1 domain`, `<=2 datasets / 100 rows`, `<=5` academic search results) and returns a clear `HTTP 402` JSON response pointing to the paid batch Actor (or a Polar.sh Bearer key for direct API usage on Domain DNS).

## 3. Why thin wrappers struggle and heavier binaries hold up better

At `$0.002/batch`, after marketplace fees and compute, net profit is roughly `$0.0015/run`. Making even `$15/mo` takes around 10,000 paid runs.

Workloads that cannot run on Cloudflare Workers Free (10ms CPU limit, 128 MB RAM, no native binaries) have much healthier economics and solve real local-setup headaches:

1. **FFmpeg 7 Cloud Media MCP (`$0.05 / op`)**:
   - Handles 8 common operations (`probe_media`, `extract_audio`, `generate_thumbnail`, `extract_keyframes`, `trim_media`, `compress_video`, `transcode_media`, `create_gif`) using `shell=False`, SSRF checks across redirects, and `-map_metadata -1` to strip GPS/device metadata.
   - **Two real FFmpeg 7 (Debian Trixie) quirks we hit in Docker builds:**
     1. Single-frame JPEG output (`-frames:v 1`) fails with `error code: -22 / exit 234` unless you explicitly pass `-update 1 -pix_fmt yuvj420p -strict -1`.
     2. `select='gt(scene,0.3)'` exits with code `234` on static clips instead of returning empty frames, so we added an automatic fallback to uniform `fps=` sampling with `-fps_mode vfr`.
   - Adding `RUN python main.py --self-test` right inside the `Dockerfile` catches binary regressions at build time.
2. **Scanned PDF + Local Tesseract OCR (`$0.005 / page`)**:
   - Plain `pypdf` fails silently on scanned PDFs, while OCR-capable tools see roughly 15x more repeat runs. Pairing `pypdfium2` (Apache-2.0) with local Tesseract OCR (`ocr_mode: "auto"` whenever a page has `< 30` text chars) inside a 512 MB container keeps fixed infra cost at `$0/mo` with no AGPL dependencies or external Vision API keys.
3. **Flat-Rate WebP Optimizer & EXIF Stripper (`$0.004 / image`)**:
   - Up to 50 images per batch, LANCZOS resizing, pixel-buffer rebuild (`Image.frombytes`) to drop GPS/EXIF/XMP tags cleanly, with flat per-image pricing instead of resolution tiers.

## 4. Trying the active MCP tools locally

If you want to try the free sandbox endpoints from Claude Desktop, Cursor, Windsurf, or Claude Code, there is a small zero-dependency `npx` stdio bridge in our GitHub repo (Node.js 18+):

```bash
# List available servers
npx -y github:quantforge-data/quantforge-mcp-hub --list

# Connect via stdio bridge
npx -y github:quantforge-data/quantforge-mcp-hub --server dns-rdap
npx -y github:quantforge-data/quantforge-mcp-hub --server academic-papers
```

Or connect directly over Streamable HTTP in Claude Code:

```bash
claude mcp add --transport http domain-dns https://domain-dns-rdap-deliverability-auditor.quantforge-data.workers.dev/mcp
claude mcp add --transport http academic-papers https://academic-research-papers-mcp.quantforge-data.workers.dev/mcp
claude mcp add --transport http rss-digest https://rss-atom-ai-digest-reader.quantforge-data.workers.dev/mcp
```

Our flagship focus after that audit is [**PDF to Markdown & Scanned OCR Extractor**](https://apify.com/quantforge_data/pdf-to-llm-markdown-extractor) (`$5 / 1,000 pages` flat, local Tesseract OCR + Luhn PII redaction, 100% recall across our 16-doc single-column & hybrid container benchmark), alongside [**FFmpeg Cloud Media MCP**](https://apify.com/quantforge_data/ffmpeg-cloud-media-mcp). All MIT configs and 7 BYOK n8n templates live in [github.com/quantforge-data/quantforge-mcp-hub](https://github.com/quantforge-data/quantforge-mcp-hub).

If you're shipping MCP tools or automation Actors right now, check your 30-day external run benchmarks and your free-vs-paid boundary early. It would have saved us a lot of wasted effort.
