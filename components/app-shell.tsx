"use client";

import {
  ArrowLeftRight,
  Bell,
  LayoutDashboard,
  RotateCcw,
  ShieldAlert,
  ShoppingBag,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import type { PricemendStatus } from "@/lib/pricemend/types";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/compare", label: "Compare offers", icon: ArrowLeftRight },
  { href: "/protection", label: "Purchase protection", icon: ShieldAlert },
  { href: "/returns", label: "Return intelligence", icon: RotateCcw },
];

function StatusPill({ status, loading }: { status: PricemendStatus | null; loading: boolean }) {
  const connected = status?.connected === true;
  const degraded = status?.connected === false;
  const label = loading
    ? "Connecting…"
    : connected
      ? "MCP connected"
      : degraded
        ? "MCP unavailable"
        : "MCP status";

  return (
    <div
      title={
        connected
          ? `${status.serverInfo?.name ?? "pricemend"} · ${status.toolCount} tools discovered · ${status.authenticated ? "Authenticated" : "Keyless mode"}`
          : status?.error ?? "Live connection to pricemend.com/mcp"
      }
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-medium",
        connected
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          : degraded
            ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
            : "border-border bg-muted/50 text-muted-foreground",
      )}
    >
      <span className="relative flex size-2">
        {loading && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        )}
        <span
          className={cn(
            "relative inline-flex size-2 rounded-full",
            connected ? "bg-emerald-500" : degraded ? "bg-rose-500" : "bg-muted-foreground/50",
          )}
        />
      </span>
      {label}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [status, setStatus] = useState<PricemendStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/pricemend/status", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: PricemendStatus) => {
        if (active) setStatus(data);
      })
      .catch(() => {
        if (active) setStatus({ connected: false, authenticated: false, endpoint: "", toolCount: 0, tools: [], checkedAt: "" });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const counts = status?.coverage?.counts as Record<string, unknown> | undefined;
  const retailerCount = typeof counts?.retailers === "number" ? counts.retailers.toLocaleString() : null;
  const countryCount = typeof counts?.countries === "number" ? counts.countries : null;

  return (
    <div className="min-h-svh bg-[#fafaf8] text-foreground dark:bg-background">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-60 lg:flex-col lg:border-r lg:border-border/70 lg:bg-white/80 lg:backdrop-blur dark:lg:bg-card/40">
        <div className="px-5 pb-4 pt-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/25">
              <ShoppingBag className="size-4.5" />
            </span>
            <div className="leading-tight">
              <p className="text-[15px] font-bold tracking-tight">SastaCart</p>
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                by SastaScout
              </p>
            </div>
          </Link>
          <div className="mt-4">
            <StatusPill status={status} loading={loading} />
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3" aria-label="Main navigation">
          <p className="px-3 pb-1.5 pt-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground/70">
            Workspace
          </p>
          {NAV.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors",
                  active
                    ? "bg-emerald-600/10 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                )}
              >
                <Icon className={cn("size-4", active && "text-emerald-600 dark:text-emerald-400")} />
                {item.label}
              </Link>
            );
          })}
          <div className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-medium text-muted-foreground/50">
            <Bell className="size-4" />
            Recall monitoring
            <span className="ml-auto rounded border border-border/70 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider">
              Later
            </span>
          </div>
        </nav>

        <div className="m-3 rounded-xl border border-border/70 bg-muted/40 p-3.5">
          <p className="text-[11px] font-semibold">Powered by Pricemend</p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            {status?.connected
              ? `${status.toolCount} live MCP tools · ${retailerCount ?? "1,037"} retailers${countryCount ? ` in ${countryCount} countries` : ""}`
              : "Live retailer policies, return deadlines and risk checks."}
          </p>
          <a
            href="https://pricemend.com/mcp"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-[11px] font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            Explore the MCP server →
          </a>
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 border-b border-border/70 bg-white/85 backdrop-blur dark:bg-background/85 lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <ShoppingBag className="size-4" />
              </span>
              <span className="text-sm font-bold tracking-tight">SastaCart</span>
            </Link>
            <StatusPill status={status} loading={loading} />
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2" aria-label="Main navigation">
            {NAV.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium",
                    active
                      ? "bg-emerald-600/10 text-emerald-800 dark:text-emerald-300"
                      : "text-muted-foreground",
                  )}
                >
                  <Icon className="size-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
