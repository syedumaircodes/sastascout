# SastaScout — SastaCart

> Shop smarter. Spend wiser.

Your personal shopping intelligence assistant. Compare offers by their true landed cost, screen
a purchase for hidden return risks, and know your return window before or after checkout.
Powered by the live [Pricemend MCP server](https://pricemend.com/mcp).

## Four workflows

| Workflow | Route | Live MCP tools orchestrated |
| --- | --- | --- |
| **Compare offers** | `/compare` | `find_store` → `compare_offers` → `store_policy`, `merchant_score` |
| **Purchase protection** | `/protection` | `find_store` → `checkout_guardrail` → `store_policy`, optional `check_recall` |
| **Return intelligence** | `/returns` | `find_store` → `store_policy`, `return_deadline`, `eligibility`, `price_adjustment_rules`, `statutory_rights`, `start_return` |
| **Recall monitoring** | `/recalls` | `find_store` → `check_recall` (single item or batch of up to 5) → `return_deadline` |

Each workflow includes one-click demo scenarios, loading and error states, cited source links,
confidence and policy-reviewed dates, and an expandable **Powered by Pricemend** panel showing
every tool call, its arguments, latency and actual JSON response.

## Stack

- Next.js 16 (App Router, TypeScript) + Tailwind CSS + shadcn/ui + Lucide
- Route Handlers with Zod request validation
- Reusable server-side MCP client (`lib/pricemend/client.ts`) over streamable HTTP at
  `https://pricemend.com/mcp`, with handshake retry, transient transport retry and activity tracing
- No persistence

## Setup

```bash
bun install
```

Create `.env` with your Pricemend key (a free 14-day trial key is available at
<https://pricemend.com/dashboard>):

```env
PRICEMEND_API_KEY=pm_live_...
```

Optional: `PRICEMEND_MCP_URL` defaults to `https://pricemend.com/mcp`. Without a key the server
still answers for its open example stores.

```bash
bun run dev        # http://localhost:3000
bun run typecheck
bun run lint
bun run build
```

## Notes on trustworthiness

Responses are normalized defensively from the live tool payloads; fields the retailer did not
state are shown as "Not stated" rather than filled in with assumptions. Raw tool responses are
preserved in the activity panel, alongside confidence, sources, reviewed dates, and Pricemend's
own calculation method and limitations.
