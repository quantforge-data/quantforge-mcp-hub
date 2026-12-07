#!/usr/bin/env bash
# QuantForge Data — curl Quickstart across all 7 tracks (REST + Streamable HTTP MCP 2025-03-26).
# All 10 Cloudflare Workers endpoints below require ZERO authentication.
# Set APIFY_TOKEN in your environment only if you want to run the optional Apify Store batch step at the end.

set -euo pipefail

echo "=== [Track A] Quant Arb & Risk Calculator (REST: funding_carry_breakeven) ==="
curl -sS -X POST "https://quant-arb-risk-calc-mcp.quantforge-data.workers.dev/v1/funding-carry-breakeven" \
  -H "Content-Type: application/json" \
  -d '{
    "long_funding_rate": 0.0000125,
    "long_interval_hours": 1,
    "short_funding_rate": 0.00045,
    "short_interval_hours": 8,
    "entry_exit_total_fee_bps": 10,
    "slippage_bps": 4,
    "notional_usd": 25000
  }'
echo -e "\n"

echo "=== [Track B] Doc-to-LLM Markdown & Luhn PII Redactor (Zero-Scraping REST) ==="
curl -sS -X POST "https://doc-to-llm-markdown-mcp.quantforge-data.workers.dev/v1/redact-pii" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Contact ops@example.com or 415-555-0199 from 198.51.100.42 (test card 4111-1111-1111-1111).",
    "placeholder_style": "bracket"
  }'
echo -e "\n"

echo "=== [Track B] Dataset ETL Merge, Dedupe & Normalizer (Zero-Scraping MCP) ==="
curl -sS -X POST "https://dataset-etl-dedupe-normalizer.quantforge-data.workers.dev/mcp" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 10,
    "method": "tools/call",
    "params": {
      "name": "merge_dedupe_datasets",
      "arguments": {
        "datasets": [
          {"name": "batch1", "format": "csv", "content": "id,company,plan\n1,Acme Corp,pro\n2,Beta LLC,free"},
          {"name": "batch2", "format": "csv", "content": "id,company,plan\n2,Beta LLC,pro\n3,Gamma Inc,starter"}
        ],
        "dedupe_keys": ["id"],
        "dedupe_strategy": "last",
        "output_format": "markdown"
      }
    }
  }'
echo -e "\n"

echo "=== [Track C] OpenFDA Class I Recalls via Streamable HTTP MCP ==="
curl -sS -X POST "https://openfda-recall-snapshots.quantforge-data.workers.dev/mcp" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
      "name": "get_openfda_recall_enforcement_feed",
      "arguments": {
        "classification": "Class I",
        "limit": 3
      }
    }
  }'
echo -e "\n"

echo "=== [Track C] U.S. Federal Register Open Comment Deadlines via MCP ==="
curl -sS -X POST "https://federal-register-snapshots.quantforge-data.workers.dev/mcp" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 2,
    "method": "tools/call",
    "params": {
      "name": "get_us_federal_register_rules_feed",
      "arguments": {
        "open_comments_only": true,
        "limit": 3
      }
    }
  }'
echo -e "\n"

echo "=== [Track D] RSS / Atom AI Digest Reader (REST) ==="
curl -sS -X POST "https://rss-atom-ai-digest-reader.quantforge-data.workers.dev/v1/parse-feeds" \
  -H "Content-Type: application/json" \
  -d '{
    "feed_urls": ["https://blog.cloudflare.com/rss/"],
    "limit": 3,
    "output_format": "markdown"
  }'
echo -e "\n"

echo "=== [Track E] Website SEO, Sitemap, Robots AI Crawlers & llms.txt Auditor (REST) ==="
curl -sS -X POST "https://website-seo-llms-sitemap-auditor.quantforge-data.workers.dev/v1/audit" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://docs.anthropic.com",
    "check_sitemap": true,
    "check_llms_txt": true
  }'
echo -e "\n"

echo "=== [Track E] Web Tech Stack & OWASP Security Headers Auditor (MCP) ==="
curl -sS -X POST "https://tech-stack-security-headers-auditor.quantforge-data.workers.dev/mcp" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 11,
    "method": "tools/call",
    "params": {
      "name": "audit_tech_stack_and_headers",
      "arguments": {
        "url": "https://example.com",
        "min_security_score": 50
      }
    }
  }'
echo -e "\n"

echo "=== [Track F] Corporate Domain DNS, RDAP, SPF, DMARC & Deliverability Auditor (REST) ==="
curl -sS -X POST "https://domain-dns-rdap-deliverability-auditor.quantforge-data.workers.dev/v1/audit-domain" \
  -H "Content-Type: application/json" \
  -d '{
    "domain": "cloudflare.com",
    "include_rdap": true,
    "include_bimi": true
  }'
echo -e "\n"

echo "=== [Track G] Academic Research Papers & Preprints Search (MCP) ==="
curl -sS -X POST "https://academic-research-papers-mcp.quantforge-data.workers.dev/mcp" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 12,
    "method": "tools/call",
    "params": {
      "name": "search_papers",
      "arguments": {
        "query": "retrieval augmented generation",
        "sources": ["arxiv", "crossref"],
        "limit": 3
      }
    }
  }'
echo -e "\n"

if [ -n "${APIFY_TOKEN:-}" ]; then
  echo "=== [Optional Apify Store Batch] SEC Form D Operating Startup Funding Leads ==="
  curl -sS -X POST "https://api.apify.com/v2/acts/quantforge_data~sec-form-d-funding-leads/run-sync-get-dataset-items" \
    -H "Authorization: Bearer ${APIFY_TOKEN}" \
    -H "Content-Type: application/json" \
    -d '{
      "operating_startups_only": true,
      "new_filings_only": true,
      "limit": 5
    }'
  echo -e "\n"
else
  echo "Tip: Export APIFY_TOKEN to also run the optional Apify Store SEC Form D batch example."
fi
