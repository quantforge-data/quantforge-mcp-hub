<p align="center">
  <img src="./assets/github_social_preview_1280x640.png" alt="QuantForge Data — 10 Free Remote MCP Servers & 15 Legally-Clean AI Feeds" width="100%" />
</p>

# QuantForge Data — 10 Free Remote MCP Servers & 15 Legally-Clean AI Data Feeds

Zero-install, zero-auth (`🔓`) **Streamable HTTP MCP servers** running on Cloudflare Workers (1ms cold start, MCP protocol `2025-03-26`) paired with **Apify Store Actors** for scheduled batch runs, CSV/JSON/Parquet datasets, webhooks, and enterprise automation.

- **Web Hub & Interactive Docs**: https://quantforge-hub.ryu-7f5.workers.dev
- **Official MCP Registry (10/10 Published)**: https://registry.modelcontextprotocol.io/v0.1/servers?search=dev.workers.ryu-7f5.quantforge-hub
- **Glama Connectors Verification Page (A×7 / B×3)**: https://quantforge-hub.ryu-7f5.workers.dev/connectors
- **LLM Discovery Index (`/llms.txt`)**: https://quantforge-hub.ryu-7f5.workers.dev/llms.txt
- **Apify Creator Storefront**: https://apify.com/quantforge_data
- **Compliance & Privacy Guarantee**: 100% legally clean public sources or caller-owned input data (`redistribution_ok: true`, `pii_excluded: true`, zero ToS-violating scraping, strict SSRF protection).

---

## 1. Full Portfolio Matrix (16 Tools Across 7 Tracks)

| # | Track | Tool / Challenge ID | Live Remote MCP (`🔓` Free, No Auth) | Glama Connector Score | Apify Store Batch Actor (PPE 6-Tier) | PPE Base Price (FREE Tier) |
|---:|---|---|---|---|---|---:|
| 1 | **Track A** (Quant / Trading) | `quant-arb-risk-calc-mcp` | `https://quant-arb-risk-calc-mcp.ryu-7f5.workers.dev/mcp` | [![Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/quant-arb-risk-calc-mcp/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/quant-arb-risk-calc-mcp) | Workers Stateless API/MCP (`4` math tools) | Free edge |
| 2 | **Track A** (Quant / Trading) | `crypto-perp-funding-arb` | Edge Snapshot JSONL (`challenge-snapshots`) | — | [`quantforge_data/crypto-perp-funding-arb`](https://apify.com/quantforge_data/crypto-perp-funding-arb) | `$2.00 / 1,000` (`$0.002`) |
| 3 | **Track A** (Quant / Trading) | `polymarket-inefficiency-scanner` | Edge Snapshot JSONL (`challenge-snapshots`) | — | [`quantforge_data/polymarket-inefficiency-scanner`](https://apify.com/quantforge_data/polymarket-inefficiency-scanner) | `$1.50 / 1,000` (`$0.0015`) |
| 4 | **Track A** (Quant / Trading) | `sec-form4-cluster-insider` | Edge Snapshot JSONL (`challenge-snapshots`) | — | [`quantforge_data/sec-form4-cluster-insider`](https://apify.com/quantforge_data/sec-form4-cluster-insider) | `$2.00 / 1,000` (`$0.002`) |
| 5 | **Track B** (Document / RAG) | `doc-to-llm-markdown-mcp` | `https://doc-to-llm-markdown-mcp.ryu-7f5.workers.dev/mcp` | [![Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/doc-to-llm-markdown-mcp/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/doc-to-llm-markdown-mcp) | [`quantforge_data/doc-to-llm-markdown-mcp`](https://apify.com/quantforge_data/doc-to-llm-markdown-mcp) | `$2.00 / 1,000` (`$0.002`) |
| 6 | **Track B** (Data / ETL) | `dataset-etl-dedupe-normalizer` | `https://dataset-etl-dedupe-normalizer.ryu-7f5.workers.dev/mcp` (Free sandbox: `<=2` datasets / `100` rows) | [![Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/dataset-etl-dedupe-normalizer/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/dataset-etl-dedupe-normalizer) | [`quantforge_data/dataset-etl-dedupe-normalizer`](https://apify.com/quantforge_data/dataset-etl-dedupe-normalizer) | `$20.00 / 1,000` (`$0.02/batch`) |
| 7 | **Track B** (Document / OCR) | `pdf-to-llm-markdown-extractor` | — (Apify Standby MCP & Batch + **Auto Tesseract OCR**) | — | [`quantforge_data/pdf-to-llm-markdown-extractor`](https://apify.com/quantforge_data/pdf-to-llm-markdown-extractor) | `$5.00 / 1,000` (`$0.005/page`) |
| 8 | **Track B** (Media / Image) | `image-webp-resize-exif-optimizer` | — (Apify Standby MCP & Batch, EXIF/GPS PII Stripper) | — | [`quantforge_data/image-webp-resize-exif-optimizer`](https://apify.com/quantforge_data/image-webp-resize-exif-optimizer) | `$4.00 / 1,000` (`$0.004/image`) |
| 9 | **Track B** (Media / Video FFmpeg) | `ffmpeg-cloud-media-mcp` | — (Apify Standby MCP & Batch: 8 FFmpeg/ffprobe ops, `-map_metadata -1`) | — | [`quantforge_data/ffmpeg-cloud-media-mcp`](https://apify.com/quantforge_data/ffmpeg-cloud-media-mcp) | `$50.00 / 1,000` (`$0.05/op`) |
| 9 | **Track C** (U.S. Gov Regulatory) | `sec-form-d-funding-leads` | Edge Snapshot JSONL (`sec-form-d-snapshots`) | — | [`quantforge_data/sec-form-d-funding-leads`](https://apify.com/quantforge_data/sec-form-d-funding-leads) | `$2.50 / 1,000` (`$0.0025`) |
| 10 | **Track C** (U.S. Gov Regulatory) | `openfda-recall-enforcement-feed` | `https://openfda-recall-snapshots.ryu-7f5.workers.dev/mcp` (Read-only snapshot) | [![Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/openfda-recall-enforcement-feed/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/openfda-recall-enforcement-feed) | [`quantforge_data/openfda-recall-enforcement-feed`](https://apify.com/quantforge_data/openfda-recall-enforcement-feed) | `$2.00 / 1,000` (`$0.002`) |
| 11 | **Track C** (U.S. Gov Regulatory) | `us-federal-register-rules-feed` | `https://federal-register-snapshots.ryu-7f5.workers.dev/mcp` (Read-only snapshot) | [![Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/us-federal-register-rules-feed/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/us-federal-register-rules-feed) | [`quantforge_data/us-federal-register-rules-feed`](https://apify.com/quantforge_data/us-federal-register-rules-feed) | `$2.00 / 1,000` (`$0.002`) |
| 12 | **Track D** (Content / News) | `rss-atom-ai-digest-reader` | `https://rss-atom-ai-digest-reader.ryu-7f5.workers.dev/mcp` (Free sandbox: `1` feed / `10` items) | [![Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/rss-atom-ai-digest-reader/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/rss-atom-ai-digest-reader) | [`quantforge_data/rss-atom-ai-digest-reader`](https://apify.com/quantforge_data/rss-atom-ai-digest-reader) | `$1.50 / 1,000` (`$0.0015/item`) |
| 13 | **Track E** (SEO / `llms.txt`) | `website-seo-llms-sitemap-auditor` | `https://website-seo-llms-sitemap-auditor.ryu-7f5.workers.dev/mcp` (Free sandbox: `1` URL) | [![Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/website-seo-llms-sitemap-auditor/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/website-seo-llms-sitemap-auditor) | [`quantforge_data/website-seo-llms-sitemap-auditor`](https://apify.com/quantforge_data/website-seo-llms-sitemap-auditor) | `$25.00 / 1,000` (`$0.025/site`) |
| 14 | **Track E** (DevSecOps / CI) | `tech-stack-security-headers-auditor` | `https://tech-stack-security-headers-auditor.ryu-7f5.workers.dev/mcp` (Free sandbox: `1` URL) | [![Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/tech-stack-security-headers-auditor/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/tech-stack-security-headers-auditor) | [`quantforge_data/tech-stack-security-headers-auditor`](https://apify.com/quantforge_data/tech-stack-security-headers-auditor) | `$10.00 / 1,000` (`$0.01/site`) |
| 15 | **Track F** (B2B Ops / DNS) | `domain-dns-rdap-deliverability-auditor` | `https://domain-dns-rdap-deliverability-auditor.ryu-7f5.workers.dev/mcp` (Free sandbox: `1` domain) | [![Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/domain-dns-rdap-deliverability-auditor/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/domain-dns-rdap-deliverability-auditor) | [`quantforge_data/domain-dns-rdap-deliverability-auditor`](https://apify.com/quantforge_data/domain-dns-rdap-deliverability-auditor) | `$3.00 / 1,000` (`$0.003/domain`) |
| 16 | **Track G** (Academic R&D) | `academic-research-papers-mcp` | `https://academic-research-papers-mcp.ryu-7f5.workers.dev/mcp` (Free sandbox: `<=5` search / `<=3` brief; **full authors & BibTeX**) | [![Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/academic-research-papers-mcp/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/academic-research-papers-mcp) | [`quantforge_data/academic-research-papers-mcp`](https://apify.com/quantforge_data/academic-research-papers-mcp) | `$50.00 / 1,000` (`$0.05/query`) |

---

## 2. Quickstart: Connect All 10 Free Remote MCP Servers (No API Key Required)

Every remote endpoint speaks **Streamable HTTP MCP (`protocolVersion: "2025-03-26"`)** with `initialize`, `ping`, `notifications/initialized`, `tools/list`, and `tools/call`.

### Claude Code (CLI — 1 Command per Server or Full Script)

Run [`configs/claude_code_install.sh`](./configs/claude_code_install.sh) or copy individual commands:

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

### Cursor (`.cursor/mcp.json`)

Copy [`configs/cursor_mcp.json`](./configs/cursor_mcp.json) to `.cursor/mcp.json` (project-local) or `~/.cursor/mcp.json` (global).

### VS Code (`.vscode/mcp.json`)

Copy [`configs/vscode_mcp.json`](./configs/vscode_mcp.json) to `.vscode/mcp.json`. Uses VS Code's native `"servers"` schema with `"type": "http"`.

### Claude Desktop (`claude_desktop_config.json`)

- **Option A (Native Remote Connectors)**: Add any of the 10 `https://*.ryu-7f5.workers.dev/mcp` URLs in **Settings → Connectors → Add custom connector** (Auth: None).
- **Option B (`claude_desktop_config.json` via `mcp-remote`)**: Copy [`configs/claude_desktop_config.json`](./configs/claude_desktop_config.json) into your Claude Desktop config file (`%APPDATA%\Claude\claude_desktop_config.json` on Windows or `~/Library/Application Support/Claude/claude_desktop_config.json` on macOS).

---

## 3. Exposed MCP Tool Catalog (22 Tools Across 10 Live Endpoints)

| Remote MCP Server | Tool Names |
|---|---|
| `doc-to-llm-markdown-mcp` | `html_to_llm_markdown`, `table_to_structured_json`, `rag_semantic_chunker`, `pii_redactor_audit` |
| `dataset-etl-dedupe-normalizer` | `merge_dedupe_datasets`, `profile_and_validate_dataset` |
| `rss-atom-ai-digest-reader` | `parse_rss_atom_feeds`, `parse_rss_atom_xml` |
| `website-seo-llms-sitemap-auditor` | `audit_website_seo_and_ai_readiness` |
| `tech-stack-security-headers-auditor` | `audit_tech_stack_and_headers`, `audit_sites_batch` |
| `domain-dns-rdap-deliverability-auditor` | `audit_domain_dns_rdap_deliverability`, `audit_domains_batch` |
| `openfda-recall-snapshots` | `get_openfda_recall_enforcement_feed` |
| `federal-register-snapshots` | `get_us_federal_register_rules_feed` |
| `quant-arb-risk-calc-mcp` | `arb_stake_allocator`, `kelly_position_sizer`, `funding_carry_breakeven`, `bs_option_greeks` |
| `academic-research-papers-mcp` | `search_papers`, `get_paper_citations`, `build_literature_brief` |

---

## 4. When to Use Free Workers MCP vs. Apify Store Actors

We deliberately separate **zero-friction interactive developer/agent testing** from **scheduled production batch workloads**:

| Need | Free Cloudflare Workers MCP / REST | Apify Store Actors (`quantforge_data/*`) |
|---|---|---|
| Interactive Claude Code / Cursor / VS Code tool calls | Best fit (`🔓` no auth, ~1ms startup) | Also supported via Standby MCP (`mcp.apify.com`) |
| Single-request REST calls (`curl` / Python / Node) | Best fit (`POST /v1/*` or `POST /mcp`) | Supported via Run Sync API |
| Scheduled hourly/daily runs & Webhook triggers | Build your own scheduler | **Built-in** (Apify Schedules + Webhooks + n8n/Make) |
| Large batches (e.g. 25–1,000 items, CSV/JSON/Parquet Datasets) | Per-request stateless limits | **Built-in** (Dataset storage + exports) |
| Binary PDF + Auto Tesseract OCR, FFmpeg Video/Audio & WebP/EXIF optimization | — | **Apify Store** (`ffmpeg-cloud-media-mcp`, `pdf-to-llm-markdown-extractor`, `image-webp-resize-exif-optimizer`) |
| Cost | `$0` (single-unit interactive sandbox; returns `HTTP 402` + `upgrade_url` for batch workloads) | Pay-Per-Event (`$0.0015–$0.05`/event + `$0.00005` start event); volume discounts: **BRONZE -5%**, **SILVER -15%**, **GOLD–DIAMOND -20%** |

All Apify Actors run with `LIMITED_PERMISSIONS` and tight `256 MB–512 MB` memory caps so Apify MCP Server (`mcp.apify.com`) and Agentic Payments work out of the box without memory bloat.

---

## 5. Runnable Examples & n8n Templates Included in This Repo

- **Shell / `curl`**: [`examples/curl/quickstart.sh`](./examples/curl/quickstart.sh) — Live REST & MCP JSON-RPC calls across all 7 tracks plus an optional Apify sync call (`$APIFY_TOKEN`).
- **Python 3**: [`examples/python/run_apify_and_mcp.py`](./examples/python/run_apify_and_mcp.py) — Stdlib-only MCP client across all 7 tracks (10 endpoints) + optional Apify Store batch runs using `os.environ["APIFY_TOKEN"]`.
- **Node.js 18+ ESM**: [`examples/node/call_mcp_tools.mjs`](./examples/node/call_mcp_tools.mjs) — Zero-dependency MCP `initialize` → `tools/list` → `tools/call` walkthrough across all 10 remote servers + optional Apify REST example.
- **n8n Creator Hub Templates**: [`n8n-templates/`](./n8n-templates/README.md) — 4 BYOK, error-handled n8n workflow JSONs with canvas Sticky Notes and exact cost-per-1,000 breakdowns, ready to import.
- **Engineering Articles & Live Blog** ([GitHub Pages](https://quantforge-data.github.io/quantforge-mcp-hub/) · [RSS Feed](https://quantforge-data.github.io/quantforge-mcp-hub/feed.xml)):
  - [`01-zero-scraping-rag-doc-to-llm-mcp.md`](./articles/01-zero-scraping-rag-doc-to-llm-mcp.md) — Zero-Scraping RAG Preprocessing, Table JSON, Semantic Chunking & Luhn PII Redaction
  - [`02-serverless-mcp-factory-zero-cost.md`](./articles/02-serverless-mcp-factory-zero-cost.md) — Shipping 16 Deterministic AI/MCP Tools Across 7 Tracks at $0/mo Edge Infra & 6 Production Pitfalls
  - [`03-ai-readiness-llms-txt-domain-deliverability.md`](./articles/03-ai-readiness-llms-txt-domain-deliverability.md) — Auditing `/llms.txt`, AI Crawler `robots.txt` & SPF/DMARC/RDAP Deliverability via Free Remote MCP

---

## 6. Architecture & Compliance Overview

```text
                ┌────────────────────────────────────────────────────┐
                │   Shared Zero-Dependency Web-Standards JS Engine   │
                │  (fetch, crypto.subtle, URL — zero npm lock-in)    │
                └──────────────┬─────────────────────┬───────────────┘
                               │                     │
             Interactive / Free│                     │Batch / Scheduled / Datasets
                               ▼                     ▼
      ┌─────────────────────────────────┐   ┌─────────────────────────────────┐
      │  Cloudflare Workers Edge ($0/mo)│   │   Apify Store Actors (256 MB)   │
      │  - 10 Remote Streamable HTTP MCP│   │   - 15 Actors (6-Tier PPE)      │
      │  - Official MCP Registry 10/10  │   │   - Standby MCP + Schedules     │
      │  - Glama Rated A×7 / B×3        │   │   - CSV / JSON / Parquet / n8n  │
      └─────────────────────────────────┘   └─────────────────────────────────┘
```

### Engineering & Compliance Guardrails
- **Zero Scraping Where Possible**: `doc-to-llm-markdown-mcp`, `dataset-etl-dedupe-normalizer`, and `quant-arb-risk-calc-mcp` make **zero outbound network calls** — pure deterministic transforms on caller-provided inputs.
- **Public-Domain & Open-License Sources**: SEC EDGAR (Form 4 & Form D, Fair Access `<= 3 req/s` + declared `User-Agent`), U.S. FDA openFDA Enforcement Reports, U.S. Federal Register API v1, and scholarly OpenAlex (CC0) / Crossref / arXiv / PubMed.
- **Strict Exclusions**: Kalshi is excluded per Developer Agreement Sec 3.1; OSV.dev is excluded due to mixed CC-BY-SA upstream licenses; private ATS scraping (Greenhouse/Lever/Ashby) is excluded.
- **Hardened SSRF Protection**: Outbound fetchers reject loopback, private IPv4/IPv6, CGNAT, numeric IP literals, NAT64 (`64:ff9b::/96`), and link-local/cloud metadata (`169.254.169.254`, `::ffff:127.0.0.1`) across every redirect hop.
- **Fail-Closed PII Exclusion (`pii_excluded: true`)**: Personal author tags, RDAP vCard/entities, SEC Form D `relatedPersonsList`/`issuerPhoneNumber`/`street1`/`signatureBlock`, EXIF GPS coordinates, and street addresses are stripped at the parser layer with fail-closed email regex guards.

---

## 7. License

MIT License — see [`LICENSE`](./LICENSE). Data sourced from U.S. Federal Government APIs (SEC EDGAR, openFDA, Federal Register) is U.S. Federal Public Domain.
