# Auditing /llms.txt, AI Crawler robots.txt Policies, and SPF/DMARC/RDAP Deliverability Directly from Claude Code & Cursor via Free Remote MCP

> A practical engineering guide to checking Technical SEO, GPTBot/ClaudeBot/PerplexityBot access, /llms.txt readiness, and corporate domain DNS/SPF/DMARC/RDAP hygiene from your AI coding agent or CI pipeline.

Two recurring pre-launch checks slip through the cracks on almost every engineering team:
1. **Is our site actually readable by modern search and AI discovery crawlers?** (Valid canonical tags, Schema.org JSON-LD, security headers, `sitemap.xml`, RFC 9309 `robots.txt` policies for `GPTBot`/`ClaudeBot`/`PerplexityBot`/`OAI-SearchBot`/`Google-Extended`, and a structured `/llms.txt`.)
2. **Is our corporate domain—or a B2B signup domain—properly configured for email deliverability and anti-spoofing?** (Valid MX, SPF within the RFC 7208 10-lookup limit, DMARC `p=quarantine`/`p=reject` with `rua`, BIMI, DNSSEC, registrar transfer lock, RDAP expiry window, and disposable/burner domain detection.)

We deployed both auditors as **stateless, zero-auth Streamable HTTP MCP + REST services on Cloudflare Workers** so you can run them directly inside Claude Code, Cursor, VS Code, CI pipelines, or n8n—without signing up for anything.

- **Website SEO, Sitemap, Robots & `llms.txt` Auditor**: `https://website-seo-llms-sitemap-auditor.ryu-7f5.workers.dev/mcp`
- **Corporate Domain DNS, RDAP, SPF, DMARC & Deliverability Auditor**: `https://domain-dns-rdap-deliverability-auditor.ryu-7f5.workers.dev/mcp`
- **Web Tech Stack & OWASP Security Headers Auditor**: `https://tech-stack-security-headers-auditor.ryu-7f5.workers.dev/mcp`
- **Public GitHub Content Hub (Configs & n8n Templates)**: https://github.com/quantforge-data/quantforge-mcp-hub
- **Live Hub**: https://quantforge-hub.ryu-7f5.workers.dev

---

## 1. Connect Both Auditors to Claude Code in 2 Commands

```bash
claude mcp add --transport http seo-llms-auditor https://website-seo-llms-sitemap-auditor.ryu-7f5.workers.dev/mcp
claude mcp add --transport http domain-dns https://domain-dns-rdap-deliverability-auditor.ryu-7f5.workers.dev/mcp
```

Once connected, you can prompt Claude Code directly:
> *"Audit `https://quantforge-hub.ryu-7f5.workers.dev` for technical SEO, AI crawler rules, and `/llms.txt`, then check `cloudflare.com` and `stripe.com` for SPF/DMARC/RDAP security posture."*

---

## 2. Under the Hood: Website Technical SEO & AI-Readiness Scoring (0–100)

`audit_website_seo_and_ai_readiness` (also available at `POST /v1/audit` for up to 10 public URLs) enforces strict SSRF blocking (rejecting loopback, RFC 1918 private ranges, CGNAT, numeric IP literals, and `169.254.169.254` across every redirect hop) and computes two separate deterministic scores:

### `seo_score` (0–100)
- HTTP `200` status (`15` pts)
- `<title>` present & `15–65` chars (`15` pts)
- `<meta name="description">` present & `50–160` chars (`15` pts)
- `<link rel="canonical">` (`10` pts)
- Exactly one `<h1>` (`7` pts) + at least one `<h2>` (`3` pts)
- Complete OpenGraph tags (`og:title`, `og:description`, `og:image`, `og:url`/`og:type`) (`7` pts) + `twitter:card` (`3` pts)
- Valid Schema.org JSON-LD (`10` pts)
- Valid `/robots.txt` (`5` pts; `-15` penalty if meta robots declares `noindex`)
- Valid XML `/sitemap.xml` (`urlset` or `sitemapindex`) (`5` pts)
- HTTP security headers (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`) (up to `5` pts)

### `ai_readiness_score` (0–100)
- Core metadata (`title` `5` + `meta description` `5` + `canonical` & single `h1` `5`)
- Schema.org JSON-LD (`15` pts)
- RFC 9309 `/robots.txt` policy check across 5 major AI crawlers: **`GPTBot`**, **`OAI-SearchBot`**, **`ClaudeBot`**, **`PerplexityBot`**, **`Google-Extended`** (`5` pts each if explicitly `allowed`, `3` pts if `unspecified`, `0` + issue flag if `disallowed`)
- Valid `/sitemap.xml` (`10` pts)
- `/llms.txt` per [llmstxt.org](https://llmstxt.org/): present (`20` pts) + Markdown headings (`8` pts) + `>= 2` documentation links (`7` pts)

### Live Example (Dogfooding Our Own Hub)
```bash
curl -sS -X POST "https://website-seo-llms-sitemap-auditor.ryu-7f5.workers.dev/v1/audit" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://quantforge-hub.ryu-7f5.workers.dev",
    "check_sitemap": true,
    "check_llms_txt": true
  }'
```

Sample response structure:
```json
{
  "ok": true,
  "data": {
    "audited_count": 1,
    "pii_excluded": true,
    "results": [
      {
        "url": "https://quantforge-hub.ryu-7f5.workers.dev/",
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

---

## 3. Under the Hood: Corporate Domain DNS, RDAP, SPF, DMARC & Deliverability Auditor

`audit_domain_dns_rdap_deliverability` (single) and `audit_domains_batch` (up to 50 domains in parallel) query **Google Public DNS DoH JSON (`https://dns.google/resolve`)** and **RFC 7483 RDAP (`https://rdap.org/domain/<apex>`)**.

> **Engineering Note on DoH Reliability**: During cross-platform testing on Windows, Linux, and Cloudflare Workers, we observed Windows Python `urllib.request` hitting `CERTIFICATE_VERIFY_FAILED` on `cloudflare-dns.com/dns-query`, whereas `dns.google/resolve` and `rdap.org` resolved cleanly with HTTP 200 across all runtimes.

### What It Evaluates (Strictly PII-Free)
- **Email Auth**: MX provider classification, RFC 7505 Null MX detection, RFC 7208 SPF policy (`hardfail` `-all`, `softfail` `~all`, `neutral`, permissive `+all`) + **10-DNS-lookup limit check** + duplicate SPF record detection, RFC 7489 DMARC (`p=reject`/`quarantine`/`none`, `pct`, `rua`, apex inheritance for subdomains), and BIMI (`default._bimi.<domain>`).
- **Domain Hygiene & Fraud Signals**: RDAP registration age (`domain_age_days`), expiry countdown (`days_until_expiry`), `clientTransferProhibited` lock, `dnssec_signed`, free consumer webmail detection, and a curated list of 95+ disposable/burner domains.
- **Fail-Closed Privacy (`pii_excluded: true`)**: Bare domains or URLs only (email addresses containing `@` are rejected with HTTP 400). All RDAP `entities` and `vcardArray` registrant blocks are stripped before serialization, followed by a fail-closed email regex guard on the final JSON response.

### Live Example (`POST /v1/audit-domain`)
```bash
curl -sS -X POST "https://domain-dns-rdap-deliverability-auditor.ryu-7f5.workers.dev/v1/audit-domain" \
  -H "Content-Type: application/json" \
  -d '{
    "domain": "cloudflare.com",
    "include_rdap": true,
    "include_bimi": true
  }'
```

Key output fields:
- `deliverability_score` (`0..100`), `security_score` (`0..100`), `risk_level` (`low` | `medium` | `high` | `critical`)
- `mail_provider`, `mx_records`, `spf`, `dmarc`, `bimi_present`
- `is_free_email_provider`, `is_disposable_domain`, `rdap` (`domain_age_days`, `days_until_expiry`, `dnssec_signed`, `status_flags`)
- `recommendations` (deterministic remediation steps)

---

## 4. Automating Weekly Regression Checks (CI / n8n / Apify Batch)

- **Weekly n8n Workflow**: We published a ready-to-import BYOK n8n template that audits both your domains (`/v1/audit-batch`) and key landing URLs (`/v1/audit`) in parallel every week and posts a Slack alert whenever `deliverability_score`, `security_score`, `seo_score`, or `ai_readiness_score` drops below threshold—or when RDAP shows a domain expiring in `< 30` days.
- **Large Batches & Datasets**: For agency lists or CRM backfills (hundreds to thousands of domains/sites with CSV/JSON export and schedules), both tools also run as `256 MB` Apify Store Actors (`quantforge_data/domain-dns-rdap-deliverability-auditor` at `$2.00 / 1,000 domains` and `quantforge_data/website-seo-llms-sitemap-auditor` at `$5.00 / 1,000 site audits`).

Try running the `curl` commands above against your own production domain and homepage—curious what `seo_score` / `ai_readiness_score` / `deliverability_score` surprises show up!
