"use client";

import {
  ArrowLeftRight,
  Bell,
  LayoutDashboard,
  ReceiptText,
  RotateCcw,
  ShieldAlert,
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

function StatusIndicator({ status, loading }: { status: PricemendStatus | null; loading: boolean }) {
  const connected = status?.connected === true;
  const degraded = status?.connected === false;
  const label = loading ? "Checking MCP" : connected ? "MCP connected" : degraded ? "MCP unavailable" : "MCP";

  return (
    <div
      title={
        connected
          ? `${status.serverInfo?.name ?? "pricemend"} · ${status.toolCount} tools discovered · ${status.authenticated ? "Authenticated" : "Keyless mode"}`
          : status?.error ?? "Live connection to pricemend.com/mcp"
      }
      className="inline-flex items-center gap-2 text-xs text-muted-foreground"
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          connected ? "bg-[var(--signal)]" : degraded ? "bg-[var(--negative)]" : "bg-muted-foreground/50",
        )}
      />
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
        if (active) {
          setStatus({
            connected: false,
            authenticated: false,
            endpoint: "",
            toolCount: 0,
            tools: [],
            checkedAt: "",
          });
        }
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
    <div className="min-h-svh bg-background text-foreground">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-border lg:bg-card">
        <div className="px-6 pb-4 pt-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-secondary text-foreground">
              <ReceiptText className="size-4" strokeWidth={1.5} />
            </span>
            <div className="leading-tight">
              <p className="text-base font-medium tracking-tight">SastaCart</p>
              <p className="text-xs text-muted-foreground">SastaScout</p>
            </div>
          </Link>
          <div className="mt-6">
            <StatusIndicator status={status} loading={loading} />
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-4" aria-label="Main navigation">
          <p className="px-2 pb-2 pt-4 text-xs text-muted-foreground">Workspace</p>
          {NAV.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex h-9 items-center gap-2.5 rounded-lg px-2 text-sm transition-colors duration-150",
                  active
                    ? "bg-secondary text-foreground ring-1 ring-border"
                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                )}
              >
                <Icon className="size-4 text-current" strokeWidth={1.5} />
                {item.label}
              </Link>
            );
          })}
          <div className="flex h-9 items-center gap-2.5 rounded-lg px-2 text-sm text-muted-foreground/60">
            <Bell className="size-4" strokeWidth={1.5} />
            Recall monitoring
            <span className="ml-auto font-mono text-xs">Later</span>
          </div>
        </nav>

        <div className="border-t border-border px-6 py-5 text-xs text-muted-foreground">
          <p className="text-foreground">Powered by Pricemend</p>
          <p className="mt-1 leading-relaxed">
            {status?.connected
              ? `${status.toolCount} MCP tools · ${retailerCount ?? "1,037"} retailers${countryCount ? ` in ${countryCount} countries` : ""}`
              : "Return policies, deadlines and checkout checks."}
          </p>
          <a
            href="https://pricemend.com/mcp"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-foreground/80 underline decoration-border underline-offset-4 transition-colors duration-150 hover:text-foreground"
          >
            pricemend.com/mcp
          </a>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-border bg-card lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-secondary text-foreground">
                <ReceiptText className="size-4" strokeWidth={1.5} />
              </span>
              <span className="text-base font-medium tracking-tight">SastaCart</span>
            </Link>
            <StatusIndicator status={status} loading={loading} />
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
                    "inline-flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors duration-150",
                    active
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  <Icon className="size-3.5" strokeWidth={1.5} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8 sm:py-12 lg:px-12">
          {children}
        </main>
      </div>
    </div>
  );
}
