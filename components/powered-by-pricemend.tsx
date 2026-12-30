"use client";

import { Activity, Check, ChevronDown, CircleAlert, Clock3, Terminal } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { McpActivity } from "@/lib/pricemend/types";
import { formatDuration } from "@/lib/pricemend/values";

function summarizeArgs(tool: string, args: Record<string, unknown>): string {
  if (tool === "find_store" || tool === "store_policy") return `store: ${String(args.store ?? args.query ?? "")}`;
  if (tool === "compare_offers" && Array.isArray(args.offers)) return `${args.offers.length} offers compared`;
  if (tool === "checkout_guardrail" && Array.isArray(args.items)) return `${args.items.length} cart item(s)`;
  if (tool === "check_recall") return "CPSC / FDA / NHTSA lookup";
  if (tool === "return_deadline") return `purchased ${String(args.purchased ?? "")}`;
  if (tool === "eligibility") return `purchase ${String(args.purchase_date ?? "")}`;
  if (tool === "statutory_rights") return `country ${String(args.country ?? "")}`;
  const keys = Object.keys(args);
  return keys.length ? keys.map((key) => `${key}=${String(args[key])}`).join(", ") : "no arguments";
}

export function PoweredByPricemend({
  activity,
  warnings = [],
  generatedAt,
}: {
  activity: McpActivity[];
  warnings?: string[];
  generatedAt?: string;
}) {
  if (activity.length === 0) return null;
  const totalMs = activity.reduce((sum, item) => sum + item.durationMs, 0);
  const failed = activity.filter((item) => !item.ok).length;

  return (
    <details className="group rounded-xl border border-border/80 bg-card/60">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5 text-left">
          <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Activity className="size-3.5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold">Powered by Pricemend</span>
              <Badge variant="secondary" className="font-mono text-[10px]">
                {activity.length} {activity.length === 1 ? "check" : "checks"}
              </Badge>
              {failed > 0 && (
                <Badge variant="destructive" className="text-[10px]">
                  {failed} failed
                </Badge>
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Live MCP tool calls · {formatDuration(totalMs)} total
              {generatedAt ? ` · ${new Date(generatedAt).toLocaleTimeString()}` : ""}
            </p>
          </div>
        </div>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-border/60 px-4 pb-4 pt-3 sm:px-5">
        {warnings.length > 0 && (
          <div className="mb-3 space-y-1.5 rounded-lg border border-amber-500/25 bg-amber-500/5 p-3">
            {warnings.map((warning, index) => (
              <p key={index} className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
                <span>{warning}</span>
              </p>
            ))}
          </div>
        )}
        <ol className="space-y-2">
          {activity.map((entry, index) => (
            <li key={`${entry.tool}-${index}`} className="rounded-lg border border-border/70 bg-background/70">
              <details className="group/call">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2.5 px-3 py-2.5 text-xs">
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="flex size-4 items-center justify-center">
                    {entry.ok ? (
                      <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <CircleAlert className="size-3.5 text-destructive" />
                    )}
                  </span>
                  <code className="font-mono font-medium text-foreground">{entry.tool}</code>
                  <span className="text-muted-foreground">{summarizeArgs(entry.tool, entry.args)}</span>
                  <span className="ml-auto inline-flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                    <Clock3 className="size-3" />
                    {formatDuration(entry.durationMs)}
                  </span>
                  <Terminal className="size-3 text-muted-foreground opacity-60 transition-transform group-open/call:rotate-12" />
                </summary>
                <div className="space-y-2 border-t border-border/60 px-3 py-2.5">
                  {entry.error && <p className="text-xs text-destructive">{entry.error}</p>}
                  <div>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Arguments
                    </p>
                    <pre className="max-h-40 overflow-auto rounded-md bg-muted/50 p-2 font-mono text-[11px] leading-relaxed text-foreground/90">
                      {JSON.stringify(entry.args, null, 2)}
                    </pre>
                  </div>
                  {entry.response !== null && (
                    <div>
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Actual tool response
                      </p>
                      <pre className="max-h-64 overflow-auto rounded-md bg-muted/50 p-2 font-mono text-[11px] leading-relaxed text-foreground/90">
                        {typeof entry.response === "string"
                          ? entry.response
                          : JSON.stringify(entry.response, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              </details>
            </li>
          ))}
        </ol>
      </div>
    </details>
  );
}
