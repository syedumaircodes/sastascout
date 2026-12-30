import type { JsonObject, JsonValue } from "./types";

export function asObject(value: unknown): JsonObject | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as JsonObject) : null;
}

export function asArray(value: unknown): JsonValue[] {
  return Array.isArray(value) ? value : [];
}

export function get(value: unknown, ...path: (string | number)[]): JsonValue | undefined {
  let current: unknown = value;
  for (const key of path) {
    const object = asObject(current);
    if (object) {
      current = object[String(key)];
    } else if (Array.isArray(current) && typeof key === "number") {
      current = current[key];
    } else {
      return undefined;
    }
  }
  return current as JsonValue | undefined;
}

export function str(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function bool(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

export function text(value: unknown, fallback = "Not stated"): string {
  return str(value) ?? fallback;
}

export function formatMoney(amount: unknown, currency: unknown = "USD"): string | null {
  const value = num(amount);
  if (value === null) return null;
  const code = str(currency) ?? "USD";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${code}`;
  }
}

export function formatDate(value: unknown): string | null {
  const raw = str(value);
  if (!raw) return null;
  const parsed = new Date(raw.length === 10 ? `${raw}T12:00:00Z` : raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

export function formatDuration(ms: number): string {
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;
}

/** Recursively collects unique http(s) URLs that look like citations, from any tool payload. */
export function collectSources(value: unknown, limit = 12): string[] {
  const found = new Set<string>();
  const walk = (node: unknown) => {
    if (found.size >= limit) return;
    if (typeof node === "string") {
      if (/^https?:\/\//i.test(node) && !node.includes("pricemend.com/recalls/")) found.add(node);
      return;
    }
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    const object = asObject(node);
    if (!object) return;
    for (const [key, item] of Object.entries(object)) {
      if (/^(sources?|url|source_url|policy_page|website|notice|matched_url|channels_source)$/i.test(key)) {
        if (typeof item === "string" && /^https?:\/\//i.test(item)) found.add(item);
        if (Array.isArray(item)) item.forEach(walk);
      } else {
        walk(item);
      }
    }
  };
  walk(value);
  return [...found].slice(0, limit);
}

/** Derives a retailer homepage from the retailer's own cited source URLs. */
export function retailerHomepage(sources: string[]): string | null {
  for (const url of sources) {
    try {
      const parsed = new URL(url);
      if (/pricemend\.com|legislation\.gov\.uk|federalregister\.gov|cpsc\.gov/i.test(parsed.hostname)) continue;
      return `${parsed.origin}`;
    } catch {
      // skip invalid URL
    }
  }
  return null;
}

export interface ConfidenceInfo {
  label: string;
  tone: "good" | "warn" | "neutral";
  detail: string | null;
}

const CONFIDENCE_MAP: Record<string, ConfidenceInfo> = {
  confirmed: { label: "Confirmed", tone: "good", detail: "Read from the retailer's own policy page" },
  statutory: { label: "Statutory", tone: "good", detail: "Set by law, cited to legislation" },
  sourced: { label: "Sourced", tone: "neutral", detail: "From a third-party summary with a citation" },
  unsourced: { label: "Unsourced", tone: "warn", detail: "Believed correct but without a citation" },
  unchecked: { label: "Unchecked", tone: "warn", detail: "In the corpus, but its policy page has not been read yet" },
  archived: { label: "Archived", tone: "warn", detail: "From an archived policy page" },
  declared: { label: "Declared", tone: "neutral", detail: "Declared by the retailer" },
  no_window_published: { label: "No window published", tone: "warn", detail: "The retailer states no return window" },
  strong: { label: "Strong match", tone: "good", detail: "A recall notice matches this item closely" },
  exact: { label: "Exact match", tone: "good", detail: "Exact identifier match against recall records" },
  possible: { label: "Possible match", tone: "warn", detail: "Verify the recall details against your item" },
};

export function confidenceInfo(value: unknown): ConfidenceInfo | null {
  const key = str(value)?.toLowerCase();
  if (!key) return null;
  return CONFIDENCE_MAP[key] ?? { label: str(value)!, tone: "neutral", detail: null };
}

export function toneForRisk(value: unknown): "good" | "warn" | "bad" | "neutral" {
  const key = str(value)?.toLowerCase();
  if (!key) return "neutral";
  if (["safe_to_buy", "low", "eligible", "a", "b", "adjust", "return", "no_recall_found"].includes(key)) return "good";
  if (["caution", "medium", "verify", "c"].includes(key)) return "warn";
  if (["high_return_risk", "high", "do_not_sell", "d", "e", "f", "expired", "ineligible"].includes(key)) return "bad";
  return "neutral";
}

export function titleCase(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}
