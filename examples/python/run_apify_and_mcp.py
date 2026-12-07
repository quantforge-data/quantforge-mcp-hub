#!/usr/bin/env python3
"""QuantForge Data — Python quickstart across all 7 tracks (10 Free Remote MCPs + Apify Store Batch).

Part 1 runs with ZERO API keys and ZERO third-party packages by calling our 10 free
Streamable HTTP MCP endpoints on Cloudflare Workers (protocol 2025-03-26).

Part 2 runs optional Apify Store batch Actors when `APIFY_TOKEN` is set in the
environment (uses `apify-client` if installed, otherwise falls back to Python stdlib).

Usage:
    python run_apify_and_mcp.py
    APIFY_TOKEN=your_token_here python run_apify_and_mcp.py
"""

from __future__ import annotations

import json
import os
import urllib.request
from typing import Any


MCP_ENDPOINTS = {
    "quant_risk_calc": "https://quant-arb-risk-calc-mcp.quantforge-data.workers.dev/mcp",
    "doc_to_llm": "https://doc-to-llm-markdown-mcp.quantforge-data.workers.dev/mcp",
    "dataset_etl": "https://dataset-etl-dedupe-normalizer.quantforge-data.workers.dev/mcp",
    "openfda_recalls": "https://openfda-recall-snapshots.quantforge-data.workers.dev/mcp",
    "federal_register": "https://federal-register-snapshots.quantforge-data.workers.dev/mcp",
    "rss_digest": "https://rss-atom-ai-digest-reader.quantforge-data.workers.dev/mcp",
    "seo_llms_auditor": "https://website-seo-llms-sitemap-auditor.quantforge-data.workers.dev/mcp",
    "tech_sec_auditor": "https://tech-stack-security-headers-auditor.quantforge-data.workers.dev/mcp",
    "domain_dns": "https://domain-dns-rdap-deliverability-auditor.quantforge-data.workers.dev/mcp",
    "academic_papers": "https://academic-research-papers-mcp.quantforge-data.workers.dev/mcp",
}


def post_json(
    url: str,
    payload: dict[str, Any],
    headers: dict[str, str] | None = None,
    timeout: int = 30,
) -> Any:
    req_headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": "QuantForgePythonExample/1.1",
    }
    if headers:
        req_headers.update(headers)
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=req_headers, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def mcp_call_tool(
    endpoint_url: str,
    tool_name: str,
    arguments: dict[str, Any],
    request_id: int = 1,
) -> dict[str, Any]:
    """Invoke an MCP tool over Streamable HTTP (JSON-RPC 2.0)."""
    rpc_payload = {
        "jsonrpc": "2.0",
        "id": request_id,
        "method": "tools/call",
        "params": {
            "name": tool_name,
            "arguments": arguments,
        },
    }
    resp = post_json(endpoint_url, rpc_payload)
    if "error" in resp:
        raise RuntimeError(f"MCP error calling {tool_name}: {resp['error']}")
    result = resp.get("result", {})
    if "structuredContent" in result:
        return result["structuredContent"]
    content = result.get("content") or []
    if content and content[0].get("type") == "text":
        return json.loads(content[0]["text"])
    return result


def run_free_mcp_examples() -> None:
    print("=== Part 1: Free Zero-Auth Remote MCP Examples (10 Servers / 7 Tracks) ===\n")

    # Track A — Quant Arbitrage & Risk Math
    arb = mcp_call_tool(
        MCP_ENDPOINTS["quant_risk_calc"],
        "arb_stake_allocator",
        {
            "outcomes": [
                {"label": "Outcome A", "implied_prob": 0.46},
                {"label": "Outcome B", "implied_prob": 0.50},
            ],
            "total_bankroll": 1000,
            "fee_bps": 100,
            "fee_mode": "profit",
        },
        request_id=1,
    )
    print(
        f"[Track A] arb_stake_allocator -> is_arb={arb['is_arb']}, "
        f"net_edge_pct={arb['net_edge_pct']}%, worst_case_net_profit=${arb['worst_case_net_profit']}"
    )

    # Track B — Zero-Scraping Document-to-LLM Markdown & PII Redaction
    pii = mcp_call_tool(
        MCP_ENDPOINTS["doc_to_llm"],
        "pii_redactor_audit",
        {
            "text": "Reach ops@example.com or 415-555-0199 (server 198.51.100.7).",
            "placeholder_style": "bracket",
        },
        request_id=2,
    )
    print(
        f"[Track B] pii_redactor_audit -> total_redactions={pii['total_redactions']}, "
        f"redacted_text={pii['redacted_text']!r}"
    )

    # Track B — Dataset ETL Merge, Dedupe & LLM Normalizer
    etl = mcp_call_tool(
        MCP_ENDPOINTS["dataset_etl"],
        "merge_dedupe_datasets",
        {
            "datasets": [
                {"name": "d1", "format": "csv", "content": "id,name\n1,Alpha\n2,Beta"},
                {"name": "d2", "format": "csv", "content": "id,name\n2,Beta Updated\n3,Gamma"},
            ],
            "dedupe_keys": ["id"],
            "dedupe_strategy": "last",
            "output_format": "json",
        },
        request_id=3,
    )
    print(
        f"[Track B] merge_dedupe_datasets -> rows_out={len(etl.get('records') or [])}, "
        f"duplicates_removed={etl.get('duplicates_removed')}"
    )

    # Track C — U.S. Federal Public Domain Feeds (OpenFDA + Federal Register)
    fda = mcp_call_tool(
        MCP_ENDPOINTS["openfda_recalls"],
        "get_openfda_recall_enforcement_feed",
        {"classification": "Class I", "limit": 3},
        request_id=4,
    )
    print(
        f"[Track C] get_openfda_recall_enforcement_feed -> "
        f"returned={fda['count']} / snapshot={fda['total_snapshot_records']} (pii_excluded={fda['pii_excluded']})"
    )

    fr = mcp_call_tool(
        MCP_ENDPOINTS["federal_register"],
        "get_us_federal_register_rules_feed",
        {"open_comments_only": True, "limit": 3},
        request_id=5,
    )
    print(
        f"[Track C] get_us_federal_register_rules_feed -> "
        f"returned={fr['count']} / snapshot={fr['total_snapshot_records']}"
    )

    # Track D — RSS / Atom AI Digest Reader
    rss = mcp_call_tool(
        MCP_ENDPOINTS["rss_digest"],
        "parse_rss_atom_feeds",
        {
            "feed_urls": ["https://blog.cloudflare.com/rss/"],
            "limit": 3,
            "output_format": "markdown",
        },
        request_id=6,
    )
    print(
        f"[Track D] parse_rss_atom_feeds -> items_returned={rss['items_returned']}, "
        f"total_estimated_tokens={rss['total_estimated_tokens']}"
    )

    # Track E — Website Technical SEO, Robots AI Crawlers & llms.txt Auditor
    seo = mcp_call_tool(
        MCP_ENDPOINTS["seo_llms_auditor"],
        "audit_website_seo_and_ai_readiness",
        {
            "url": "https://example.com",
            "check_sitemap": False,
            "check_llms_txt": True,
        },
        request_id=7,
    )
    first_site = (seo.get("results") or [{}])[0]
    print(
        f"[Track E] audit_website_seo_and_ai_readiness -> "
        f"seo_score={first_site.get('seo_score')}, "
        f"ai_readiness_score={first_site.get('ai_readiness_score')}"
    )

    # Track E — Web Tech Stack & OWASP Security Headers Auditor
    sec = mcp_call_tool(
        MCP_ENDPOINTS["tech_sec_auditor"],
        "audit_tech_stack_and_headers",
        {"url": "https://example.com", "min_security_score": 0},
        request_id=8,
    )
    print(
        f"[Track E] audit_tech_stack_and_headers -> "
        f"grade={sec.get('security_grade')}, score={sec.get('security_score')}, "
        f"technologies={len(sec.get('technologies') or [])}"
    )

    # Track F — Corporate Domain DNS, RDAP, SPF, DMARC & Deliverability Auditor
    dns = mcp_call_tool(
        MCP_ENDPOINTS["domain_dns"],
        "audit_domain_dns_rdap_deliverability",
        {"domain": "cloudflare.com", "include_rdap": True, "include_bimi": True},
        request_id=9,
    )
    print(
        f"[Track F] audit_domain_dns_rdap_deliverability -> "
        f"mail_provider={dns.get('mail_provider')}, "
        f"deliverability_score={dns.get('deliverability_score')}, "
        f"security_score={dns.get('security_score')}, risk_level={dns.get('risk_level')}"
    )

    # Track G — Academic Research Papers, Citations & Preprints MCP
    papers = mcp_call_tool(
        MCP_ENDPOINTS["academic_papers"],
        "search_papers",
        {"query": "retrieval augmented generation", "sources": ["arxiv", "crossref"], "limit": 2},
        request_id=10,
    )
    print(
        f"[Track G] search_papers -> total_returned={papers.get('returned_count', len(papers.get('papers') or []))}, "
        f"pii_excluded={papers.get('pii_excluded')}"
    )


def run_apify_actor_sync(actor_slug: str, run_input: dict[str, Any], token: str) -> list[dict[str, Any]]:
    """Run an Apify Actor synchronously and return Dataset items."""
    try:
        from apify_client import ApifyClient  # type: ignore

        client = ApifyClient(token)
        run = client.actor(actor_slug).call(run_input=run_input)
        return list(client.dataset(run["defaultDatasetId"]).iterate_items())
    except ImportError:
        api_slug = actor_slug.replace("/", "~")
        url = f"https://api.apify.com/v2/acts/{api_slug}/run-sync-get-dataset-items"
        return post_json(url, run_input, headers={"Authorization": f"Bearer {token}"}, timeout=120)


def run_apify_batch_examples(token: str) -> None:
    print("\n=== Part 2: Apify Store Batch Examples (Scheduled / Dataset Exports) ===\n")

    form_d_items = run_apify_actor_sync(
        "quantforge_data/sec-form-d-funding-leads",
        {"operating_startups_only": True, "new_filings_only": True, "limit": 5},
        token,
    )
    print(f"[Apify Track C] sec-form-d-funding-leads -> {len(form_d_items)} records")
    for item in form_d_items[:3]:
        print(
            f"  - {item.get('entity_name')} ({item.get('industry_group')}, "
            f"{item.get('issuer_state_or_country')}) | sold=${item.get('total_sold_usd')} | "
            f"tier={item.get('funding_tier')}"
        )

    perp_items = run_apify_actor_sync(
        "quantforge_data/crypto-perp-funding-arb",
        {"cross_venue_only": True, "min_oi_usd": 5_000_000, "sort_by": "spread", "limit": 5},
        token,
    )
    print(f"[Apify Track A] crypto-perp-funding-arb -> {len(perp_items)} records")
    for item in perp_items[:3]:
        print(
            f"  - {item.get('symbol')} | spread_apr={item.get('cross_venue_spread_apr_pct')}% | "
            f"signal={item.get('carry_signal')} | oi=${item.get('open_interest_usd')}"
        )


def main() -> int:
    run_free_mcp_examples()
    token = os.environ.get("APIFY_TOKEN", "").strip()
    if token:
        run_apify_batch_examples(token)
    else:
        print(
            "\nSkipping Part 2 (Apify batch runs): set APIFY_TOKEN in your environment "
            "to run quantforge_data/* Actors on Apify Store."
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
