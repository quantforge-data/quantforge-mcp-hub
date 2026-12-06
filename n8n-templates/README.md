# QuantForge Data — n8n Creator Hub Workflow Templates

Four production-ready n8n workflow JSON templates built to meet **n8n Creator Hub** submission requirements:

- **BYOK Credential Separation**: Zero hardcoded API keys, tokens, or live webhook URLs. All external keys read from n8n environment variables (`$env.*`) or swappable n8n Credential nodes.
- **Explicit Error Handling Branches**: Every external HTTP/MCP call uses `continueOnFail: true` followed by validation `IF` branching to dedicated error-notification paths (plus deterministic non-LLM fallback in Template 01).
- **Transparent Cost per 1,000 Items**: Exact pricing documented both below and inside in-canvas Sticky Notes (Free Cloudflare Workers Edge vs. Apify Store Pay-Per-Event + BRONZE/SILVER/GOLD volume discounts).
- **In-Workflow Sticky Notes**: Every workflow includes 3 canvas Sticky Notes documenting setup, BYOK environment variables, cost per 1,000 items, and customization points.
- **Compliance & Privacy**: 100% legally clean public sources with strict PII exclusion (`pii_excluded: true`).

---

## 1. Template Catalog & Cost per 1,000 Items

| # | File | Schedule | QuantForge Endpoints / Actors Used | Cost / 1,000 Items (Workers Edge Free) | Cost / 1,000 Items (Apify PPE FREE Tier) | Apify Volume Tiers (BRONZE -5% / SILVER -15% / GOLD -20%) |
|---:|---|---|---|---|---|---|
| 1 | [`01_rss_ai_digest_to_slack.json`](./01_rss_ai_digest_to_slack.json) | Daily (24h) | `rss-atom-ai-digest-reader` (`/v1/parse-feeds`) + BYOK LLM + Slack | **$0.00** (+ BYOK LLM ~$0.05–$0.20) | **$1.00** (`$0.001`/item) | `$0.95` / `$0.85` / `$0.80` |
| 2 | [`02_sec_form_d_startup_leads_to_crm.json`](./02_sec_form_d_startup_leads_to_crm.json) | Daily (24h) | `quantforge_data/sec-form-d-funding-leads` + Airtable CRM + Slack | `$0.00` (if polling 6h edge JSONL directly) | **$2.50** (`$0.0025`/lead) | `$2.375` / `$2.125` / `$2.00` |
| 3 | [`03_openfda_federal_register_compliance_monitor.json`](./03_openfda_federal_register_compliance_monitor.json) | Every 6h | `openfda-recall-snapshots` (`/mcp`) + `federal-register-snapshots` (`/mcp`) | **$0.00** (6h prebuilt snapshots: 75 FDA + 60 FR) | **$2.00** each (`$0.002`/record) | `$1.90` / `$1.70` / `$1.60` |
| 4 | [`04_domain_deliverability_and_seo_llms_audit.json`](./04_domain_deliverability_and_seo_llms_audit.json) | Weekly | `domain-dns-rdap-deliverability-auditor` (`/v1/audit-batch`) + `website-seo-llms-sitemap-auditor` (`/v1/audit`) | **$0.00** (up to 50 domains / 10 URLs per call) | **$7.00** combined (`$2.00` DNS + `$5.00` SEO) | `$6.65` / `$5.95` / `$5.60` |

> **Apify Startup Event Note**: Each Apify PPE run includes a one-time `$0.00005` `apify-actor-start` event (covering the first 5 seconds of compute). Apify Free accounts include $5/month in platform credit, letting teams test thousands of records at $0 out-of-pocket.

---

## 2. How to Import into n8n

1. Open your n8n workspace and click **Workflows → Import from File** (or paste the JSON directly into the canvas).
2. Read the blue **Sticky Note — Setup & BYOK** on the canvas for that template.
3. Configure only the environment variables needed by your chosen workflow (never paste raw tokens directly into exported JSON):

| Environment Variable | Used By | Purpose |
|---|---|---|
| `SLACK_WEBHOOK_URL` | Templates 01, 02, 03, 04 | Primary Slack Incoming Webhook (or any Slack-compatible JSON webhook) |
| `ERROR_WEBHOOK_URL` | Templates 01, 02, 03, 04 | Optional dedicated ops/error channel webhook (defaults to `SLACK_WEBHOOK_URL`) |
| `OPENAI_API_KEY` | Template 01 | BYOK OpenAI-compatible key for LLM summarization (if omitted, Template 01 falls back cleanly to deterministic summaries) |
| `OPENAI_BASE_URL` | Template 01 | Optional custom OpenAI-compatible endpoint (e.g., OpenRouter, Ollama, Azure OpenAI) |
| `APIFY_TOKEN` | Template 02 | Apify API token for `quantforge_data/sec-form-d-funding-leads` |
| `AIRTABLE_TOKEN` | Template 02 | Airtable Personal Access Token for CRM lead insertion |
| `AIRTABLE_BASE_ID` | Template 02 | Target Airtable Base ID |
| `AIRTABLE_TABLE_NAME` | Template 02 | Target Airtable Table Name (default `SEC_Form_D_Leads`) |
| `COMPLIANCE_WEBHOOK_URL` | Template 03 | Optional dedicated legal/QA compliance alert webhook |
| `OPS_WEBHOOK_URL` | Template 04 | Optional dedicated SRE/SEO/RevOps regression alert webhook |

4. Run a manual **Test Workflow** execution once to verify webhook delivery before toggling **Active**.

---

## 3. Customization Tips

- **Template 01 (RSS AI Digest)**: Swap `feed_urls` in **Configure Feed Watchlist** for your industry blogs, Substack/Podcast RSS feeds, or release notes (up to 10 feeds per edge call). Add `"keyword": "security"` to filter by topic before spending LLM tokens.
- **Template 02 (SEC Form D Leads)**: Adjust `min_sold_usd` (default `500000`) or set `industry_group` (e.g., `"Technology"`, `"Biotechnology"`, `"Health Care"`) in **Configure Lead Criteria**. Replace the Airtable HTTP node with the native n8n **Google Sheets** or **HubSpot** node if preferred.
- **Template 03 (OpenFDA + Federal Register)**: Narrow FDA monitoring by adding `"state": "CA"` or `"keyword": "listeria"` to the `get_openfda_recall_enforcement_feed` arguments, or narrow Federal Register rules with `"doc_type": "Proposed Rule"` or `"significant_only": true`.
- **Template 04 (Domain Deliverability & SEO/llms.txt)**: Add your production domains and key landing pages in **Define Monitored Domains & URLs** and tighten thresholds (e.g., `min_deliverability_score: 90`, `min_ai_readiness_score: 85`) for CI/CD or weekly regression gates.
