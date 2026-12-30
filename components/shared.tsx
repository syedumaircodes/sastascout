import { BadgeCheck, CircleAlert, ExternalLink, Info, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  collectSources,
  confidenceInfo,
  formatDate,
  retailerHomepage,
  toneForRisk,
} from "@/lib/pricemend/values";

export function ConfidenceBadge({ value }: { value: unknown }) {
  const info = confidenceInfo(value);
  if (!info) return null;
  return (
    <Badge
      variant="outline"
      title={info.detail ?? undefined}
      className={
        info.tone === "good"
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          : info.tone === "warn"
            ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
            : "border-border bg-muted/40 text-muted-foreground"
      }
    >
      <BadgeCheck className="mr-1 size-3" />
      {info.label}
    </Badge>
  );
}

export function RiskBadge({ value, label }: { value: unknown; label?: string }) {
  if (!value) return null;
  const tone = toneForRisk(value);
  const text = label ?? String(value).replace(/_/g, " ");
  return (
    <Badge
      className={
        tone === "good"
          ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
          : tone === "warn"
            ? "border-amber-500/30 bg-amber-500/15 text-amber-800 dark:text-amber-300"
            : tone === "bad"
              ? "border-rose-500/30 bg-rose-500/15 text-rose-800 dark:text-rose-300"
              : "bg-secondary text-secondary-foreground"
      }
    >
      {text}
    </Badge>
  );
}

export function SourceLinks({ sources, label = "Sources" }: { sources: string[]; label?: string }) {
  const unique = [...new Set(sources)].slice(0, 6);
  if (unique.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
      <span className="font-medium text-muted-foreground">{label}:</span>
      {unique.map((url) => (
        <a
          key={url}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-emerald-700 underline decoration-emerald-500/30 underline-offset-4 hover:decoration-emerald-500 dark:text-emerald-400"
        >
          {shortHost(url)}
          <ExternalLink className="size-3" />
        </a>
      ))}
    </div>
  );
}

function shortHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url.slice(0, 40);
  }
}

export function Provenance({
  payload,
  confidence,
  reviewed,
  extra,
}: {
  payload?: unknown;
  confidence?: unknown;
  reviewed?: unknown;
  extra?: string | null;
}) {
  const sources = collectSources(payload);
  const resolvedConfidence = confidence ?? (payload ? (payload as Record<string, unknown>)?.confidence : undefined);
  const resolvedReviewed = reviewed ?? (payload ? (payload as Record<string, unknown>)?.reviewed : undefined);
  const homepage = retailerHomepage(sources);

  return (
    <div className="space-y-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
      <div className="flex flex-wrap items-center gap-2">
        <ConfidenceBadge value={resolvedConfidence} />
        {formatDate(resolvedReviewed) && <span>Policy reviewed {formatDate(resolvedReviewed)}</span>}
        {homepage && (
          <a
            href={homepage}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-foreground/80 underline decoration-border underline-offset-4 hover:text-foreground"
          >
            Visit retailer <ExternalLink className="size-3" />
          </a>
        )}
      </div>
      <SourceLinks sources={sources} />
      {extra && (
        <p className="flex items-start gap-1.5 text-[11px] leading-relaxed">
          <Info className="mt-0.5 size-3 shrink-0" />
          <span>{extra}</span>
        </p>
      )}
    </div>
  );
}

export function WarningList({ warnings }: { warnings: string[] }) {
  if (warnings.length === 0) return null;
  return (
    <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5">
      <div className="flex items-start gap-2">
        <CircleAlert className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <ul className="space-y-1 text-xs text-amber-900 dark:text-amber-200">
          {warnings.map((warning, index) => (
            <li key={index}>{warning}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function ErrorPanel({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-4 text-sm text-rose-900 dark:text-rose-200">
      <div className="flex items-start gap-2.5">
        <CircleAlert className="mt-0.5 size-4 shrink-0 text-rose-600 dark:text-rose-400" />
        <div>
          <p className="font-semibold">We couldn&apos;t complete this check</p>
          <p className="mt-1 text-xs leading-relaxed opacity-90">{message}</p>
        </div>
      </div>
    </div>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
      <ShieldCheck className="size-3.5" />
      {children}
    </span>
  );
}
