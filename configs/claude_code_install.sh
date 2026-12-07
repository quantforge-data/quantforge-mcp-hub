#!/usr/bin/env bash
# Register all 10 zero-auth QuantForge Data remote Streamable HTTP MCP servers in Claude Code.
# Protocol: MCP Streamable HTTP (2025-03-26) | Auth: None (no API keys required)
# Docs: https://quantforge-hub.quantforge-data.workers.dev

set -euo pipefail

if ! command -v claude >/dev/null 2>&1; then
  echo "Error: 'claude' CLI not found in PATH. Install Claude Code first." >&2
  exit 1
fi

echo "Registering 10 zero-auth QuantForge Data MCP servers..."

claude mcp add --transport http doc-to-llm https://doc-to-llm-markdown-mcp.quantforge-data.workers.dev/mcp
claude mcp add --transport http dataset-etl https://dataset-etl-dedupe-normalizer.quantforge-data.workers.dev/mcp
claude mcp add --transport http rss-digest https://rss-atom-ai-digest-reader.quantforge-data.workers.dev/mcp
claude mcp add --transport http seo-llms-auditor https://website-seo-llms-sitemap-auditor.quantforge-data.workers.dev/mcp
claude mcp add --transport http tech-sec-auditor https://tech-stack-security-headers-auditor.quantforge-data.workers.dev/mcp
claude mcp add --transport http domain-dns https://domain-dns-rdap-deliverability-auditor.quantforge-data.workers.dev/mcp
claude mcp add --transport http openfda-recalls https://openfda-recall-snapshots.quantforge-data.workers.dev/mcp
claude mcp add --transport http federal-register https://federal-register-snapshots.quantforge-data.workers.dev/mcp
claude mcp add --transport http quant-risk-calc https://quant-arb-risk-calc-mcp.quantforge-data.workers.dev/mcp
claude mcp add --transport http academic-papers https://academic-research-papers-mcp.quantforge-data.workers.dev/mcp

echo ""
echo "Done. Registered MCP servers:"
claude mcp list
