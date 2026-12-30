# QuantForge Data — n8n Workflow Templates (8 BYOK Workflows)

Eight importable n8n workflow JSON templates built with clean credential separation and explicit error handling:

- **BYOK Credential Separation**: Zero hardcoded API keys, tokens, or live webhook URLs. External keys read from n8n environment variables (`$env.*`) or swappable n8n Credential nodes.
- **Explicit Error Handling Branches**: Every external HTTP/MCP call uses `continueOnFail: true` followed by validation `IF` branching to dedicated error-notification paths.
- **Transparent Cost per 1,000 Units**: Pricing is documented both below and inside in-canvas Sticky Notes (Free Cloudflare Workers Sandbox vs. Apify Store Pay-Per-Event + BRONZE/SILVER/GOLD volume discounts).
- **In-Workflow Sticky Notes**: Every workflow includes canvas Sticky Notes documenting setup, BYOK environment variables, and per-unit costs.
- **Privacy & Compliance**: Caller-owned media/documents or legally open public APIs only, with personal contact/metadata fields stripped.

---

## 1. Recommended Media, OCR & Automation Templates

| # | File | Trigger | QuantForge Actor / Endpoint | Apify PPE Base Price (FREE Tier) | Volume Tiers (BRONZE -5% / SILVER -15% / GOLD -20%) |
|---:|---|---|---|---|---|
| **05** | [`05_ffmpeg_video_to_whisper_audio_and_thumbnails.json`](./05_ffmpeg_video_to_whisper_audio_and_thumbnails.json) | Webhook | `quantforge_data/ffmpeg-cloud-media-mcp` (8 FFmpeg ops + `-map_metadata -1`) | **$0.05 / op** (`$50 / 1,000 ops`) | `$0.0475` / `$0.0425` / `$0.04` |
| **06** | [`06_scanned_pdf_ocr_to_rag_markdown.json`](./06_scanned_pdf_ocr_to_rag_markdown.json) | Webhook | `quantforge_data/pdf-to-llm-markdown-extractor` (`pypdfium2` Apache-2.0 + Auto Tesseract OCR) | **$0.005 / page** (`$5 / 1,000 pages`) | `$0.00475` / `$0.00425` / `$0.004` |
| **07** | [`07_ecommerce_image_webp_exif_stripper.json`](./07_ecommerce_image_webp_exif_stripper.json) | Webhook | `quantforge_data/image-webp-resize-exif-optimizer` (Flat WebP/AVIF/`srcset` + GPS EXIF strip) | **$0.004 / image** (`$4 / 1,000 images`) | `$0.0038` / `$0.0034` / `$0.0032` |
| **01** | [`01_rss_ai_digest_to_slack.json`](./01_rss_ai_digest_to_slack.json) | Daily (24h) | `rss-atom-ai-digest-reader` (Free sandbox: 1 feed/10 items; Apify batch: up to 500 items) | **$0.0015 / item** (`$1.50 / 1,000 items`) | `$1.425` / `$1.275` / `$1.20` |
| **04** | [`04_domain_deliverability_and_seo_llms_audit.json`](./04_domain_deliverability_and_seo_llms_audit.json) | Weekly | `domain-dns-rdap-deliverability-auditor` (optional SEO compatibility node included) | **$0.003 / domain** (`$3 / 1,000 domains`) | `$2.85` / `$2.55` / `$2.40` |
| **08** | [`08_quantforge_watch_dns_rss_monitor.json`](./08_quantforge_watch_dns_rss_monitor.json) | Manual / Cron | `quantforge-watch` *(staged for Polar review)* — Free `check-once` → Pro recurring watches + signed Slack/Discord/JSON alerts | **Free sandbox `$0` / Pro `$15/mo` flat** (up to 50 watches) | Flat monthly subscription |

### Additional Regulatory & CRM Templates

| # | File | Trigger | QuantForge Actor / Endpoint | Apify PPE Base Price (FREE Tier) |
|---:|---|---|---|---|
| **02** | [`02_sec_form_d_startup_leads_to_crm.json`](./02_sec_form_d_startup_leads_to_crm.json) | Daily (24h) | `quantforge_data/sec-form-d-funding-leads` + Airtable CRM + Slack | **$0.0025 / lead** (`$2.50 / 1,000 leads`) |
| **03** | [`03_openfda_federal_register_compliance_monitor.json`](./03_openfda_federal_register_compliance_monitor.json) | Every 6h | `openfda-recall-snapshots` + `federal-register-snapshots` (Read-only edge snapshots) | Free edge snapshot / `$0.002 / record` |

> **Free $5/mo Apify Credits**: Every Apify Free account includes **$5/month in platform credit**—enough for roughly 100 FFmpeg cloud ops, 1,000 OCR PDF pages, or 1,250 WebP optimizations at $0 out-of-pocket.

---

## 2. How to Import into n8n

1. Open your n8n workspace and click **Workflows → Import from File** (or download directly from [GitHub Releases](https://github.com/quantforge-data/quantforge-mcp-hub/releases)).
2. Read the blue **Sticky Note — Setup & BYOK** on the canvas for that template.
3. Configure only the environment variables needed by your workflow (`APIFY_TOKEN`, `SLACK_WEBHOOK_URL`, `DELIVERY_WEBHOOK_URL`, `RAG_INGEST_WEBHOOK_URL`, `CMS_WEBHOOK_URL`, `ERROR_WEBHOOK_URL`, `OPENAI_API_KEY`).
4. Run a manual **Test Workflow** execution once before toggling **Active**.
