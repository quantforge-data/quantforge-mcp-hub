<p align="center">
  <img src="./assets/github_social_preview_1280x640.png" alt="QuantForge Data — High-Barrier Cloud Media/OCR Actors & Remote MCP Servers" width="100%" />
</p>

# QuantForge Data — Cloud Media/OCR Apify Actors & Zero-Auth Remote MCP Servers

Production-grade, **legally-clean, PII-stripped (`pii_excluded: true`) AI & MCP infrastructure** focused on our **Active Flagship Suite (WIP 8/8)** for Claude Code, Cursor, VS Code, Claude Desktop, LangGraph, and n8n automation pipelines:

- **Class I Heavy-Binary Cloud MCP & Batch Actors (LIVE on Apify Store, Pay-Per-Event)**: FFmpeg 7 video/audio processing, PyMuPDF + local Tesseract OCR PDF-to-Markdown, and flat-rate Pillow WebP/EXIF GPS stripping — zero local binary installs, zero size-tier traps, zero charge on failed files.
- **Class II & III Zero-Auth Remote MCP Servers (Cloudflare Workers, 1ms cold start)**: Streamable HTTP MCP (`protocolVersion: "2025-03-26"`) for interactive single-unit sandboxing (with explicit free sandbox caps & HTTP 402 upgrade pointers), paired with Apify Store batch Actors and a zero-dependency `npx` stdio bridge.
- **QuantForge Public Lab (Lane 4 Empirical Telemetry)**: Live 22-competitor audit tables, WIP statistical power proofs, and 2026 platform policy archives.

- **Web Hub & Interactive Docs**: https://quantforge-hub.ryu-7f5.workers.dev
- **Public Empirical Lab & Telemetry**: https://quantforge-hub.ryu-7f5.workers.dev/lab ([日本語版 `/lab/ja`](https://quantforge-hub.ryu-7f5.workers.dev/lab/ja) · [`$19 Hardening Kit`](https://quantforge-hub.ryu-7f5.workers.dev/kit))
- **Apify Creator Storefront (Pay-Per-Event)**: https://apify.com/quantforge_data
- **Official MCP Registry (10/10 Published)**: https://registry.modelcontextprotocol.io/v0.1/servers?search=dev.workers.ryu-7f5.quantforge-hub
- **Glama Connectors Verification Page (A×7 / B×3)**: https://quantforge-hub.ryu-7f5.workers.dev/connectors
- **LLM Discovery Index (`/llms.txt`)**: https://quantforge-hub.ryu-7f5.workers.dev/llms.txt
- **Engineering Articles & Live Blog**: https://quantforge-data.github.io/quantforge-mcp-hub/

---

## 1. Active Flagship Suite (7 High-Signal Tools + Public Empirical Lab | WIP 8/8)

### Class I — Live Heavy-Binary Media & OCR Cloud Actors (No Local Binaries Needed)

| # | Tool / Actor | Core Capability | Apify Store (LIVE · Pay-Per-Event) | Transparent Base Price (GOLD -20%) |
|---:|---|---|---|---|
| **1** | **FFmpeg Cloud Media MCP** | 8 ops (`probe`, `extract_audio`, `generate_thumbnail`, `extract_keyframes`, `trim`, `compress_video`, `transcode`, `create_gif`) + automatic `-map_metadata -1` GPS/author PII stripping | [`quantforge_data/ffmpeg-cloud-media-mcp`](https://apify.com/quantforge_data/ffmpeg-cloud-media-mcp) | **`$0.05 / op`** (`$0.04` Gold) |
| **2** | **PDF & Scanned OCR to LLM Markdown MCP** | PyMuPDF + **automatic local Tesseract OCR** (`ocr_mode: "auto"`) on scanned pages, heading outlines, token counts, email/Luhn PII redaction | [`quantforge_data/pdf-to-llm-markdown-extractor`](https://apify.com/quantforge_data/pdf-to-llm-markdown-extractor) | **`$0.005 / page`** (`$0.004` Gold) |
| **3** | **Image WebP Optimizer & EXIF GPS Stripper** | Up to 50 images/batch, LANCZOS resize, WebP/JPEG/PNG conversion, pixel-rebuild EXIF/GPS PII stripping, inline Base64 + SHA-256 — **flat price, no resolution traps** | [`quantforge_data/image-webp-resize-exif-optimizer`](https://apify.com/quantforge_data/image-webp-resize-exif-optimizer) | **`$0.004 / image`** (`$0.0032` Gold) |

> **Apify Free Credits**: Every Apify Free account includes **$5/month in platform credit** — enough to run ~100 FFmpeg cloud ops, 1,000 OCR PDF pages, or 1,250 WebP optimizations at $0 out-of-pocket.

### Class II & III — Active Dual-Channel Remote MCP Servers (Free Sandbox → Paid Batch)

| # | Tool / MCP Server | Free Edge Sandbox (`🔓` Streamable HTTP MCP · HTTP 402 above cap) | Glama Score | Apify Paid Batch Upgrade | Apify PPE Price (GOLD -20%) |
|---:|---|---|---|---|---:|
| **4** | **RSS, Atom & Podcast AI Digest** | `https://rss-atom-ai-digest-reader.ryu-7f5.workers.dev/mcp` (**1 feed / 10 items**) | [![Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/rss-atom-ai-digest-reader/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/rss-atom-ai-digest-reader) | [`quantforge_data/rss-atom-ai-digest-reader`](https://apify.com/quantforge_data/rss-atom-ai-digest-reader) (up to 10 feeds / 500 items) | `$0.0015 / item` (`$0.0012`) |
| **5** | **Domain DNS, RDAP & SPF/DMARC Auditor** | `https://domain-dns-rdap-deliverability-auditor.ryu-7f5.workers.dev/mcp` (**1 domain**; Polar.sh Bearer Pro ready) | [![Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/domain-dns-rdap-deliverability-auditor/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/domain-dns-rdap-deliverability-auditor) | [`quantforge_data/domain-dns-rdap-deliverability-auditor`](https://apify.com/quantforge_data/domain-dns-rdap-deliverability-auditor) (up to 50 domains/batch) | `$0.003 / domain` (`$0.0024`) |
| **6** | **Academic Research Papers & BibTeX MCP** | `https://academic-research-papers-mcp.ryu-7f5.workers.dev/mcp` (**`<=5` search / `<=3` brief papers**; full authors, ORCIDs & BibTeX) | [![Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/academic-research-papers-mcp/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/academic-research-papers-mcp) | [`quantforge_data/academic-research-papers-mcp`](https://apify.com/quantforge_data/academic-research-papers-mcp) (multi-query, up to 25 papers/query) | `$0.05 / query` (`$0.04`) |
| **7** | **Dataset ETL Merge & Dedupe Normalizer** | `https://dataset-etl-dedupe-normalizer.ryu-7f5.workers.dev/mcp` (**`<=2` datasets / 100 rows**) | [![Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/dataset-etl-dedupe-normalizer/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/dataset-etl-dedupe-normalizer) | [`quantforge_data/dataset-etl-dedupe-normalizer`](https://apify.com/quantforge_data/dataset-etl-dedupe-normalizer) (up to 50 datasets / 10,000 rows) | `$0.02 / batch` (`$0.016`) |

### Lane 4 — Empirical Research & Engineering Lab (Slot #8 of 8)

- **[QuantForge Public Lab](https://quantforge-hub.ryu-7f5.workers.dev/lab)** (`EN` · [`JP /lab/ja`](https://quantforge-hub.ryu-7f5.workers.dev/lab/ja) · [`RSS`](https://quantforge-hub.ryu-7f5.workers.dev/lab/feed.xml)): Verbatim 22-competitor API telemetry, WIP=8 statistical power proofs, 2026 creator/API take-rate audit, and the exclusive [`$19 Factory Hardening Kit`](https://quantforge-hub.ryu-7f5.workers.dev/kit) (0% overlap with this MIT repo).

> **Passive / Archived Compatibility Endpoints**: `sec-form-d-funding-leads`, `polymarket-inefficiency-scanner`, `website-seo-llms-sitemap-auditor`, `tech-stack-security-headers-auditor`, `doc-to-llm-markdown-mcp`, `openfda-recall-enforcement-feed`, `us-federal-register-rules-feed`, and `quant-arb-risk-calc-mcp` are paused or passive observe-only to protect active focus, and remain reachable via [QuantForge Hub](https://quantforge-hub.ryu-7f5.workers.dev/#legacy-compat) and [`/connectors`](https://quantforge-hub.ryu-7f5.workers.dev/connectors) for existing configs.

---

## 2. Quickstart: Run Locally via `npx` or Connect Directly via Remote HTTP MCP

### Option A: Zero-Dependency Local Stdio Bridge (`npx` directly from GitHub)

Works immediately in Claude Desktop, Cursor, Windsurf, Cline, and Zed (Node.js 18+, zero npm dependencies):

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
claude mcp add --transport http rss-digest https://rss-atom-ai-digest-reader.ryu-7f5.workers.dev/mcp
claude mcp add --transport http domain-dns https://domain-dns-rdap-deliverability-auditor.ryu-7f5.workers.dev/mcp
claude mcp add --transport http academic-papers https://academic-research-papers-mcp.ryu-7f5.workers.dev/mcp
claude mcp add --transport http dataset-etl https://dataset-etl-dedupe-normalizer.ryu-7f5.workers.dev/mcp
```

Full client config files are included in [`configs/`](./configs/):
- [`configs/claude_code_install.sh`](./configs/claude_code_install.sh)
- [`configs/cursor_mcp.json`](./configs/cursor_mcp.json)
- [`configs/vscode_mcp.json`](./configs/vscode_mcp.json)
- [`configs/claude_desktop_config.json`](./configs/claude_desktop_config.json)

---

## 3. Try Online & Inspect Quality Scores on Glama

Every QuantForge Data remote MCP server is listed and verified on [Glama MCP Connectors](https://quantforge-hub.ryu-7f5.workers.dev/connectors) and indexed in [TensorBlock/awesome-mcp-servers](https://github.com/TensorBlock/awesome-mcp-servers). Before wiring a server into your agent, you can:

- Browse each server's full tool schemas and verify its **Glama Quality Score (Grade A×7 / Grade B×3)**
- Test every MCP tool interactively in your browser using the [Glama MCP Inspector](https://glama.ai/mcp/inspector)

| Active Server | Glama Listing & Live Score |
|---|---|
| `domain-dns-rdap-deliverability-auditor` | [View on Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/domain-dns-rdap-deliverability-auditor) |
| `rss-atom-ai-digest-reader` | [View on Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/rss-atom-ai-digest-reader) |
| `academic-research-papers-mcp` | [View on Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/academic-research-papers-mcp) |
| `dataset-etl-dedupe-normalizer` | [View on Glama](https://glama.ai/mcp/connectors/dev.workers.ryu-7f5.quantforge-hub/dataset-etl-dedupe-normalizer) |

---

## 4. Runnable Code Examples & 7 n8n Workflow Templates

- **n8n Templates (7 BYOK JSONs)**: [`n8n-templates/README.md`](./n8n-templates/README.md) — Ready-to-import workflows for **FFmpeg Cloud Media**, **Scanned PDF + Auto Tesseract OCR**, **Batch Image WebP + EXIF Stripper**, **Daily RSS AI Digest**, **Domain DNS Deliverability Audit**, and **SEC Form D Leads**.
- **Shell / `curl`**: [`examples/curl/quickstart.sh`](./examples/curl/quickstart.sh)
- **Python 3**: [`examples/python/run_apify_and_mcp.py`](./examples/python/run_apify_and_mcp.py)
- **Node.js 18+ ESM**: [`examples/node/call_mcp_tools.mjs`](./examples/node/call_mcp_tools.mjs)
- **Engineering Articles** ([GitHub Pages](https://quantforge-data.github.io/quantforge-mcp-hub/) · [RSS Feed](https://quantforge-data.github.io/quantforge-mcp-hub/feed.xml))

---

## 5. Security, Compliance & Privacy Guardrails

- **Zero ToS-Violating Scraping**: Pure deterministic transforms on caller-owned media/documents or legally open public APIs (OpenAlex CC0, Crossref, arXiv, PubMed, RFC 7483 RDAP, Google Public DNS DoH, SEC EDGAR).
- **Fail-Closed SSRF Protection**: Rejects loopback, RFC 1918 private ranges, CGNAT, NAT64 (`64:ff9b::/96`), IPv6 link-local, numeric IP literals, and cloud metadata (`169.254.169.254`) across every redirect hop.
- **Strict PII Stripping (`pii_excluded: true`)**: FFmpeg `-map_metadata -1`, Pillow pixel-buffer EXIF/GPS rebuild, PDF email & Luhn card redaction, and RDAP vCard exclusion.
- **Transparent Pay-Per-Event Economics**: Every Apify Actor uses `LIMITED_PERMISSIONS`, tight 256–512 MB caps, and 6-tier volume discounts (BRONZE -5%, SILVER -15%, GOLD–DIAMOND -20%). Failed items are never charged.

## 6. License

MIT License — see [`LICENSE`](./LICENSE).
