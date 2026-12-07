#!/usr/bin/env node
/**
 * QuantForge Data — Zero-dependency Node.js 18+ ESM client for all 10 free Remote MCP servers
 * (Streamable HTTP MCP 2025-03-26) across 7 tracks + optional Apify Store batch API call.
 *
 * Usage:
 *   node call_mcp_tools.mjs
 *   APIFY_TOKEN=your_token_here node call_mcp_tools.mjs
 */

const SERVERS = [
  {
    track: 'Track A (Quant / Trading)',
    name: 'quant-arb-risk-calc-mcp',
    url: 'https://quant-arb-risk-calc-mcp.quantforge-data.workers.dev/mcp',
    sampleTool: 'kelly_position_sizer',
    sampleArgs: {
      p: 0.58,
      decimal_odds: 2.0,
      fraction: 0.25,
      max_position_pct: 10,
      bankroll: 10000,
    },
  },
  {
    track: 'Track B (Document / RAG)',
    name: 'doc-to-llm-markdown-mcp',
    url: 'https://doc-to-llm-markdown-mcp.quantforge-data.workers.dev/mcp',
    sampleTool: 'rag_semantic_chunker',
    sampleArgs: {
      text: '# Architecture\n\nCloudflare Workers run deterministic RAG preprocessing at the edge.\n\n## Privacy\n\nNo caller payloads or PII are stored.',
      max_tokens: 64,
      overlap_tokens: 8,
      preserve_headings: true,
    },
  },
  {
    track: 'Track B (Data / ETL)',
    name: 'dataset-etl-dedupe-normalizer',
    url: 'https://dataset-etl-dedupe-normalizer.quantforge-data.workers.dev/mcp',
    sampleTool: 'merge_dedupe_datasets',
    sampleArgs: {
      datasets: [
        { name: 'a', format: 'csv', content: 'id,vendor,tier\n1,Cloudflare,edge\n2,Apify,batch' },
        { name: 'b', format: 'csv', content: 'id,vendor,tier\n2,Apify,ppe\n3,Glama,directory' },
      ],
      dedupe_keys: ['id'],
      dedupe_strategy: 'last',
      output_format: 'json',
    },
  },
  {
    track: 'Track C (U.S. Gov Regulatory)',
    name: 'openfda-recall-snapshots',
    url: 'https://openfda-recall-snapshots.quantforge-data.workers.dev/mcp',
    sampleTool: 'get_openfda_recall_enforcement_feed',
    sampleArgs: {
      classification: 'Class I',
      limit: 2,
    },
  },
  {
    track: 'Track C (U.S. Gov Regulatory)',
    name: 'federal-register-snapshots',
    url: 'https://federal-register-snapshots.quantforge-data.workers.dev/mcp',
    sampleTool: 'get_us_federal_register_rules_feed',
    sampleArgs: {
      open_comments_only: true,
      limit: 2,
    },
  },
  {
    track: 'Track D (Content / News)',
    name: 'rss-atom-ai-digest-reader',
    url: 'https://rss-atom-ai-digest-reader.quantforge-data.workers.dev/mcp',
    sampleTool: 'parse_rss_atom_feeds',
    sampleArgs: {
      feed_urls: ['https://blog.cloudflare.com/rss/'],
      limit: 2,
      output_format: 'markdown',
    },
  },
  {
    track: 'Track E (Technical SEO / llms.txt)',
    name: 'website-seo-llms-sitemap-auditor',
    url: 'https://website-seo-llms-sitemap-auditor.quantforge-data.workers.dev/mcp',
    sampleTool: 'audit_website_seo_and_ai_readiness',
    sampleArgs: {
      url: 'https://example.com',
      check_sitemap: false,
      check_llms_txt: true,
    },
  },
  {
    track: 'Track E (DevSecOps / CI)',
    name: 'tech-stack-security-headers-auditor',
    url: 'https://tech-stack-security-headers-auditor.quantforge-data.workers.dev/mcp',
    sampleTool: 'audit_tech_stack_and_headers',
    sampleArgs: {
      url: 'https://example.com',
      min_security_score: 0,
    },
  },
  {
    track: 'Track F (B2B Ops / Domain DNS)',
    name: 'domain-dns-rdap-deliverability-auditor',
    url: 'https://domain-dns-rdap-deliverability-auditor.quantforge-data.workers.dev/mcp',
    sampleTool: 'audit_domain_dns_rdap_deliverability',
    sampleArgs: {
      domain: 'stripe.com',
      include_rdap: true,
      include_bimi: true,
    },
  },
  {
    track: 'Track G (Academic R&D)',
    name: 'academic-research-papers-mcp',
    url: 'https://academic-research-papers-mcp.quantforge-data.workers.dev/mcp',
    sampleTool: 'search_papers',
    sampleArgs: {
      query: 'model context protocol',
      sources: ['arxiv', 'crossref'],
      limit: 2,
    },
  },
];

async function mcpRequest(url, method, params = {}, id = 1) {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${url}: ${await res.text()}`);
  }
  const data = await res.json();
  if (data.error) {
    throw new Error(`JSON-RPC ${data.error.code}: ${data.error.message}`);
  }
  return data.result;
}

async function runAllMcpServers() {
  console.log('=== QuantForge Data: Live MCP Handshake + Tool Execution (10 Servers / 7 Tracks) ===\n');

  for (let i = 0; i < SERVERS.length; i += 1) {
    const srv = SERVERS[i];
    const initRes = await mcpRequest(
      srv.url,
      'initialize',
      {
        protocolVersion: '2025-03-26',
        capabilities: {},
        clientInfo: { name: 'quantforge-node-example', version: '1.1.0' },
      },
      i * 10 + 1,
    );
    const listRes = await mcpRequest(srv.url, 'tools/list', {}, i * 10 + 2);
    const toolNames = (listRes.tools || []).map((t) => t.name);

    const callRes = await mcpRequest(
      srv.url,
      'tools/call',
      { name: srv.sampleTool, arguments: srv.sampleArgs },
      i * 10 + 3,
    );
    const structured =
      callRes.structuredContent ||
      (callRes.content?.[0]?.text ? JSON.parse(callRes.content[0].text) : callRes);

    console.log(`[${srv.track}] ${srv.name}`);
    console.log(`  protocol : ${initRes.protocolVersion}`);
    console.log(`  tools    : ${toolNames.join(', ')}`);
    console.log(`  sample   : ${srv.sampleTool} -> keys=[${Object.keys(structured).slice(0, 6).join(', ')}]`);
  }
}

async function runOptionalApifyBatch(token) {
  console.log('\n=== Optional Apify Store Batch Run (quantforge_data/doc-to-llm-markdown-mcp) ===\n');
  const res = await fetch(
    'https://api.apify.com/v2/acts/quantforge_data~doc-to-llm-markdown-mcp/run-sync-get-dataset-items',
    {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        operation: 'table_to_structured_json',
        content: 'tool,price_per_1k,pii_excluded\ndoc-to-llm,2.00,true\nrss-digest,1.00,true',
        format: 'csv',
        infer_types: true,
      }),
    },
  );
  if (!res.ok) {
    throw new Error(`Apify API HTTP ${res.status}: ${await res.text()}`);
  }
  const items = await res.json();
  console.log(`Apify returned ${items.length} dataset record(s):`, JSON.stringify(items[0], null, 2));
}

async function main() {
  await runAllMcpServers();
  const apifyToken = (process.env.APIFY_TOKEN || '').trim();
  if (apifyToken) {
    await runOptionalApifyBatch(apifyToken);
  } else {
    console.log('\nTip: Set APIFY_TOKEN to also run the optional Apify Store batch example.');
  }
}

main().catch((err) => {
  console.error('Execution failed:', err);
  process.exitCode = 1;
});
