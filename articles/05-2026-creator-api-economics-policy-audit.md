---
title: "Checking 2026 Creator and Micro-API Platform Rules Before Building"
published: true
description: "We read 15 official 2026 help docs and pricing pages for Medium, X API v2, Substack, note.com, and Polar.sh before building a media funnel. Here is what surprised us."
tags: indiehackers, cloudflare, ai, programming
---

A lot of advice floating around about indie developer marketing and creator monetization is quietly two years out of date. People still repeat the same playbook: hook up an automated X account on the free API tier, syndicate technical posts onto Medium's Partner Program, and funnel traffic back to your tools.

Before spending time wiring up a content workflow alongside our small MCP and API tools, we decided to stop relying on memory and actually read the current official docs. On December 7, 2026, we pulled 15 primary pricing and policy pages across X, Medium, Substack, beehiiv, note.com, Zenn, and Polar.sh.

Four details in those official pages immediately changed our plans.

## 1. Medium's Partner Program bans AI-assisted paywalled posts permanently

Medium updated its *Artificial Intelligence (AI) Content Policy* on December 2, 2026, and its *Revocation from the Medium Partner Program* policy on November 11, 2026. The wording leaves very little ambiguity:

- AI-generated writing is not allowed behind the Partner Program paywall, **even if you disclose it**.
- Undisclosed AI-assisted stories are limited to "Network Only" distribution, meaning no broader feed discovery.
- If you trip the rule, the penalty is stated plainly: *"Removal from the Partner Program is permanent. There is no appeals process."*

If you use LLMs anywhere in your drafting or editing loop, building a subscription strategy on Medium's paywall is a dead end. We took Medium paywalling completely off the table.

## 2. X API v2 dropped its free tier and prices link posts at 13.3x

According to X's current developer pricing page (`docs.x.com/x-api/getting-started/pricing.md`), the old free monthly posting tier is gone. Everything runs on prepaid pay-per-use credits, and the per-request pricing is wild:

| X API v2 Endpoint | Official 2026 Price |
|---|---:|
| Free monthly tier | Removed (prepaid credits only) |
| `Post: Create` (text or media) | `$0.015` / request |
| `Post: Create` (post with a URL) | **`$0.200` / request (13.3x)** |
| `Posts: Read` | `$0.005` / resource |
| Owned reads (`GET /2/users/{id}/tweets`) | `$0.001` / resource |

Even before you worry about feed algorithms downranking external links, the API itself charges 13.3 times more just to include a URL in a post.

Our takeaway was simple: don't pay API credits to spam automated link tweets. If we post on X at all, we write plain notes manually or via browser scheduling ($0), keep links out of the main post, and put any reference link in a reply or bio.

## 3. Substack's AI detection and actual take-home math across platforms

Since July 21, 2026, Substack has integrated **Pangram** AI text scanning on posts and notes. Readers can turn on a setting that badges posts flagged as 100% AI-generated, while creators can fill out a short "How I make this" note inside publication settings explaining their workflow.

That lines up with what most developers already feel anyway: generic AI essays are noise, and nobody wants to read them. The only thing worth publishing is concrete work people can verify, such as real benchmarks, broken edge cases, actual code, and direct links to primary docs.

We also ran the fee math across six platforms using a modest `$300/mo` baseline (`$30 × 10` paid customers) straight from the official pricing tables:

| Platform | Monthly Fixed Fee | Net Take-Home (at `$300/mo`) | Practical Tradeoff |
|---|---:|---:|---|
| **Polar.sh** (US card) | `$0` | **93.3%** (`5% + $0.50`) | Acts as Merchant of Record (handles global VAT/tax), supports Japan payouts, includes License Keys API |
| **Polar.sh** (EU + 25% VAT) | `$0` | **90.2%** | Still keeps more than marketplaces while offloading tax compliance |
| **note.com** (JP credit card) | `$0` | **85.5%** (`5%` + `10%`) | Best fit for Japanese readers; handles Tokushoho seller mediation |
| **Substack Paid** | `$0` | **84.4%** (`10%` + Stripe `2.9%+$0.30` + `0.7%`) | Owned email list; worth switching to beehiiv Lite (`$49/mo`, `0%` cut) once revenue passes `~$500/mo` |
| **Apify Store** (Pay-Per-Event) | `$0` | **~77.0%** (`20%` + compute) | Great for tiny sub-cent usage (`$0.004–$0.05/event`), provided you pin container memory to `256 MB` |
| **RapidAPI Hub** | `$0` | **~71.5%** (`25%` + PayPal fees) | Thin margin and roughly a two-month payout lag |

## 4. Measuring clicks on Cloudflare Workers without tracking users

If you write technical notes across Dev.to, GitHub Pages, and your own site, it helps to know whether anyone actually clicks through, without dropping heavy analytics scripts or storing IP addresses.

We added a tiny counter to our existing Cloudflare Worker (`quantforge-hub`) backed by free Workers KV. It only increments aggregated counts for `utm_source`, `utm_campaign`, and page path, caps itself at 120 KV writes/day (well under the 1,000/day free limit), and stores zero IPs or personal data. You can see the raw output live at [quantforge-hub.quantforge-data.workers.dev/lab/metrics.json](https://quantforge-hub.quantforge-data.workers.dev/lab/metrics.json).

If you want to browse the full comparison notes or the starter kit we put together from these experiments:
- Notes & tables: [quantforge-hub.quantforge-data.workers.dev/lab](https://quantforge-hub.quantforge-data.workers.dev/lab?utm_source=devto_en&utm_campaign=art5_2026_media) ([Japanese summary](https://quantforge-hub.quantforge-data.workers.dev/lab/ja?utm_source=devto_en&utm_campaign=art5_2026_media_ja))
- Free MIT repo (MCP configs & n8n workflows): [github.com/quantforge-data/quantforge-mcp-hub](https://github.com/quantforge-data/quantforge-mcp-hub)
- Paid engineering starter kit (`$19`, raw CSV/JSON & middleware): [quantforge-hub.quantforge-data.workers.dev/kit](https://quantforge-hub.quantforge-data.workers.dev/kit?utm_source=devto_en&utm_campaign=art5_kit)

---
*Note: All policy and fee numbers above were checked directly against official documentation on Dec 7, 2026. We use AI tools to help draft and organize these writeups, and verify the figures and code ourselves. Nothing here is legal or financial advice.*
