#!/usr/bin/env node
/**
 * quantforge-mcp-hub — Standalone, zero-dependency local MCP Server (stdio JSON-RPC 2.0).
 *
 * Runs 100% locally in Node.js 18+ with zero external npm dependencies and zero proxy calls
 * to QuantForge hosted endpoints:
 *   1. audit_domain_dns_deliverability — Single-domain MX/SPF/DMARC/BIMI/RDAP audit via public DoH & RDAP
 *   2. dedupe_normalize_dataset        — Pure-local CSV/TSV/JSONL merge, dedupe, schema summary & PII redaction
 *   3. html_to_llm_markdown            — Pure-local HTML-to-Markdown conversion with headings & token estimate
 *   4. rag_chunk_and_redact_pii        — Pure-local heading-aware RAG chunker + Luhn card/email/phone/IPv4 redactor
 *
 * Backwards compatibility: if invoked with --server, --url, or --list, delegates to ./mcp-bridge.mjs.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { pathToFileURL } from 'node:url';
import { main as runLegacyBridge } from './mcp-bridge.mjs';

export const SERVER_NAME = 'quantforge-mcp-hub';
export const SERVER_VERSION = '1.2.0';
const SUPPORTED_PROTOCOL = '2025-03-26';
const MAX_LOCAL_ROWS = 200;
const MAX_TEXT_BYTES = 512 * 1024;

// ---------- Pure-local PII Redaction (Luhn-validated cards, email, phone, IPv4) ----------

function luhnCheck(digits) {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = digits.charCodeAt(i) - 48;
    if (n < 0 || n > 9) return false;
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export function redactPii(text, categories = ['email', 'phone', 'credit_card', 'ipv4']) {
  const active = new Set(Array.isArray(categories) ? categories : ['email', 'phone', 'credit_card', 'ipv4']);
  const counts = { email: 0, phone: 0, credit_card: 0, ipv4: 0 };
  let out = String(text ?? '');

  if (active.has('email')) {
    out = out.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, () => {
      counts.email += 1;
      return '[REDACTED_EMAIL]';
    });
  }
  if (active.has('credit_card')) {
    out = out.replace(/\b(?:\d[ -]*?){13,19}\b/g, (m) => {
      const digits = m.replace(/\D/g, '');
      if (digits.length >= 13 && digits.length <= 19 && luhnCheck(digits)) {
        counts.credit_card += 1;
        return '[REDACTED_CARD]';
      }
      return m;
    });
  }
  if (active.has('phone')) {
    out = out.replace(/(?<!\w)(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]\d{3,4}[\s.-]\d{4}(?!\w)/g, () => {
      counts.phone += 1;
      return '[REDACTED_PHONE]';
    });
  }
  if (active.has('ipv4')) {
    out = out.replace(/\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\b/g, () => {
      counts.ipv4 += 1;
      return '[REDACTED_IPV4]';
    });
  }
  return { redacted_text: out, counts, total_redactions: Object.values(counts).reduce((a, b) => a + b, 0) };
}

// ---------- Tool 1: Pure-local HTML to LLM Markdown ----------

function decodeEntities(s) {
  return s
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

export function htmlToLlmMarkdown({ html, strip_nav = true, redact_pii = true }) {
  if (typeof html !== 'string' || !html.trim()) {
    throw new Error('Parameter "html" must be a non-empty string.');
  }
  if (Buffer.byteLength(html, 'utf8') > MAX_TEXT_BYTES) {
    throw new Error(`Input HTML exceeds ${MAX_TEXT_BYTES} byte local limit.`);
  }

  let s = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');

  if (strip_nav) {
    s = s.replace(/<(nav|header|footer|aside)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  }

  const headings = [];
  s = s.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, lvl, inner) => {
    const clean = decodeEntities(inner.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
    if (clean) headings.push({ level: Number(lvl), text: clean });
    return `\n\n${'#'.repeat(Number(lvl))} ${clean}\n\n`;
  });

  s = s
    .replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, text) => {
      const clean = decodeEntities(text.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
      return clean ? `[${clean}](${href})` : href;
    })
    .replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_, inner) => `\n- ${inner.trim()}`)
    .replace(/<(?:p|div|section|article|tr|br)\b[^>]*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|section|article|tr|ul|ol|table)>/gi, '\n')
    .replace(/<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)>/gi, (_, inner) => `${inner.trim()} | `)
    .replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_, inner) => `\`${inner.trim()}\``)
    .replace(/<[^>]+>/g, '');

  let md = decodeEntities(s)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  let redaction_counts = { email: 0, phone: 0, credit_card: 0, ipv4: 0 };
  if (redact_pii) {
    const r = redactPii(md);
    md = r.redacted_text;
    redaction_counts = r.counts;
  }

  return {
    markdown: md,
    headings,
    char_count: md.length,
    estimated_tokens: Math.max(1, Math.ceil(md.length / 4)),
    redaction_counts,
    pii_excluded: Boolean(redact_pii),
  };
}

// ---------- Tool 2: Pure-local RAG Chunker + PII Redactor ----------

export function ragChunkAndRedact({ text, max_tokens = 256, overlap_tokens = 32, redact_pii = true }) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Parameter "text" must be a non-empty string.');
  }
  if (Buffer.byteLength(text, 'utf8') > MAX_TEXT_BYTES) {
    throw new Error(`Input text exceeds ${MAX_TEXT_BYTES} byte local limit.`);
  }
  const maxTok = Math.min(4096, Math.max(32, Number(max_tokens) || 256));
  const ovTok = Math.min(Math.floor(maxTok / 2), Math.max(0, Number(overlap_tokens) || 32));
  const maxChars = maxTok * 4;
  const ovChars = ovTok * 4;

  const piiResult = redact_pii
    ? redactPii(text)
    : { redacted_text: text, counts: { email: 0, phone: 0, credit_card: 0, ipv4: 0 }, total_redactions: 0 };

  const paragraphs = piiResult.redacted_text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const chunks = [];
  let currentHeading = null;
  let buf = '';

  const pushChunk = (content) => {
    const clean = content.trim();
    if (!clean) return;
    chunks.push({
      index: chunks.length,
      heading: currentHeading,
      text: clean,
      estimated_tokens: Math.max(1, Math.ceil(clean.length / 4)),
      sha256: crypto.createHash('sha256').update(clean).digest('hex').slice(0, 16),
    });
  };

  for (const para of paragraphs) {
    const hMatch = para.match(/^#{1,6}\s+(.+)$/);
    if (hMatch) {
      if (buf) {
        pushChunk(buf);
        buf = '';
      }
      currentHeading = hMatch[1].trim();
    }
    if ((buf.length + para.length + 2) <= maxChars) {
      buf = buf ? `${buf}\n\n${para}` : para;
    } else {
      if (buf) {
        pushChunk(buf);
        const tail = ovChars > 0 ? buf.slice(-ovChars).trim() : '';
        buf = tail ? `${tail}\n\n${para}` : para;
      } else {
        for (let i = 0; i < para.length; i += Math.max(1, maxChars - ovChars)) {
          pushChunk(para.slice(i, i + maxChars));
        }
        buf = '';
      }
    }
  }
  if (buf) pushChunk(buf);

  return {
    chunk_count: chunks.length,
    total_redactions: piiResult.total_redactions,
    redaction_counts: piiResult.counts,
    pii_excluded: Boolean(redact_pii),
    chunks,
  };
}

// ---------- Tool 3: Pure-local CSV/TSV/JSONL Merge, Dedupe & Schema Normalizer ----------

function parseDelimited(content, delimiter) {
  const lines = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter((l) => l.trim());
  if (lines.length === 0) return [];
  const splitLine = (line) => {
    const cells = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cells.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    cells.push(cur.trim());
    return cells;
  };
  const headers = splitLine(lines[0]).map((h, i) => (h ? h.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') : `col_${i}`));
  return lines.slice(1).map((line) => {
    const vals = splitLine(line);
    const row = {};
    headers.forEach((h, i) => {
      row[h] = vals[i] ?? '';
    });
    return row;
  });
}

function parseDatasetContent(content, format = 'auto') {
  const trimmed = String(content ?? '').trim();
  if (!trimmed) return [];
  const fmt = format === 'auto'
    ? (trimmed.startsWith('[') ? 'json' : trimmed.startsWith('{') ? 'jsonl' : trimmed.split('\n')[0].includes('\t') ? 'tsv' : 'csv')
    : format;

  if (fmt === 'json') {
    const parsed = JSON.parse(trimmed);
    return Array.isArray(parsed) ? parsed : [parsed];
  }
  if (fmt === 'jsonl') {
    return trimmed.split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
  }
  if (fmt === 'tsv') return parseDelimited(trimmed, '\t');
  return parseDelimited(trimmed, ',');
}

export function dedupeNormalizeDataset({ content, format = 'auto', dedupe_keys = [], redact_pii = true }) {
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('Parameter "content" must be a non-empty CSV, TSV, JSON, or JSONL string.');
  }
  if (Buffer.byteLength(content, 'utf8') > MAX_TEXT_BYTES) {
    throw new Error(`Dataset exceeds ${MAX_TEXT_BYTES} byte local limit.`);
  }

  const rawRows = parseDatasetContent(content, format);
  if (rawRows.length > MAX_LOCAL_ROWS) {
    throw new Error(`Local single-call limit is ${MAX_LOCAL_ROWS} rows (got ${rawRows.length}). Split your batch or use an external batch pipeline.`);
  }

  const seen = new Set();
  const deduped = [];
  const nonEmptyCols = new Set();
  let totalRedactions = 0;

  for (const row of rawRows) {
    if (!row || typeof row !== 'object') continue;
    const normalized = {};
    for (const [k, v] of Object.entries(row)) {
      const key = String(k).trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'field';
      let val = v === null || v === undefined ? '' : typeof v === 'string' ? v.trim() : v;
      if (redact_pii && typeof val === 'string' && val) {
        const r = redactPii(val);
        val = r.redacted_text;
        totalRedactions += r.total_redactions;
      }
      normalized[key] = val;
      if (val !== '' && val !== null && val !== undefined) nonEmptyCols.add(key);
    }

    const keyFields = Array.isArray(dedupe_keys) && dedupe_keys.length > 0
      ? dedupe_keys.map((k) => String(normalized[k.toLowerCase()] ?? '').toLowerCase())
      : Object.keys(normalized).sort().map((k) => String(normalized[k] ?? '').toLowerCase());
    const sig = crypto.createHash('sha256').update(JSON.stringify(keyFields)).digest('hex');
    if (seen.has(sig)) continue;
    seen.add(sig);
    deduped.push(normalized);
  }

  const columns = [...nonEmptyCols].sort();
  const prunedRows = deduped.map((r) => {
    const out = {};
    for (const col of columns) out[col] = r[col] ?? '';
    return out;
  });

  return {
    input_rows: rawRows.length,
    output_rows: prunedRows.length,
    duplicates_removed: rawRows.length - prunedRows.length,
    columns,
    total_redactions: totalRedactions,
    pii_excluded: Boolean(redact_pii),
    rows: prunedRows,
  };
}

// ---------- Tool 4: Local Direct DoH DNS & RDAP Domain Auditor ----------

function normalizeDomain(raw) {
  if (typeof raw !== 'string' || !raw.trim()) throw new Error('Parameter "domain" is required.');
  const trimmed = raw.trim().toLowerCase();
  if (trimmed.includes('@')) throw new Error('Pass a bare domain name, not an email address.');
  let host = trimmed;
  if (host.includes('://')) {
    host = new URL(host).hostname.toLowerCase();
  }
  host = host.replace(/\.+$/, '');
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)) {
    throw new Error(`Invalid domain name: "${raw}"`);
  }
  return host;
}

async function queryDoh(name, type) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`, {
      headers: { Accept: 'application/dns-json' },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.Answer) ? data.Answer.map((a) => String(a.data || '').replace(/^"|"$/g, '')) : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function queryRdap(domain) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, {
      headers: { Accept: 'application/rdap+json, application/json' },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    // Strip all RDAP entities/vCards strictly so zero personal contact PII is ever returned.
    const events = {};
    for (const ev of Array.isArray(data.events) ? data.events : []) {
      if (ev && ev.eventAction && ev.eventDate) events[ev.eventAction] = ev.eventDate;
    }
    return {
      ldhName: data.ldhName || domain,
      status: Array.isArray(data.status) ? data.status : [],
      registered_at: events.registration || null,
      expires_at: events.expiration || null,
      last_changed_at: events['last changed'] || null,
      dnssec_signed: Boolean(data.secureDNS && data.secureDNS.delegationSigned),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function auditDomainDnsDeliverability({ domain, include_rdap = true }) {
  const host = normalizeDomain(domain);
  const [mx, txt, dmarcTxt, bimiTxt, aRecs, rdap] = await Promise.all([
    queryDoh(host, 'MX'),
    queryDoh(host, 'TXT'),
    queryDoh(`_dmarc.${host}`, 'TXT'),
    queryDoh(`default._bimi.${host}`, 'TXT'),
    queryDoh(host, 'A'),
    include_rdap ? queryRdap(host) : Promise.resolve(null),
  ]);

  const spfRecord = txt.find((t) => /^v=spf1\b/i.test(t)) || null;
  const dmarcRecord = dmarcTxt.find((t) => /^v=DMARC1\b/i.test(t)) || null;
  const bimiRecord = bimiTxt.find((t) => /^v=BIMI1\b/i.test(t)) || null;
  const dmarcPolicy = dmarcRecord ? ((dmarcRecord.match(/\bp=([a-z]+)/i) || [])[1] || 'unknown').toLowerCase() : 'missing';

  let score = 0;
  if (mx.length > 0) score += 25;
  if (spfRecord) score += 25;
  if (dmarcPolicy === 'reject') score += 35;
  else if (dmarcPolicy === 'quarantine') score += 25;
  else if (dmarcPolicy === 'none') score += 10;
  if (bimiRecord) score += 10;
  if (rdap && rdap.dnssec_signed) score += 5;

  const recommendations = [];
  if (!mx.length) recommendations.push('Add MX records if this domain sends or receives email.');
  if (!spfRecord) recommendations.push('Publish an RFC 7208 SPF TXT record (v=spf1 ... -all).');
  if (!dmarcRecord) recommendations.push('Publish an RFC 7489 DMARC record at _dmarc.' + host + '.');
  else if (dmarcPolicy === 'none') recommendations.push('Upgrade DMARC policy from p=none to p=quarantine or p=reject.');

  return {
    domain: host,
    deliverability_score: Math.min(100, score),
    has_a_record: aRecs.length > 0,
    mx_records: mx,
    spf_record: spfRecord,
    dmarc_record: dmarcRecord,
    dmarc_policy: dmarcPolicy,
    bimi_present: Boolean(bimiRecord),
    rdap,
    recommendations,
    pii_excluded: true,
  };
}

// ---------- MCP Tool Definitions & JSON-RPC 2.0 Stdio Dispatcher ----------

export const TOOLS = [
  {
    name: 'audit_domain_dns_deliverability',
    description: 'Audit a corporate domain locally via Google Public DNS DoH and RFC 7483 RDAP for MX, SPF, DMARC policy, BIMI, DNSSEC, and expiry dates with all RDAP vCards stripped (PII-free).',
    inputSchema: {
      type: 'object',
      properties: {
        domain: { type: 'string', description: 'Bare domain name or URL (e.g. "cloudflare.com"). Email addresses are rejected.' },
        include_rdap: { type: 'boolean', description: 'Query public RDAP registration/expiry metadata (default: true).', default: true },
      },
      required: ['domain'],
      additionalProperties: false,
    },
  },
  {
    name: 'dedupe_normalize_dataset',
    description: 'Pure-local CSV, TSV, JSON, or JSONL deduplication, header normalization, empty-column pruning, and PII redaction with zero outbound network calls (up to 200 rows).',
    inputSchema: {
      type: 'object',
      properties: {
        content: { type: 'string', description: 'Raw CSV, TSV, JSON array, or JSONL text.' },
        format: { type: 'string', enum: ['auto', 'csv', 'tsv', 'json', 'jsonl'], default: 'auto' },
        dedupe_keys: { type: 'array', items: { type: 'string' }, description: 'Optional column names for deduplication key.' },
        redact_pii: { type: 'boolean', description: 'Redact emails, phones, Luhn cards, and IPv4s (default: true).', default: true },
      },
      required: ['content'],
      additionalProperties: false,
    },
  },
  {
    name: 'html_to_llm_markdown',
    description: 'Pure-local HTML-to-Markdown preprocessor for LLMs and RAG pipelines: strips scripts/styles/nav boilerplate, extracts heading outlines, estimates tokens, and redacts PII.',
    inputSchema: {
      type: 'object',
      properties: {
        html: { type: 'string', description: 'Raw HTML document or fragment.' },
        strip_nav: { type: 'boolean', description: 'Remove <nav>, <header>, <footer>, and <aside> blocks (default: true).', default: true },
        redact_pii: { type: 'boolean', description: 'Redact emails, phones, Luhn cards, and IPv4s (default: true).', default: true },
      },
      required: ['html'],
      additionalProperties: false,
    },
  },
  {
    name: 'rag_chunk_and_redact_pii',
    description: 'Pure-local heading-aware RAG text chunker with SHA-256 chunk IDs, token estimates, and Luhn-validated payment card, email, phone, and IPv4 redaction.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Markdown or plain text to chunk and sanitize.' },
        max_tokens: { type: 'integer', minimum: 32, maximum: 4096, default: 256 },
        overlap_tokens: { type: 'integer', minimum: 0, maximum: 1024, default: 32 },
        redact_pii: { type: 'boolean', default: true },
      },
      required: ['text'],
      additionalProperties: false,
    },
  },
];

function writeMsg(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

function makeErr(id, code, message) {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message } };
}

export async function handleRpc(msg) {
  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id') && msg.id !== undefined;
  const method = msg.method;

  if (method === 'notifications/initialized' || method === 'notifications/cancelled') {
    return null;
  }

  if (method === 'initialize') {
    const reqProto = msg.params && typeof msg.params.protocolVersion === 'string'
      ? msg.params.protocolVersion
      : SUPPORTED_PROTOCOL;
    return {
      jsonrpc: '2.0',
      id: msg.id,
      result: {
        protocolVersion: reqProto,
        capabilities: { tools: {} },
        serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
      },
    };
  }

  if (method === 'ping') {
    return { jsonrpc: '2.0', id: msg.id, result: {} };
  }

  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id: msg.id, result: { tools: TOOLS } };
  }

  if (method === 'resources/list') {
    return { jsonrpc: '2.0', id: msg.id, result: { resources: [] } };
  }

  if (method === 'prompts/list') {
    return { jsonrpc: '2.0', id: msg.id, result: { prompts: [] } };
  }

  if (method === 'tools/call') {
    const toolName = msg.params && msg.params.name;
    const args = (msg.params && msg.params.arguments) || {};
    try {
      let result;
      if (toolName === 'audit_domain_dns_deliverability') {
        result = await auditDomainDnsDeliverability(args);
      } else if (toolName === 'dedupe_normalize_dataset') {
        result = dedupeNormalizeDataset(args);
      } else if (toolName === 'html_to_llm_markdown') {
        result = htmlToLlmMarkdown(args);
      } else if (toolName === 'rag_chunk_and_redact_pii') {
        result = ragChunkAndRedact(args);
      } else {
        return makeErr(msg.id, -32601, `Unknown tool: ${toolName}`);
      }
      return {
        jsonrpc: '2.0',
        id: msg.id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
          structuredContent: result,
        },
      };
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id: msg.id,
        result: {
          isError: true,
          content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }],
        },
      };
    }
  }

  if (!hasId) return null;
  return makeErr(msg.id, -32601, `Method not found: ${method}`);
}

export async function runLocalServer() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  let queue = Promise.resolve();

  rl.on('line', (line) => {
    queue = queue.then(async () => {
      const trimmed = line.trim();
      if (!trimmed) return;
      let msg;
      try {
        msg = JSON.parse(trimmed);
      } catch {
        writeMsg(makeErr(null, -32700, 'Parse error: invalid JSON'));
        return;
      }
      if (!msg || typeof msg !== 'object' || Array.isArray(msg)) {
        writeMsg(makeErr(null, -32600, 'Invalid Request'));
        return;
      }
      const resp = await handleRpc(msg);
      if (resp) writeMsg(resp);
    });
  });

  await new Promise((resolve) => {
    rl.on('close', () => queue.then(resolve, resolve));
  });
}

export async function main(argv = process.argv.slice(2)) {
  const bridgeFlags = new Set(['--server', '-s', '--url', '-u', '--list', '-l']);
  const wantsBridge = argv.some((a) => bridgeFlags.has(a) || a.startsWith('--server=') || a.startsWith('--url='));
  if (wantsBridge) {
    return runLegacyBridge(argv);
  }
  if (argv.includes('--version') || argv.includes('-v')) {
    process.stdout.write(`${SERVER_VERSION}\n`);
    return 0;
  }
  if (argv.includes('--help') || argv.includes('-h')) {
    process.stdout.write(
      `quantforge-mcp-hub v${SERVER_VERSION} — Standalone Local MCP Server (zero dependencies)\n\n`
      + `Usage:\n`
      + `  npx -y github:quantforge-data/quantforge-mcp-hub                  # Start standalone local MCP server (stdio)\n`
      + `  npx -y github:quantforge-data/quantforge-mcp-hub --list           # List optional remote MCP bridge endpoints\n`
      + `  npx -y github:quantforge-data/quantforge-mcp-hub --server <alias> # Bridge stdio to a remote Streamable HTTP MCP endpoint\n`,
    );
    return 0;
  }
  await runLocalServer();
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
