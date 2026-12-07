---
title: "Cleaning HTML, Tables, and PII for RAG Without Headless Browsers"
published: false
description: "How we built a zero-dependency Cloudflare Workers MCP tool for HTML-to-Markdown, typed table parsing, heading-aware chunking, and Luhn-checked PII redaction."
tags: mcp, cloudflare, rag, ai
---

Most RAG pipelines end up repeating the same four messy prep steps: stripping `<nav>` and `<script>` noise out of HTML, turning CSV/Markdown/HTML tables into typed JSON, slicing documents into token-sized chunks without losing heading context, and redacting emails or payment cards before text hits an embedding API.

Too often, teams solve this by spinning up a headless browser container, bundling 40 MB of dependencies, or paying an LLM to clean its own prompt input.

We built **`doc-to-llm-markdown-mcp`** as a plain, zero-dependency Web-Standards JS utility that runs on a free Cloudflare Worker (~1ms cold start, no login, no stored payloads) and only operates on text you pass in directly—no outbound scraping or `fetch()` calls.

## Quick setup (no API key)

### Claude Code
```bash
claude mcp add --transport http doc-to-llm https://doc-to-llm-markdown-mcp.quantforge-data.workers.dev/mcp
```

### Cursor / Windsurf (`.cursor/mcp.json`)
```json
{
  "mcpServers": {
    "quantforge-doc-to-llm": {
      "url": "https://doc-to-llm-markdown-mcp.quantforge-data.workers.dev/mcp"
    }
  }
}
```

You can also hit the REST routes (`/v1/*`) directly with `curl`.

## Why zero dependencies and zero outbound `fetch()`

Every tool in `doc-to-llm-markdown-mcp` works strictly on caller-supplied text:
- **Zero outbound network calls**: no scraping ToS headaches, no SSRF attack surface, and no upstream timeouts.
- **Zero npm dependencies**: uses built-in Web Standards (`TextEncoder`, `URL`, `crypto.subtle.digest('SHA-256', ...)`).
- **1 MB payload cap**: stays comfortably inside Cloudflare Workers Free Tier's `10ms` CPU budget.
- **No persistence**: inputs are processed in memory and discarded.

## Walkthrough of the 4 tools

### 1. `html_to_llm_markdown` (`POST /v1/html-to-markdown`)

Strips `<head>`, `<script>`, `<style>`, `<noscript>`, `<svg>`, `<iframe>`, and `<template>` (plus `<nav>`, `<header>`, `<footer>`, `<aside>` when `strip_nav: true`) while protecting `<pre>` code blocks with placeholders so whitespace cleanup doesn't break indentation. HTML `<table>` elements are emitted both inline as Markdown tables and separately as structured JSON.

```bash
curl -sS -X POST "https://doc-to-llm-markdown-mcp.quantforge-data.workers.dev/v1/html-to-markdown" \
  -H "Content-Type: application/json" \
  -d '{
    "html": "<nav>Skip Me</nav><article><h1>Q4 Engineering Update</h1><p>Clean <strong>RAG</strong> preprocessing.</p><table><tr><th>Metric</th><th>Value</th></tr><tr><td>Cold Start</td><td>1ms</td></tr></table></article>",
    "strip_nav": true,
    "include_links": true
  }'
```

Returned fields under `data`:
- `title`, `markdown`, `headings` (`[{ level, text }]`), `tables`, `links` (deduplicated)
- `stats`: `input_bytes`, `output_bytes`, `compression_ratio`, `estimated_tokens`, `headings_count`, `tables_count`, `links_count`, `content_sha256`

### 2. `table_to_structured_json` (`POST /v1/table-to-json`)

Auto-detects `csv`, `tsv`, `markdown`, or `html` (`format: "auto"`), handles quoted RFC 4180 CSV fields, disambiguates duplicate column headers (`price`, `price_2`), infers scalar types (`integer`, `number`, `boolean`, `null`, `string`), and reports per-column `null_count` and `completeness_ratio`.

```bash
curl -sS -X POST "https://doc-to-llm-markdown-mcp.quantforge-data.workers.dev/v1/table-to-json" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "| service | price_per_1k | pii_excluded |\n| --- | --- | --- |\n| doc-to-llm | 2.00 | true |\n| rss-digest | 1.50 | true |",
    "format": "auto",
    "infer_types": true
  }'
```

### 3. `rag_semantic_chunker` (`POST /v1/rag-chunk`)

Fixed-character splitting tends to slice right through Markdown sections and separate chunks from their headings. `rag_semantic_chunker` tracks a live heading stack (`#`..`######`), splits on heading boundaries when `preserve_headings: true`, attaches `heading_path` breadcrumbs to each chunk, carries `overlap_tokens` across paragraphs, splits oversized paragraphs on word boundaries, and attaches a WebCrypto `sha256` per chunk for deduplication.

```bash
curl -sS -X POST "https://doc-to-llm-markdown-mcp.quantforge-data.workers.dev/v1/rag-chunk" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "# Ingestion Guide\n\n## Deduplication\n\nStore each chunk SHA-256 hash so re-indexing skips unchanged sections.\n\n## Redaction\n\nRun PII redaction before generating embeddings.",
    "max_tokens": 64,
    "overlap_tokens": 8,
    "preserve_headings": true
  }'
```

### 4. `pii_redactor_audit` (`POST /v1/redact-pii`)

Redacts five common PII categories (`email`, `phone`, `ssn`, `credit_card`, `ipv4`) using either `[REDACTED_EMAIL]` (`placeholder_style: "bracket"`) or `***` (`placeholder_style: "mask"`).

One small detail that cuts down false positives: **13–19 digit card candidates are verified with the Luhn checksum** before redacting. That way random 16-digit order IDs or tracking numbers stay intact while real payment cards get scrubbed.

The response also never echoes matched raw values back into logs; it only returns `redacted_text`, `pii_detected`, `total_redactions`, `counts_by_category`, and `redacted_sha256`.

```bash
curl -sS -X POST "https://doc-to-llm-markdown-mcp.quantforge-data.workers.dev/v1/redact-pii" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Contact ops@example.com or 415-555-0199 from 198.51.100.42 (test card 4111-1111-1111-1111, order 9999-8888-7777-6661).",
    "placeholder_style": "bracket"
  }'
```

Response:
```json
{
  "ok": true,
  "data": {
    "redacted_text": "Contact [REDACTED_EMAIL] or [REDACTED_PHONE] from [REDACTED_IPV4] (test card [REDACTED_CREDIT_CARD], order 9999-8888-7777-6661).",
    "pii_detected": true,
    "total_redactions": 4,
    "counts_by_category": {
      "email": 1,
      "phone": 1,
      "ssn": 0,
      "credit_card": 1,
      "ipv4": 1
    },
    "redacted_sha256": "..."
  }
}
```

## Source & examples

All MCP configs, `curl`/Python/Node snippets, and our newer PDF + Tesseract OCR and FFmpeg tools are linked from [github.com/quantforge-data/quantforge-mcp-hub](https://github.com/quantforge-data/quantforge-mcp-hub) and [quantforge-hub.quantforge-data.workers.dev](https://quantforge-hub.quantforge-data.workers.dev).

If you run into gnarly HTML tables or Markdown edge cases in your RAG pipeline, drop an example in the comments—we're always looking for real inputs to test against.
