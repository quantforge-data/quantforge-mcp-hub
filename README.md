<p align="center">
  <img src="./assets/github_social_preview_1280x640.png" alt="QuantForge Data — Cloud Media/OCR Apify Actors & Remote MCP Servers" width="100%" />
</p>

# QuantForge Data — PDF to Markdown OCR, Cloud Media Actors & Local MCP Server

[![quantforge-data/quantforge-mcp-hub MCP server](https://glama.ai/mcp/servers/quantforge-data/quantforge-mcp-hub/badges/score.svg)](https://glama.ai/mcp/servers/quantforge-data/quantforge-mcp-hub)

> **Flagship Tool — Need to convert scanned or hybrid PDFs into PII-redacted RAG Markdown at `$5 / 1,000 pages`?**
> Try [**PDF to Markdown & Scanned OCR Extractor for RAG & LLMs**](https://apify.com/quantforge_data/pdf-to-llm-markdown-extractor) on Apify Store (`pypdfium2` + local Tesseract OCR, `ocr_mode: "auto"`, built-in email/SSN/Luhn card redaction, SHA-256 page hashes). Live 20-PDF container benchmark: **100.0% word recall across all 16 single-column native, scanned, noisy, and hybrid test PDFs** with **0 PII leaks** (limitations on 2-column, dense ruled tables, and 90° sideways scans documented upfront).

This repository pairs that flagship cloud OCR & media suite with a **standalone, zero-dependency MIT local MCP server** (`bin/mcp-server.mjs`, runs 100% locally in Node.js 18+ or Docker):

- **Flagship Cloud OCR & Media Actors (Apify Store, Pay-Per-Event)**: `pypdfium2` (Apache-2.0) + local Tesseract OCR for scanned PDFs (`$0.005/page`), LGPL FFmpeg video/audio processing (`$0.05/op`), and flat-rate Pillow WebP/AVIF resizing + responsive `srcset` (`$0.004/image`). No local binary setup and no charge on failed items.
- **Standalone Local Open-Source MCP Server (`bin/mcp-server.mjs` & `Dockerfile`)**: Runs directly on your machine over stdio JSON-RPC 2.0 with **4 self-contained tools** (`audit_domain_dns_deliverability`, `dedupe_normalize_dataset`, `html_to_llm_markdown`, `rag_chunk_and_redact_pii`), zero external npm packages, and zero calls to QuantForge hosted infrastructure.
- **Optional Remote MCP Sandboxes & `npx` Bridge**: Streamable HTTP MCP (`protocolVersion: "2025-03-26"`) endpoints for editor testing, 7 MIT BYOK n8n workflows, and reproducible benchmarks.

```bash
# Run the standalone local MCP server directly (stdio JSON-RPC 2.0, zero external dependencies):
npx -y github:quantforge-data/quantforge-mcp-hub

# Or run via Docker:
docker build -t quantforge-mcp-hub . && docker run -i --rm quantforge-mcp-hub
```

- **Web Hub & Docs**: https://quantforge-hub.quantforge-data.workers.dev
- **Engineering Notes (Blog & RSS)**: https://quantforge-data.github.io/quantforge-mcp-hub/ · [Dev.to](https://dev.to/quantforgedata)
- **Public Telemetry & Notes**: https://quantforge-hub.quantforge-data.workers.dev/lab ([日本語版 `/lab/ja`](https://quantforge-hub.quantforge-data.workers.dev/lab/ja) · [`$19 Starter Kit`](https://quantforge-hub.quantforge-data.workers.dev/kit))
- **Apify Store**: https://apify.com/quantforge_data
- **Official MCP Registry (10/10 Published)**: https://registry.modelcontextprotocol.io/v0.1/servers?search=dev.workers.quantforge-data.quantforge-hub
- **Glama Connectors & Quality Scores (A×8 / B×2)**: https://quantforge-hub.quantforge-data.workers.dev/connectors
- **LLM Discovery Index (`/llms.txt`)**: https://quantforge-hub.quantforge-data.workers.dev/llms.txt

---

## 0. Standalone Local MCP Server (`bin/mcp-server.mjs`)

Runs completely locally in Node.js 18+ or the included `Dockerfile` (no API keys, no external npm dependencies, no remote QuantForge proxy):

| Tool | Execution Mode | What it does |
|---|---|---|
| `audit_domain_dns_deliverability` | Direct local DoH (`dns.google`) + RFC 7483 RDAP (`rdap.org`) | Audits MX, SPF, DMARC policy, BIMI, DNSSEC, and domain expiry dates with all RDAP vCards stripped (`pii_excluded: true`). |
| `dedupe_normalize_dataset` | 100% offline local | Parses CSV/TSV/JSON/JSONL (up to 200 rows), normalizes column headers, deduplicates rows, prunes empty columns, and redacts emails/phones/Luhn cards/IPv4s. |
| `html_to_llm_markdown` | 100% offline local | Strips scripts/styles/nav boilerplate, converts HTML to clean Markdown with heading outlines, token estimates, and PII redaction. |
| `rag_chunk_and_redact_pii` | 100% offline local | Heading-aware RAG chunker with overlap control, SHA-256 chunk IDs, token estimates, and Luhn-validated PII redaction. |

---

## 1. Active Tools

### Cloud Media & OCR Actors (Apify Store — No Local Binaries Needed)

| # | Tool / Actor | What it does | Apify Store (Pay-Per-Event) | Base Price (GOLD -20%) |
|---:|---|---|---|---|
| **1** | **PDF to Markdown & Scanned OCR Extractor (Flagship)** | `pypdfium2` (Apache-2.0, zero AGPL deps) + automatic local Tesseract OCR (`ocr_mode: "auto"`) on scanned pages, heading outlines, SHA-256 page hashes, and email/SSN/Luhn card redaction (16/16 single-column & hybrid benchmark PDFs at 100% recall, 0 PII leaks) | [`quantforge_data/pdf-to-llm-markdown-extractor`](https://apify.com/quantforge_data/pdf-to-llm-markdown-extractor) | **`$0.005 / page`** (`$0.004` Gold) |
| **2** | **FFmpeg Cloud Media MCP** | 8 ops (`probe`, `extract_audio`, `generate_thumbnail`, `extract_keyframes`, `trim`, `compress_video`, `transcode`, `create_gif`) on LGPL-2.1 FFmpeg (royalty-free WebM/VP9+Opus, up to 20 MB input) with `-map_metadata -1` GPS/author metadata stripping | [`quantforge_data/ffmpeg-cloud-media-mcp`](https://apify.com/quantforge_data/ffmpeg-cloud-media-mcp) | **`$0.05 / op`** (`$0.04` Gold) |
| **3** | **Image WebP/AVIF Optimizer & EXIF Stripper** | Up to 50 images/batch, LANCZOS resize, WebP/AVIF/JPEG/PNG conversion, responsive `srcset` width variants, pixel-rebuild EXIF/GPS stripping, inline Base64 + SHA-256 at a flat per-image price | [`quantforge_data/image-webp-resize-exif-optimizer`](https://apify.com/quantforge_data/image-webp-resize-exif-optimizer) | **`$0.004 / image`** (`$0.0032` Gold) |

> **Testing on Apify's free credit**: Every Apify Free account includes **$5/month in platform credit**—enough for roughly 100 FFmpeg cloud ops, 1,000 OCR PDF pages, or 1,250 WebP optimizations at $0 out-of-pocket.

### Zero-Auth Remote MCP Servers (Free Edge Sandbox → Paid Batch on Apify)

| # | Tool / MCP Server | Free Edge Sandbox (Streamable HTTP MCP · HTTP 402 above cap) | Glama Score | Apify Batch Upgrade | Apify PPE Price (GOLD -20%) |
|---:|---|---|---|---|---:|
| **4** | **RSS, Atom & Podcast AI Digest** | `https://rss-atom-ai-digest-reader.quantforge-data.workers.dev/mcp` (**1 feed / 10 items · 20/min, 60/day**) | [![Glama](https://glama.ai/mcp/connectors/dev.workers.quantforge-data.quantforge-hub/rss-atom-ai-digest-reader/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.quantforge-data.quantforge-hub/rss-atom-ai-digest-reader) | [`quantforge_data/rss-atom-ai-digest-reader`](https://apify.com/quantforge_data/rss-atom-ai-digest-reader) (up to 10 feeds / 500 items) | `$0.0015 / item` (`$0.0012`) |
| **5** | **Domain DNS, RDAP & SPF/DMARC Auditor** | `https://domain-dns-rdap-deliverability-auditor.quantforge-data.workers.dev/mcp` (**1 domain · 20/min, 60/day**; Bearer Pro supported · [Pro `$19/mo` Early Access](https://quantforge-hub.quantforge-data.workers.dev/kit?utm_source=github_hub&utm_campaign=readme_dns_pro#dns-pro)) | [![Glama](https://glama.ai/mcp/connectors/dev.workers.quantforge-data.quantforge-hub/domain-dns-rdap-deliverability-auditor/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.quantforge-data.quantforge-hub/domain-dns-rdap-deliverability-auditor) | [`quantforge_data/domain-dns-rdap-deliverability-auditor`](https://apify.com/quantforge_data/domain-dns-rdap-deliverability-auditor) (up to 50 domains/batch) | `$0.003 / domain` (`$0.0024`) |
| **6** | **Academic Research Papers & BibTeX MCP** | `https://academic-research-papers-mcp.quantforge-data.workers.dev/mcp` (**`<=5` search / `<=3` brief / 2y citations · 20/min, 60/day**) | [![Glama](https://glama.ai/mcp/connectors/dev.workers.quantforge-data.quantforge-hub/academic-research-papers-mcp/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.quantforge-data.quantforge-hub/academic-research-papers-mcp) | [`quantforge_data/academic-research-papers-mcp`](https://apify.com/quantforge_data/academic-research-papers-mcp) (multi-query, up to 25 papers/query) | `$0.05 / query` (`$0.04`) |
| **7** | **Dataset ETL Merge & Dedupe Normalizer** | `https://dataset-etl-dedupe-normalizer.quantforge-data.workers.dev/mcp` (**`<=2` datasets / 100 rows · 20/min, 60/day**) | [![Glama](https://glama.ai/mcp/connectors/dev.workers.quantforge-data.quantforge-hub/dataset-etl-dedupe-normalizer/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.quantforge-data.quantforge-hub/dataset-etl-dedupe-normalizer) | [`quantforge_data/dataset-etl-dedupe-normalizer`](https://apify.com/quantforge_data/dataset-etl-dedupe-normalizer) (up to 50 datasets / 10,000 rows) | `$0.02 / batch` (`$0.016`) |

### Engineering Notes & Telemetry

- **[QuantForge Engineering Notes](https://quantforge-data.github.io/quantforge-mcp-hub/)** ([RSS](https://quantforge-data.github.io/quantforge-mcp-hub/feed.xml) · [Hub `/lab`](https://quantforge-hub.quantforge-data.workers.dev/lab) · [日本語 `/lab/ja`](https://quantforge-hub.quantforge-data.workers.dev/lab/ja)): Primary numbers from checking 22 marketplace competitors, 2026 creator/API policy changes, real production bugs, and a separate [`$19 Starter Kit`](https://quantforge-hub.quantforge-data.workers.dev/kit?utm_source=github_hub&utm_campaign=readme_kit) (demand-gated early access, 0% overlap with this MIT repository).

> **Compatibility / Archived Endpoints**: Earlier prototypes (`sec-form-d-funding-leads`, `polymarket-inefficiency-scanner`, `website-seo-llms-sitemap-auditor`, `tech-stack-security-headers-auditor`, `doc-to-llm-markdown-mcp`, `openfda-recall-enforcement-feed`, `us-federal-register-rules-feed`, and `quant-arb-risk-calc-mcp`) are no longer actively promoted, but existing configs remain supported via [QuantForge Hub](https://quantforge-hub.quantforge-data.workers.dev/#legacy-compat) and [`/connectors`](https://quantforge-hub.quantforge-data.workers.dev/connectors).

---

## 2. Quickstart: Local `npx` Bridge or Direct Remote HTTP MCP

### Option A: Zero-Dependency Local Stdio Bridge (`npx` directly from GitHub)

Works in Claude Desktop, Cursor, Windsurf, Cline, and Zed (Node.js 18+, zero npm dependencies):

```bash
# List all built-in QuantForge MCP servers
npx -y github:quantforge-data/quantforge-mcp-hub --list

# Start a local stdio MCP bridge to any active server
npx -y github:quantforge-data/quantforge-mcp-hub --server dns-rdap
npx -y github:quantforge-data/quantforge-mcp-hub --server academic-papers
npx -y github:quantforge-data/quantforge-mcp-hub --server rss-digest
npx -y github:quantforge-data/quantforge-mcp-hub --server dataset-etl
```

Claude Desktop / Cursor `mcp.json` snippet:

```json
{
  "mcpServers": {
    "quantforge-dns-rdap": {
      "command": "npx",
      "args": ["-y", "github:quantforge-data/quantforge-mcp-hub", "--server", "dns-rdap"]
    },
    "quantforge-academic-papers": {
      "command": "npx",
      "args": ["-y", "github:quantforge-data/quantforge-mcp-hub", "--server", "academic-papers"]
    },
    "quantforge-rss-digest": {
      "command": "npx",
      "args": ["-y", "github:quantforge-data/quantforge-mcp-hub", "--server", "rss-digest"]
    },
    "quantforge-dataset-etl": {
      "command": "npx",
      "args": ["-y", "github:quantforge-data/quantforge-mcp-hub", "--server", "dataset-etl"]
    }
  }
}
```

### Option B: Native Streamable HTTP MCP (Claude Code / Cursor / VS Code)

```bash
claude mcp add --transport http rss-digest https://rss-atom-ai-digest-reader.quantforge-data.workers.dev/mcp
claude mcp add --transport http domain-dns https://domain-dns-rdap-deliverability-auditor.quantforge-data.workers.dev/mcp
claude mcp add --transport http academic-papers https://academic-research-papers-mcp.quantforge-data.workers.dev/mcp
claude mcp add --transport http dataset-etl https://dataset-etl-dedupe-normalizer.quantforge-data.workers.dev/mcp
```

Full client config files live in [`configs/`](./configs/):
- [`configs/claude_code_install.sh`](./configs/claude_code_install.sh)
- [`configs/cursor_mcp.json`](./configs/cursor_mcp.json)
- [`configs/vscode_mcp.json`](./configs/vscode_mcp.json)
- [`configs/claude_desktop_config.json`](./configs/claude_desktop_config.json)

---

## 3. Inspect Schemas & Test Online via Glama

Every QuantForge Data remote MCP server is listed on [Glama MCP Connectors](https://quantforge-hub.quantforge-data.workers.dev/connectors) and indexed in [TensorBlock/awesome-mcp-servers](https://github.com/TensorBlock/awesome-mcp-servers). Before wiring a server into your agent, you can:

- Browse each server's full tool schemas and verify its **Glama Quality Score (Grade A×7 / Grade B×3)**
- Call every MCP tool interactively in the browser with the [Glama MCP Inspector](https://glama.ai/mcp/inspector)

| Active Server | Glama Listing & Live Score |
|---|---|
| `domain-dns-rdap-deliverability-auditor` | [View on Glama](https://glama.ai/mcp/connectors/dev.workers.quantforge-data.quantforge-hub/domain-dns-rdap-deliverability-auditor) |
| `rss-atom-ai-digest-reader` | [View on Glama](https://glama.ai/mcp/connectors/dev.workers.quantforge-data.quantforge-hub/rss-atom-ai-digest-reader) |
| `academic-research-papers-mcp` | [View on Glama](https://glama.ai/mcp/connectors/dev.workers.quantforge-data.quantforge-hub/academic-research-papers-mcp) |
| `dataset-etl-dedupe-normalizer` | [View on Glama](https://glama.ai/mcp/connectors/dev.workers.quantforge-data.quantforge-hub/dataset-etl-dedupe-normalizer) |

---

## 4. Code Examples & 7 n8n Workflow Templates

- **n8n Templates (7 BYOK JSONs)**: [`n8n-templates/README.md`](./n8n-templates/README.md) — Importable workflows for **FFmpeg Cloud Media**, **Scanned PDF + Auto Tesseract OCR**, **Batch Image WebP + EXIF Stripper**, **Daily RSS AI Digest**, **Domain DNS Deliverability Audit**, **SEC Form D Leads**, and **OpenFDA / Federal Register Compliance Monitor**.
- **Shell / `curl`**: [`examples/curl/quickstart.sh`](./examples/curl/quickstart.sh)
- **Python 3**: [`examples/python/run_apify_and_mcp.py`](./examples/python/run_apify_and_mcp.py)
- **Node.js 18+ ESM**: [`examples/node/call_mcp_tools.mjs`](./examples/node/call_mcp_tools.mjs)
- **Engineering Notes**: [GitHub Pages](https://quantforge-data.github.io/quantforge-mcp-hub/) · [RSS Feed](https://quantforge-data.github.io/quantforge-mcp-hub/feed.xml)

---

## 5. Security & Privacy Guardrails

- **No ToS-Violating Scraping**: Pure deterministic transforms on caller-owned media/documents or legally open public APIs (OpenAlex CC0, Crossref, arXiv, PubMed, RFC 7483 RDAP, Google Public DNS DoH, SEC EDGAR).
- **Fail-Closed SSRF Protection**: Rejects loopback, RFC 1918 private ranges, CGNAT, NAT64 (`64:ff9b::/96`), IPv6 link-local, numeric IP literals, and cloud metadata (`169.254.169.254`) across every redirect hop.
- **PII Stripping by Default**: FFmpeg `-map_metadata -1`, Pillow pixel-buffer EXIF/GPS rebuild, PDF email & Luhn card redaction, and RDAP vCard exclusion.
- **Predictable Pay-Per-Event Billing**: Every Apify Actor uses `LIMITED_PERMISSIONS`, tight 256–512 MB caps, and 6-tier volume discounts (BRONZE -5%, SILVER -15%, GOLD–DIAMOND -20%). Failed items are never charged.

## 6. License

MIT License — see [`LICENSE`](./LICENSE).
