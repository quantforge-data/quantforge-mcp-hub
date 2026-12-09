---
title: "Checking llms.txt, AI Crawler Rules, and SPF/DMARC from Your Editor"
published: false
description: "A practical guide to checking technical SEO, GPTBot/ClaudeBot robots.txt policies, /llms.txt, and corporate domain SPF/DMARC/RDAP health via remote MCP or curl."
tags: seo, security, mcp, webdev
---

Two pre-launch checks tend to get skipped until something breaks:

1. **Can search engines and AI crawlers actually read the site?** Things like valid canonical tags, JSON-LD, security headers, `sitemap.xml`, RFC 9309 `robots.txt` rules for `GPTBot`/`ClaudeBot`/`PerplexityBot`/`OAI-SearchBot`/`Google-Extended`, and `/llms.txt`.
2. **Is the domain properly set up for email deliverability and anti-spoofing?** Valid MX records, SPF staying within the RFC 7208 10-lookup limit, DMARC (`p=quarantine`/`p=reject` with `rua`), BIMI, DNSSEC, registrar transfer lock, RDAP expiration date, and disposable-domain checks.

Instead of opening five different web checkers before every deploy, we wrapped both checks as small stateless Cloudflare Workers that expose plain REST routes and Streamable HTTP MCP, so you can run them straight from Claude Code, Cursor, CI, or `curl` without signing up for an API key.

## 1. Connecting from Claude Code

```bash
claude mcp add --transport http domain-dns https://domain-dns-rdap-deliverability-auditor.quantforge-data.workers.dev/mcp
claude mcp add --transport http seo-llms-auditor https://website-seo-llms-sitemap-auditor.quantforge-data.workers.dev/mcp
```

From there, you can ask your editor directly:

> *"Audit `https://quantforge-hub.quantforge-data.workers.dev` for technical SEO, AI crawler rules, and `/llms.txt`, then check `cloudflare.com` and `stripe.com` for SPF/DMARC/RDAP posture."*

## 2. How the Website SEO & AI-Readiness Check Works

`audit_website_seo_and_ai_readiness` (also callable via `POST /v1/audit`) validates every redirect hop against private IPs, loopback, CGNAT, and cloud metadata endpoints (`169.254.169.254`), then computes two 0–100 scores:

### `seo_score` (0–100)
- HTTP `200` status (`15` pts)
- `<title>` present and `15–65` chars (`15` pts)
- `<meta name="description">` present and `50–160` chars (`15` pts)
- `<link rel="canonical">` (`10` pts)
- Single `<h1>` (`7` pts) + at least one `<h2>` (`3` pts)
- OpenGraph tags (`og:title`, `og:description`, `og:image`, `og:url`/`og:type`, `7` pts) + `twitter:card` (`3` pts)
- Valid Schema.org JSON-LD (`10` pts)
- Valid `/robots.txt` (`5` pts; `-15` if meta robots sets `noindex`)
- Valid XML `/sitemap.xml` (`5` pts)
- Security headers (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, up to `5` pts)

### `ai_readiness_score` (0–100)
- Core metadata (`title` `5` + `meta description` `5` + `canonical` & single `h1` `5`)
- Schema.org JSON-LD (`15` pts)
- RFC 9309 `/robots.txt` check across `GPTBot`, `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot`, and `Google-Extended` (`5` pts if explicitly allowed, `3` if unspecified, `0` + warning if disallowed)
- Valid `/sitemap.xml` (`10` pts)
- `/llms.txt` per [llmstxt.org](https://llmstxt.org/): present (`20` pts) + Markdown headings (`8` pts) + at least two documentation links (`7` pts)

### Quick `curl` example

```bash
curl -sS -X POST "https://website-seo-llms-sitemap-auditor.quantforge-data.workers.dev/v1/audit" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://quantforge-hub.quantforge-data.workers.dev",
    "check_sitemap": true,
    "check_llms_txt": true
  }'
```

Sample response:

```json
{
  "ok": true,
  "data": {
    "audited_count": 1,
    "pii_excluded": true,
    "results": [
      {
        "url": "https://quantforge-hub.quantforge-data.workers.dev/",
        "http_status": 200,
        "open_graph_complete": true,
        "twitter_card": "summary_large_image",
        "json_ld_types": ["WebSite", "ItemList"],
        "robots_txt_present": true,
        "ai_crawlers_policy": {
          "GPTBot": "allowed",
          "OAI-SearchBot": "allowed",
          "ClaudeBot": "allowed",
          "PerplexityBot": "allowed",
          "Google-Extended": "allowed"
        },
        "llms_txt_present": true,
        "sitemap_found": true,
        "sitemap_type": "urlset",
        "seo_score": 100,
        "ai_readiness_score": 100,
        "issues": [],
        "pii_excluded": true
      }
    ]
  }
}
```

## 3. Corporate Domain DNS, RDAP, SPF & DMARC Checks

`audit_domain_dns_rdap_deliverability` queries **Google Public DNS DoH JSON (`https://dns.google/resolve`)** and **RFC 7483 RDAP (`https://rdap.org/domain/<apex>`)**.

> **Small cross-platform gotcha:** During testing across Windows, Linux, and Cloudflare Workers, Windows Python `urllib.request` threw `CERTIFICATE_VERIFY_FAILED` against `cloudflare-dns.com/dns-query`, while `dns.google/resolve` and `rdap.org` returned HTTP 200 cleanly everywhere.

What it checks (without collecting personal registrant data):
- **Email authentication**: MX provider detection, RFC 7505 Null MX, RFC 7208 SPF policy (`-all`, `~all`, neutral, `+all`) plus the **10-DNS-lookup limit** and duplicate SPF detection, RFC 7489 DMARC (`p=reject`/`quarantine`/`none`, `pct`, `rua`, apex inheritance), and BIMI (`default._bimi.<domain>`).
- **Domain hygiene**: RDAP registration age (`domain_age_days`), days until expiry (`days_until_expiry`), `clientTransferProhibited` lock, `dnssec_signed`, consumer webmail detection, and a list of 95+ disposable domains.
- **No personal contact info**: Only bare domains or URLs are accepted (email addresses with `@` return HTTP 400), and RDAP `entities` / `vcardArray` registrant blocks are stripped before serializing.

### Quick `curl` example (`POST /v1/audit-domain`)

```bash
curl -sS -X POST "https://domain-dns-rdap-deliverability-auditor.quantforge-data.workers.dev/v1/audit-domain" \
  -H "Content-Type: application/json" \
  -d '{
    "domain": "cloudflare.com",
    "include_rdap": true,
    "include_bimi": true
  }'
```

Key fields returned:
- `deliverability_score` (`0..100`), `security_score` (`0..100`), `risk_level` (`low` | `medium` | `high` | `critical`)
- `mail_provider`, `mx_records`, `spf`, `dmarc`, `bimi_present`
- `is_free_email_provider`, `is_disposable_domain`, `rdap` (`domain_age_days`, `days_until_expiry`, `dnssec_signed`, `status_flags`)
- `recommendations`

## 4. Weekly Checks & Larger Batches

The free edge endpoint checks one domain per call interactively. For recurring weekly checks or larger CRM lists:
- **Weekly n8n workflow**: There is a ready-to-import BYOK template in our [GitHub repo](https://github.com/quantforge-data/quantforge-mcp-hub) that checks domains on a schedule and posts to Slack if `deliverability_score` or `security_score` drops, or if RDAP shows an expiry under 30 days.
- **Batch runs**: For 50-domain batches and CSV/JSON dataset exports, the Apify Store edition (`quantforge_data/domain-dns-rdap-deliverability-auditor`) runs at `$0.003 / domain` (`$3 / 1,000 domains`, with volume discounts).

- **Need scanned PDF OCR for your RAG ingestion pipeline too?** Our flagship [**PDF to Markdown & Scanned OCR Extractor**](https://apify.com/quantforge_data/pdf-to-llm-markdown-extractor) runs `pypdfium2` + local Tesseract OCR with built-in email/SSN/Luhn PII redaction at `$5 / 1,000 pages` flat.

Try running the `curl` command above against your own domain—it's surprising how often SPF silently crosses 10 DNS lookups after adding one more SaaS tool.
