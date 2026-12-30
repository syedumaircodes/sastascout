import { AlertCircle, ExternalLink } from "lucide-react";

import {
  collectSources,
  confidenceInfo,
  formatDate,
  retailerHomepage,
  toneForRisk,
} from "@/lib/pricemend/values";

const TONE_STYLES = {
  good: "text-[var(--positive)]",
  warn: "text-[var(--caution)]",
  bad: "text-[var(--negative)]",
  neutral: "text-muted-foreground",
} as const;

export function ConfidenceBadge({ value }: { value: unknown }) {
  const info = confidenceInfo(value);
  if (!info) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs ${TONE_STYLES[info.tone]}`} title={info.detail ?? undefined}>
      <span className="size-1.5 rounded-full bg-current" />
      {info.label}
    </span>
  );
}

export function RiskBadge({ value, label }: { value: unknown; label?: string }) {
  if (!value) return null;
  const tone = toneForRisk(value);
  const text = label ?? String(value).replace(/_/g, " ");
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${TONE_STYLES[tone]}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {text}
    </span>
  );
}

export function SourceLinks({ sources, label = "Sources" }: { sources: string[]; label?: string }) {
  const unique = [...new Set(sources)].slice(0, 6);
  if (unique.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
      <span>{label}:</span>
      {unique.map((url) => (
        <a
          key={url}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-foreground/80 underline decoration-border underline-offset-4 transition-colors duration-150 hover:text-foreground"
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
    <div className="space-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <ConfidenceBadge value={resolvedConfidence} />
        {formatDate(resolvedReviewed) && <span>Reviewed {formatDate(resolvedReviewed)}</span>}
        {homepage && (
          <a
            href={homepage}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-foreground/80 underline decoration-border underline-offset-4 transition-colors duration-150 hover:text-foreground"
          >
            Retailer site <ExternalLink className="size-3" />
          </a>
        )}
      </div>
      <SourceLinks sources={sources} />
      {extra && <p className="max-w-3xl leading-relaxed">{extra}</p>}
    </div>
  );
}

export function WarningList({ warnings }: { warnings: string[] }) {
  if (warnings.length === 0) return null;
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-[var(--caution)]" />
        <ul className="space-y-1 text-xs leading-relaxed text-foreground/85">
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
    <div className="rounded-xl border border-border bg-card p-4 text-sm">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-[var(--negative)]" />
        <div>
          <p className="font-medium">This check could not be completed</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{message}</p>
        </div>
      </div>
    </div>
  );
}
