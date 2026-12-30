"use client";

import { Check, ChevronDown, CircleAlert, Clock3 } from "lucide-react";

import type { McpActivity } from "@/lib/pricemend/types";
import { formatDuration } from "@/lib/pricemend/values";

function summarizeArgs(tool: string, args: Record<string, unknown>): string {
  if (tool === "find_store" || tool === "store_policy") return String(args.store ?? args.query ?? "");
  if (tool === "compare_offers" && Array.isArray(args.offers)) return `${args.offers.length} offers`;
  if (tool === "checkout_guardrail" && Array.isArray(args.items)) return `${args.items.length} item`;
  if (tool === "check_recall") return "CPSC / FDA / NHTSA";
  if (tool === "return_deadline") return String(args.purchased ?? "");
  if (tool === "eligibility") return String(args.purchase_date ?? "");
  if (tool === "statutory_rights") return String(args.country ?? "");
  const keys = Object.keys(args);
  return keys.length ? keys.map((key) => `${key}=${String(args[key])}`).join(", ") : "";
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
    <details className="group rounded-xl border border-border bg-card">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-sm font-medium">Powered by Pricemend</span>
          <span className="num font-mono text-xs text-muted-foreground">
            {activity.length} {activity.length === 1 ? "check" : "checks"} · {formatDuration(totalMs)}
            {failed > 0 ? ` · ${failed} failed` : ""}
            {generatedAt ? ` · ${new Date(generatedAt).toLocaleTimeString()}` : ""}
          </span>
        </div>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-180" strokeWidth={1.5} />
      </summary>
      <div className="border-t border-border px-5 pb-5 pt-3">
        {warnings.length > 0 && (
          <ul className="mb-3 space-y-1 text-xs text-muted-foreground">
            {warnings.map((warning, index) => (
              <li key={index} className="flex items-start gap-2">
                <CircleAlert className="mt-0.5 size-3.5 shrink-0 text-[var(--caution)]" strokeWidth={1.5} />
                <span>{warning}</span>
              </li>
            ))}
          </ul>
        )}
        <ol className="divide-y divide-border">
          {activity.map((entry, index) => (
            <li key={`${entry.tool}-${index}`}>
              <details className="group/call">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-xs">
                  <span className="font-mono text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                  {entry.ok ? (
                    <Check className="size-3.5 text-[var(--signal)]" strokeWidth={1.5} />
                  ) : (
                    <CircleAlert className="size-3.5 text-[var(--negative)]" strokeWidth={1.5} />
                  )}
                  <code className="font-mono text-foreground">{entry.tool}</code>
                  <span className="text-muted-foreground">{summarizeArgs(entry.tool, entry.args)}</span>
                  <span className="num ml-auto inline-flex items-center gap-1 font-mono text-muted-foreground">
                    <Clock3 className="size-3" strokeWidth={1.5} />
                    {formatDuration(entry.durationMs)}
                  </span>
                </summary>
                <div className="space-y-3 pb-3 pl-8">
                  {entry.error && <p className="text-xs text-[var(--negative)]">{entry.error}</p>}
                  <div>
                    <p className="mb-1 text-xs text-muted-foreground">Arguments</p>
                    <pre className="max-h-40 overflow-auto rounded-lg border border-border bg-background p-3 font-mono text-xs leading-relaxed text-foreground/90">
                      {JSON.stringify(entry.args, null, 2)}
                    </pre>
                  </div>
                  {entry.response !== null && (
                    <div>
                      <p className="mb-1 text-xs text-muted-foreground">Actual tool response</p>
                      <pre className="max-h-64 overflow-auto rounded-lg border border-border bg-background p-3 font-mono text-xs leading-relaxed text-foreground/90">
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
