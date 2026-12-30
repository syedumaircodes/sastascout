"use client";

import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eyebrow } from "@/components/shared";
import type { PricemendStatus } from "@/lib/pricemend/types";

const FEATURES = [
  {
    number: "01",
    title: "Compare offers",
    tagline: "Find the better deal.",
    description:
      "See the true cost of each offer after shipping and return risk, with return windows, price protection and retailer grades side by side.",
    href: "/compare",
    icon: ArrowLeftRight,
    accent: "text-emerald-600 dark:text-emerald-400",
    chip: "compare_offers",
  },
  {
    number: "02",
    title: "Purchase protection",
    tagline: "Understand the risks.",
    description:
      "Screen a product or checkout URL for final-sale traps, restocking fees, non-returnable conditions and optional recall matches before you pay.",
    href: "/protection",
    icon: ShieldAlert,
    accent: "text-amber-600 dark:text-amber-400",
    chip: "checkout_guardrail",
  },
  {
    number: "03",
    title: "Return intelligence",
    tagline: "Know your return window.",
    description:
      "Get the exact last day to act, eligibility, fees, price-drop remedies and statutory rights backed by dated source citations.",
    href: "/returns",
    icon: RotateCcw,
    accent: "text-sky-600 dark:text-sky-400",
    chip: "store_policy · return_deadline · eligibility",
  },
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
  const retailers = typeof counts?.retailers === "number" ? counts.retailers.toLocaleString() : "1,000+";
  const countries = typeof counts?.countries === "number" ? counts.countries : "20";

  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-2xl border border-border/70 bg-white px-5 py-8 shadow-sm shadow-black/[0.02] sm:px-9 sm:py-11 dark:bg-card/60">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-emerald-500/10 blur-3xl"
        />
        <div className="relative max-w-2xl">
          <Eyebrow>SastaScout · Shop smarter. Spend wiser.</Eyebrow>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-[42px] sm:leading-[1.12]">
            Shopping, without the guesswork.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Your personal shopping intelligence assistant. Compare offers, understand purchase risks, and know your return
            options before spending.
          </p>

          <form onSubmit={startCheck} className="mt-7 flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Sparkles className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Product URL or retailer..."
                aria-label="Product URL or retailer"
                className="h-11 pl-10 text-sm shadow-xs"
              />
            </div>
            <Button type="submit" className="h-11 px-5 font-semibold">
              Start check <ArrowRight className="ml-1.5 size-4" />
            </Button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <span>Try:</span>
            <Link href="/compare?demo=headphones" className="underline decoration-border underline-offset-4 hover:text-foreground">
              Compare headphone deals
            </Link>
            <span>·</span>
            <Link href="/protection?demo=final-sale" className="underline decoration-border underline-offset-4 hover:text-foreground">
              Check a final-sale cart
            </Link>
            <span>·</span>
            <Link href="/returns?demo=holiday" className="underline decoration-border underline-offset-4 hover:text-foreground">
              Best Buy holiday return
            </Link>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              What would you like to check?
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">Three checks, one clear answer</h2>
          </div>
          <span className="hidden text-xs text-muted-foreground sm:inline">Live Pricemend MCP tools</span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Link
                key={feature.href}
                href={feature.href}
                className="group flex flex-col rounded-xl border border-border/70 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-500/35 hover:shadow-md dark:bg-card/60"
              >
                <div className="flex items-start justify-between">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-muted/70">
                    <Icon className={`size-4.5 ${feature.accent}`} />
                  </span>
                  <span className="font-mono text-xs font-semibold text-muted-foreground/70">{feature.number}</span>
                </div>
                <h3 className="mt-4 text-base font-semibold tracking-tight">{feature.title}</h3>
                <p className={`mt-0.5 text-xs font-medium ${feature.accent}`}>{feature.tagline}</p>
                <p className="mt-2.5 flex-1 text-xs leading-relaxed text-muted-foreground">{feature.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3">
                  <code className="font-mono text-[10px] text-muted-foreground/80">{feature.chip}</code>
                  <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-600" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 rounded-2xl border border-border/70 bg-white p-5 sm:grid-cols-3 sm:p-6 dark:bg-card/60">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Live MCP server</p>
          <p className="mt-1.5 text-lg font-semibold">
            {status?.connected ? `${status.toolCount} tools discovered` : "Verifying connection…"}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {status?.connected
              ? `${status.authenticated ? "Authenticated" : "Keyless"} · protocol ${status.protocolVersion ?? "2025-06-18"}`
              : "pricemend.com/mcp"}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Policy coverage</p>
          <p className="mt-1.5 text-lg font-semibold">
            {retailers} retailers · {countries} countries
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">Official return windows and statutory rights</p>
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Trustworthy results</p>
          <p className="mt-1.5 flex items-center gap-1.5 text-lg font-semibold">
            <BadgeCheck className="size-4.5 text-emerald-600 dark:text-emerald-400" /> Cited & dated
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">Confidence, sources and raw tool responses preserved</p>
        </div>
      </section>
    </div>
  );
}
