"use client";

import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PricemendStatus } from "@/lib/pricemend/types";

const FEATURES = [
  {
    number: "01",
    title: "Compare offers",
    tagline: "Find the better deal.",
    description:
      "Effective cost after shipping and return risk, with return windows, price protection and retailer grades side by side.",
    href: "/compare",
  },
  {
    number: "02",
    title: "Purchase protection",
    tagline: "Understand the risks.",
    description:
      "Final-sale traps, restocking fees, non-returnable conditions and optional recall checks before you pay.",
    href: "/protection",
  },
  {
    number: "03",
    title: "Return intelligence",
    tagline: "Know your return window.",
    description:
      "The exact last day to act, eligibility, fees, price-drop remedies and statutory rights, with dated sources.",
    href: "/returns",
  },
];

const LEDGER = [
  { retailer: "Best Buy", cost: "$349.99", note: "15-day window · grade C", recommended: true },
  { retailer: "Walmart", cost: "$372.98", note: "+$22.99 vs best · 90 days", recommended: false },
  { retailer: "Target", cost: "$379.99", note: "+$30.00 vs best · 90 days", recommended: false },
];

export default function OverviewPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<PricemendStatus | null>(null);

  useEffect(() => {
    fetch("/api/pricemend/status", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: PricemendStatus) => setStatus(data))
      .catch(() => undefined);
  }, []);

  function startCheck(event: React.FormEvent) {
    event.preventDefault();
    const value = query.trim();
    if (!value) {
      router.push("/compare");
      return;
    }
    if (/^https?:\/\//i.test(value)) {
      router.push(`/protection?url=${encodeURIComponent(value)}`);
    } else if (/\b(return|refund|deadline|exchange|window)\b/i.test(value)) {
      router.push(`/returns?retailer=${encodeURIComponent(value)}`);
    } else {
      router.push(`/compare?retailer=${encodeURIComponent(value)}`);
    }
  }

  const counts = status?.coverage?.counts as Record<string, unknown> | undefined;
  const retailers = typeof counts?.retailers === "number" ? counts.retailers.toLocaleString() : "1,037";
  const countries = typeof counts?.countries === "number" ? counts.countries : "20";
  const tools = status?.connected ? status.toolCount : "30";

  return (
    <div className="space-y-12">
      <section className="grid items-center gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        <div>
          <p className="text-xs text-muted-foreground">SastaScout · Shop smarter. Spend wiser.</p>
          <h1 className="mt-4 text-[40px] font-medium leading-[1.08] tracking-[-0.02em] sm:text-[48px]">
            Shopping, without the guesswork.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
            Compare offers, understand purchase risks, and know your return options before spending.
          </p>

          <form onSubmit={startCheck} className="mt-8 flex flex-col gap-2 sm:flex-row">
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Product URL or retailer"
              aria-label="Product URL or retailer"
              className="h-11 flex-1"
            />
            <Button type="submit" size="lg">
              Start check <ArrowRight className="size-4" />
            </Button>
          </form>

          <p className="mt-4 text-xs text-muted-foreground">
            Examples:{" "}
            <Link href="/compare?demo=headphones" className="text-foreground/80 underline decoration-border underline-offset-4 hover:text-foreground">
              headphone deals
            </Link>
            {" · "}
            <Link href="/protection?demo=final-sale" className="text-foreground/80 underline decoration-border underline-offset-4 hover:text-foreground">
              final-sale cart
            </Link>
            {" · "}
            <Link href="/returns?demo=holiday" className="text-foreground/80 underline decoration-border underline-offset-4 hover:text-foreground">
              holiday return
            </Link>
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex items-baseline justify-between gap-4 border-b border-border pb-4">
            <div>
              <p className="text-sm font-medium">Effective cost</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Wireless headphones · 3 offers</p>
            </div>
            <Link
              href="/compare?demo=headphones"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
            >
              Run check <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-border">
            {LEDGER.map((row) => (
              <div key={row.retailer} className="py-4">
                <div className="flex items-baseline gap-2">
                  <span className={`text-sm ${row.recommended ? "font-medium" : ""}`}>{row.retailer}</span>
                  {row.recommended && <span className="text-xs text-[var(--signal)]">Recommended</span>}
                  <span aria-hidden className="mx-2 mb-1 flex-1 border-b border-dotted border-foreground/30" />
                  <span className="num font-mono text-sm font-medium">{row.cost}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{row.note}</p>
              </div>
            ))}
          </div>

          <div className="flex items-baseline justify-between gap-4 border-t border-border pt-4 text-xs text-muted-foreground">
            <span>Best after return risk</span>
            <span className="text-foreground">Best Buy · 15-day window</span>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-medium tracking-tight">What would you like to check?</h2>
          <span className="hidden text-xs text-muted-foreground sm:inline">Live Pricemend checks</span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <Link
              key={feature.href}
              href={feature.href}
              className="group flex flex-col rounded-xl border border-border bg-card p-5 transition-colors duration-150 hover:bg-secondary/50"
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-mono">{feature.number}</span>
                <ArrowUpRight className="size-4 transition-colors duration-150 group-hover:text-foreground" strokeWidth={1.5} />
              </div>
              <h3 className="mt-4 text-base font-medium">{feature.title}</h3>
              <p className="mt-1 text-sm text-foreground">{feature.tagline}</p>
              <p className="mt-3 flex-1 text-xs leading-relaxed text-muted-foreground">{feature.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="flex flex-wrap items-center gap-x-10 gap-y-4 border-t border-border pt-6 text-xs text-muted-foreground">
        <div className="flex items-baseline gap-2">
          <span className="num font-mono text-base text-foreground">{tools}</span>
          <span>MCP tools discovered</span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="num font-mono text-base text-foreground">{retailers}</span>
          <span>retailers</span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="num font-mono text-base text-foreground">{countries}</span>
          <span>countries</span>
        </div>
        <p className="ml-auto max-w-sm leading-relaxed">
          Every answer carries confidence, cited sources and the date the policy was read
        </p>
      </section>
    </div>
  );
}
