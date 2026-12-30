# SastaScout — SastaCart

**Shop smarter. Spend wiser.**

A shopping intelligence assistant that turns Pricemend's live MCP tools into four customer-facing
checks: which offer truly costs less, whether a checkout hides return risks, the exact day a return
closes, and whether an item is subject to a product recall.

This project exists to put Pricemend's own infrastructure in front of a shopper: real tool calls,
dated policy citations, confidence levels, and the underlying responses visible on request.

---

## What a shopper can do

| Check | Route | Question it answers |
| --- | --- | --- |
| Compare offers | `/compare` | Which of 2–10 offers is cheapest once shipping and return cost are counted? |
| Purchase protection | `/protection` | Does this item or checkout carry final-sale, restocking, non-returnable or recall risk? |
| Return intelligence | `/returns` | Can I still return it, when is the last day, what will it cost, and what do my statutory rights say? |
| Recall monitoring | `/recalls` | Does this item (or a batch of up to 5) match a CPSC, FDA or NHTSA recall, and can I still return it? |

Each workflow ships with one-click demo scenarios built from real Pricemend responses:
headphone offer comparison, a final-sale open-box cart, a CPSC-recalled hand warmer, and a
Best Buy holiday return.

---

## Live MCP orchestration

The app connects to `https://pricemend.com/mcp` over streamable HTTP (MCP protocol `2025-06-18`)
and discovered **30 read-only tools** at runtime. Tool selection and sequencing happen server-side,
and values are parsed defensively from live payloads rather than mocked or assumed.

```
POST /api/compare      find_store (per retailer) → compare_offers → store_policy, merchant_score
POST /api/protection   find_store → checkout_guardrail → store_policy → check_recall (optional)
POST /api/returns      find_store → [store_policy, return_deadline, eligibility,
                                    price_adjustment_rules] → statutory_rights → start_return
POST /api/recalls      find_store → check_recall (1–5 items) → return_deadline
GET  /api/pricemend/status   initialize → tools/list → coverage
GET  /api/pricemend/stores   find_store (retailer autocomplete)
```

Key integration details:

- **`lib/pricemend/client.ts`** — reusable server-side MCP client. Performs the `initialize`
  handshake, correlates JSON-RPC IDs across `text/event-stream` and JSON responses, retries
  transient transport failures, and traces every call (tool name, arguments, latency, status,
  parsed response).
- **`lib/pricemend/resolve.ts`** — resolves free-text retailer names to canonical Pricemend IDs
  through `find_store`, caching results within a request and surfacing unsupported retailers
  instead of guessing.
- **`lib/pricemend/values.ts`** — defensive JSON accessors and formatting. Fields a retailer did
  not state render as "Not stated" rather than filling in defaults; sources, reviewed dates and
  confidence values are harvested from the actual payloads.
- **`lib/pricemend/http.ts`** + **`lib/validation.ts`** — Zod schemas validate every request;
  invalid input returns `400` with field-level detail and upstream MCP failures return `502`.
- **Enrichment calls are soft** — optional tools (`merchant_score`, `statutory_rights`,
  `start_return`, `check_recall`) never break the primary answer; failures become visible warnings
  in the activity panel.

### Trustworthy results

Every screen preserves provenance: `confidence` (for example `confirmed`, `statutory`, `sourced`,
`unchecked`), source URLs, the date the retailer's policy was read, Pricemend's calculation
method, and coverage limitations. The expandable **Powered by Pricemend** panel lists each MCP
call in order with its arguments, duration, and the full JSON response the server returned.

On the overview, the effective-cost ledger uses the live `compare_offers` result for the demo
headphones scenario, with tabular figures and dotted leaders. The interface is built on a quiet
warm paper/ink palette so the policy data and figures carry the color, in both light and dark mode.

---

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router), TypeScript |
| Styling | Tailwind CSS v4, shadcn/ui, Lucide |
| Backend | Next.js Route Handlers, Zod |
| Integration | Pricemend remote MCP (streamable HTTP) |
| Persistence | None initially |
| Deployment | Vercel |

---

## Run locally

```bash
bun install
```

Create `.env` with a Pricemend key (a free 14-day trial key is self-serve at
<https://pricemend.com/dashboard>):

```env
PRICEMEND_API_KEY=pm_live_...
# Optional, defaults to https://pricemend.com/mcp
PRICEMEND_MCP_URL=https://pricemend.com/mcp
```

```bash
bun run dev         # http://localhost:3000
bun run typecheck
bun run lint
bun run build
```

For Vercel, set `PRICEMEND_API_KEY` as a project environment variable. Without a key, Pricemend
answers in full for its open example stores.

### Try the API directly

```bash
curl -s http://localhost:3000/api/pricemend/status

curl -s -X POST http://localhost:3000/api/compare \
  -H 'Content-Type: application/json' \
  -d '{"offers":[{"retailer":"Best Buy","price":349.99,"shipping":0},
                 {"retailer":"Target","price":379.99,"shipping":0},
                 {"retailer":"Walmart","price":359.99,"shipping":12.99}],
       "return_probability":0.15}'
```

Each workflow response includes `result`, `activity` (every tool invocation and raw response),
`warnings`, and `generatedAt`.

---

## Verified behaviour

Checked against the live MCP server with an authenticated trial key:

- `initialize` + `tools/list`: connected, authenticated, **30 tools** discovered.
- `coverage`: **1,037 retailers**, **20 countries**.
- All 5 pages return `200`; all 4 workflow endpoints complete with every traced tool call
  succeeding and zero warnings: compare (6 calls), protection (3), returns (7), recalls (3).
- Edge cases exercised: final-sale open-box cart (`high_return_risk`), CPSC recall
  (`do_not_sell` plus retailer return deadline), expired return window (`eligible: false`),
  no recall found, batch recall screening, and an unsupported retailer.
- `typecheck`, `lint`, and `build` pass; browser checks confirmed zero console errors in light
  and dark themes.

---

## Scope and limitations

- Policy data is licensed from Pricemend and carries its own confidence and reviewed dates;
  SastaScout does not override or guess unstated fields. Results are shopping guidance, not legal
  advice.
- Live price reading from retailer URLs depends on the upstream store integration available to
  Pricemend; where a price cannot be read, the tool reports `unpriced` and the UI shows that
  explicitly.
- No accounts, history, or persistence: every check is a fresh set of live MCP calls, which makes
  the activity trail an accurate record of what was actually asked.
