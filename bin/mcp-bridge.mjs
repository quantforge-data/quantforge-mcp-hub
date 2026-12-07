#!/usr/bin/env node
/**
 * @quantforge-data/mcp-bridge — Zero-dependency MCP stdio <-> Streamable HTTP bridge.
 *
 * Uses Node.js 18+ built-ins only (no external npm packages).
 * Reads newline-delimited JSON-RPC 2.0 messages from stdin, forwards them via HTTP POST
 * to any QuantForge Data Streamable HTTP MCP endpoint (or a custom --url), and emits
 * newline-delimited JSON-RPC responses to stdout. All diagnostics go to stderr only.
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { pathToFileURL } from 'node:url';

export const BRIDGE_VERSION = '1.1.0';
const DEFAULT_TIMEOUT_MS = 30_000;
const MIN_TIMEOUT_MS = 1_000;
const MAX_TIMEOUT_MS = 120_000;

export const SERVERS = [
  {
    alias: 'academic-papers',
    id: 'academic-research-papers-mcp',
    title: 'Academic Research Papers, Citations & BibTeX MCP (OpenAlex/Crossref/arXiv/PubMed)',
    url: 'https://academic-research-papers-mcp.quantforge-data.workers.dev/mcp',
    apifyUrl: 'https://apify.com/quantforge_data/academic-research-papers-mcp',
  },
  {
    alias: 'dataset-etl',
    id: 'dataset-etl-dedupe-normalizer',
    title: 'CSV/JSON Dataset Merge, Deduplicate & Schema Normalizer MCP',
    url: 'https://dataset-etl-dedupe-normalizer.quantforge-data.workers.dev/mcp',
    apifyUrl: 'https://apify.com/quantforge_data/dataset-etl-dedupe-normalizer',
  },
  {
    alias: 'tech-sec',
    id: 'tech-stack-security-headers-auditor',
    title: 'Web Tech Stack & OWASP Security Headers Auditor MCP',
    url: 'https://tech-stack-security-headers-auditor.quantforge-data.workers.dev/mcp',
    apifyUrl: 'https://apify.com/quantforge_data/tech-stack-security-headers-auditor',
  },
  {
    alias: 'doc-to-llm',
    id: 'doc-to-llm-markdown-mcp',
    title: 'Doc-to-LLM Markdown, Table JSON, RAG Chunker & PII Redactor',
    url: 'https://doc-to-llm-markdown-mcp.quantforge-data.workers.dev/mcp',
    apifyUrl: 'https://apify.com/quantforge_data/doc-to-llm-markdown-mcp',
  },
  {
    alias: 'quant-arb',
    id: 'quant-arb-risk-calc-mcp',
    title: 'Quant Arbitrage & Risk Calculator',
    url: 'https://quant-arb-risk-calc-mcp.quantforge-data.workers.dev/mcp',
    apifyUrl: 'https://apify.com/quantforge_data',
  },
  {
    alias: 'rss-digest',
    id: 'rss-atom-ai-digest-reader',
    title: 'RSS, Atom & Podcast AI Digest Reader',
    url: 'https://rss-atom-ai-digest-reader.quantforge-data.workers.dev/mcp',
    apifyUrl: 'https://apify.com/quantforge_data/rss-atom-ai-digest-reader',
  },
  {
    alias: 'seo-llms',
    id: 'website-seo-llms-sitemap-auditor',
    title: 'Website SEO, Sitemap, Robots & llms.txt AI Auditor',
    url: 'https://website-seo-llms-sitemap-auditor.quantforge-data.workers.dev/mcp',
    apifyUrl: 'https://apify.com/quantforge_data/website-seo-llms-sitemap-auditor',
  },
  {
    alias: 'dns-rdap',
    id: 'domain-dns-rdap-deliverability-auditor',
    title: 'Domain DNS, RDAP, SPF, DMARC & Deliverability Auditor',
    url: 'https://domain-dns-rdap-deliverability-auditor.quantforge-data.workers.dev/mcp',
    apifyUrl: 'https://apify.com/quantforge_data/domain-dns-rdap-deliverability-auditor',
  },
  {
    alias: 'openfda',
    id: 'openfda-recall-enforcement-feed',
    title: 'U.S. OpenFDA Drug, Food & Device Recall Enforcement Feed',
    url: 'https://openfda-recall-snapshots.quantforge-data.workers.dev/mcp',
    apifyUrl: 'https://apify.com/quantforge_data/openfda-recall-enforcement-feed',
  },
  {
    alias: 'federal-register',
    id: 'us-federal-register-rules-feed',
    title: 'U.S. Federal Register Rules, Orders & Comment Alerts Feed',
    url: 'https://federal-register-snapshots.quantforge-data.workers.dev/mcp',
    apifyUrl: 'https://apify.com/quantforge_data/us-federal-register-rules-feed',
  },
];

const SERVER_LOOKUP = new Map();
for (const srv of SERVERS) {
  SERVER_LOOKUP.set(srv.alias, srv);
  SERVER_LOOKUP.set(srv.id, srv);
}

export function validateEndpointUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    throw new Error('Endpoint URL must be a non-empty http:// or https:// URL.');
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error(`Invalid URL: ${rawUrl}`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Unsupported protocol "${parsed.protocol}"; only http: and https: are allowed.`);
  }
  if (parsed.username || parsed.password) {
    throw new Error('Endpoint URL must not contain embedded credentials.');
  }
  return parsed.toString();
}

export function parseArgs(argv) {
  const opts = {
    server: null,
    url: null,
    list: false,
    json: false,
    help: false,
    version: false,
    timeoutMs: DEFAULT_TIMEOUT_MS,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--version' || arg === '-v') {
      opts.version = true;
    } else if (arg === '--list' || arg === '-l') {
      opts.list = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--server' || arg === '-s') {
      const val = argv[i + 1];
      if (!val || val.startsWith('-')) {
        throw new Error(`Missing value after ${arg}`);
      }
      opts.server = val.trim();
      i += 1;
    } else if (arg.startsWith('--server=')) {
      opts.server = arg.slice('--server='.length).trim();
    } else if (arg === '--url' || arg === '-u') {
      const val = argv[i + 1];
      if (!val || val.startsWith('-')) {
        throw new Error(`Missing value after ${arg}`);
      }
      opts.url = val.trim();
      i += 1;
    } else if (arg.startsWith('--url=')) {
      opts.url = arg.slice('--url='.length).trim();
    } else if (arg === '--timeout-ms') {
      const val = Number.parseInt(argv[i + 1] ?? '', 10);
      if (!Number.isInteger(val) || val < MIN_TIMEOUT_MS || val > MAX_TIMEOUT_MS) {
        throw new Error(`--timeout-ms must be an integer between ${MIN_TIMEOUT_MS} and ${MAX_TIMEOUT_MS}`);
      }
      opts.timeoutMs = val;
      i += 1;
    } else if (arg.startsWith('--timeout-ms=')) {
      const val = Number.parseInt(arg.slice('--timeout-ms='.length), 10);
      if (!Number.isInteger(val) || val < MIN_TIMEOUT_MS || val > MAX_TIMEOUT_MS) {
        throw new Error(`--timeout-ms must be an integer between ${MIN_TIMEOUT_MS} and ${MAX_TIMEOUT_MS}`);
      }
      opts.timeoutMs = val;
    } else if (!arg.startsWith('-') && !opts.server && !opts.url) {
      opts.server = arg.trim();
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return opts;
}

export function resolveEndpoint(opts) {
  if (opts.server && opts.url) {
    throw new Error('Specify either --server <alias> or --url <endpoint>, not both.');
  }
  if (opts.url) {
    return {
      alias: 'custom',
      title: 'Custom Streamable HTTP MCP Endpoint',
      url: validateEndpointUrl(opts.url),
    };
  }
  if (opts.server) {
    const key = opts.server.toLowerCase();
    const matched = SERVER_LOOKUP.get(key);
    if (!matched) {
      const aliases = SERVERS.map((s) => s.alias).join(', ');
      throw new Error(`Unknown server "${opts.server}". Valid servers: ${aliases}`);
    }
    return matched;
  }
  throw new Error('Missing target server. Pass --server <alias>, --url <http(s)://...>, or --list.');
}

export function formatServerList(asJson = false) {
  if (asJson) {
    return JSON.stringify({ version: BRIDGE_VERSION, count: SERVERS.length, servers: SERVERS }, null, 2);
  }
  const lines = [
    `QuantForge Data Free Streamable HTTP MCP Servers (${SERVERS.length}, no auth required):`,
    '',
  ];
  for (const s of SERVERS) {
    lines.push(`  ${s.alias.padEnd(18)} ${s.url}`);
    lines.push(`  ${''.padEnd(18)} ${s.title}`);
  }
  lines.push('');
  lines.push('Usage: npx -y @quantforge-data/mcp-bridge --server <alias>');
  lines.push('Batch/Scheduled Apify Actors: https://apify.com/quantforge_data');
  return lines.join('\n');
}

export function formatHelp() {
  const aliases = SERVERS.map((s) => s.alias).join(' | ');
  return [
    `@quantforge-data/mcp-bridge v${BRIDGE_VERSION}`,
    'Zero-dependency MCP stdio -> Streamable HTTP bridge for QuantForge Data servers.',
    '',
    'USAGE:',
    '  npx -y @quantforge-data/mcp-bridge --server <alias>',
    '  npx -y @quantforge-data/mcp-bridge --url <https://.../mcp>',
    '  npx -y @quantforge-data/mcp-bridge --list [--json]',
    '  npx -y @quantforge-data/mcp-bridge --help',
    '',
    'OPTIONS:',
    `  -s, --server <alias>   Target QuantForge MCP server (${aliases})`,
    '  -u, --url <url>        Custom Streamable HTTP MCP endpoint URL (http:// or https://)',
    '  -l, --list             List all 7 built-in zero-auth QuantForge MCP servers',
    '      --json             Output --list in JSON format',
    `      --timeout-ms <ms>  HTTP request timeout (${MIN_TIMEOUT_MS}-${MAX_TIMEOUT_MS}, default ${DEFAULT_TIMEOUT_MS})`,
    '  -v, --version          Print bridge version',
    '  -h, --help             Show this help message',
    '',
    'CLAUDE DESKTOP / CURSOR STDIO EXAMPLE:',
    '  {',
    '    "mcpServers": {',
    '      "quantforge-doc-to-llm": {',
    '        "command": "npx",',
    '        "args": ["-y", "@quantforge-data/mcp-bridge", "--server", "doc-to-llm"]',
    '      }',
    '    }',
    '  }',
  ].join('\n');
}

export function parseSseJsonPayloads(rawText) {
  const payloads = [];
  const events = String(rawText || '').replace(/\r\n/g, '\n').split(/\n\n+/);
  for (const block of events) {
    const dataLines = [];
    for (const line of block.split('\n')) {
      if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trimStart());
      }
    }
    if (dataLines.length === 0) continue;
    const joined = dataLines.join('\n').trim();
    if (!joined || joined === '[DONE]') continue;
    payloads.push(JSON.parse(joined));
  }
  return payloads;
}

function writeStdoutMessage(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

function makeRpcError(id, code, message) {
  return {
    jsonrpc: '2.0',
    id: id ?? null,
    error: { code, message },
  };
}

export async function runStdioBridge(endpointUrl, timeoutMs = DEFAULT_TIMEOUT_MS) {
  let sessionId = null;
  let queue = Promise.resolve();

  async function forwardMessage(msg) {
    const hasId = Object.prototype.hasOwnProperty.call(msg, 'id') && msg.id !== undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const headers = {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'user-agent': `quantforge-mcp-bridge/${BRIDGE_VERSION}`,
      };
      if (sessionId) {
        headers['mcp-session-id'] = sessionId;
      }

      const res = await fetch(endpointUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(msg),
        signal: controller.signal,
      });

      const returnedSession = res.headers.get('mcp-session-id');
      if (returnedSession) {
        sessionId = returnedSession;
      }

      // Per JSON-RPC 2.0 / MCP stdio spec, notifications (no id) never emit stdout responses.
      if (!hasId) {
        if (!res.ok) {
          process.stderr.write(
            `[mcp-bridge] warning: notification "${msg.method || 'unknown'}" returned HTTP ${res.status}\n`,
          );
        }
        return;
      }

      if (res.status === 202 || res.status === 204) {
        return;
      }

      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const rawBody = await res.text();

      if (contentType.includes('text/event-stream')) {
        const sseObjects = parseSseJsonPayloads(rawBody);
        if (sseObjects.length === 0) {
          writeStdoutMessage(
            makeRpcError(msg.id, -32603, `Remote MCP SSE stream returned no JSON-RPC payload (HTTP ${res.status})`),
          );
          return;
        }
        for (const obj of sseObjects) {
          writeStdoutMessage(obj);
        }
        return;
      }

      if (rawBody.trim()) {
        try {
          const parsed = JSON.parse(rawBody);
          if (parsed && typeof parsed === 'object' && parsed.jsonrpc === '2.0') {
            writeStdoutMessage(parsed);
            return;
          }
          if (!res.ok) {
            writeStdoutMessage(
              makeRpcError(msg.id, -32603, `Remote MCP HTTP ${res.status}: ${rawBody.slice(0, 300)}`),
            );
            return;
          }
          writeStdoutMessage({ jsonrpc: '2.0', id: msg.id, result: parsed });
          return;
        } catch {
          writeStdoutMessage(
            makeRpcError(
              msg.id,
              -32603,
              `Remote MCP returned non-JSON response (HTTP ${res.status}): ${rawBody.slice(0, 200)}`,
            ),
          );
          return;
        }
      }

      if (!res.ok) {
        writeStdoutMessage(makeRpcError(msg.id, -32603, `Remote MCP HTTP ${res.status} with empty body`));
      }
    } catch (err) {
      if (!hasId) {
        process.stderr.write(`[mcp-bridge] notification error: ${err instanceof Error ? err.message : String(err)}\n`);
        return;
      }
      const isAbort = err && err.name === 'AbortError';
      const detail = isAbort
        ? `Remote MCP request timed out after ${timeoutMs}ms`
        : `Remote MCP transport error: ${err instanceof Error ? err.message : String(err)}`;
      writeStdoutMessage(makeRpcError(msg.id, -32603, detail));
    } finally {
      clearTimeout(timer);
    }
  }

  async function handleLine(rawLine) {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    let msg;
    try {
      msg = JSON.parse(trimmed);
    } catch {
      writeStdoutMessage(makeRpcError(null, -32700, 'Parse error: invalid JSON on stdin'));
      return;
    }

    if (!msg || typeof msg !== 'object' || Array.isArray(msg)) {
      writeStdoutMessage(makeRpcError(null, -32600, 'Invalid Request: expected a JSON-RPC object'));
      return;
    }

    await forwardMessage(msg);
  }

  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  rl.on('line', (line) => {
    queue = queue.then(() => handleLine(line));
  });

  await new Promise((resolve) => {
    rl.on('close', () => {
      queue.then(resolve, resolve);
    });
  });
}

export async function main(argv = process.argv.slice(2)) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    process.stderr.write(`Error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.stderr.write('Run with --help for usage.\n');
    return 1;
  }

  if (opts.help) {
    process.stdout.write(`${formatHelp()}\n`);
    return 0;
  }

  if (opts.version) {
    process.stdout.write(`${BRIDGE_VERSION}\n`);
    return 0;
  }

  if (opts.list) {
    process.stdout.write(`${formatServerList(opts.json)}\n`);
    return 0;
  }

  let target;
  try {
    target = resolveEndpoint(opts);
  } catch (err) {
    process.stderr.write(`Error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.stderr.write('Run with --list to see available servers or --help for usage.\n');
    return 1;
  }

  process.stderr.write(`[mcp-bridge] connected (${target.alias}) -> ${target.url}\n`);
  await runStdioBridge(target.url, opts.timeoutMs);
  return 0;
}

function isDirectEntry() {
  if (!process.argv[1]) return false;
  try {
    const realEntry = fs.realpathSync(process.argv[1]);
    return pathToFileURL(path.resolve(realEntry)).href === import.meta.url;
  } catch {
    return pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
  }
}

if (isDirectEntry()) {
  main().then((code) => {
    process.exitCode = code;
  });
}
