"use client";

import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Info,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { PoweredByPricemend } from "@/components/powered-by-pricemend";
import { ErrorPanel, Eyebrow, Provenance, RiskBadge } from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { COMPARE_DEMOS } from "@/lib/demo-scenarios";
import type { JsonObject, WorkflowResponse } from "@/lib/pricemend/types";
import {
  asArray,
  asObject,
  formatMoney,
  get,
  num,
  retailerHomepage,
  str,
  text,
} from "@/lib/pricemend/values";
import type { CompareRequest } from "@/lib/validation";

interface OfferRow {
  id: string;
  retailer: string;
  price: string;
  shipping: string;
  restocking_fee: string;
  product_url: string;
}

function toRows(request: CompareRequest): OfferRow[] {
  return request.offers.map((offer, index) => ({
    id: `${Date.now()}-${index}`,
    retailer: offer.retailer ?? "",
    price: offer.price !== undefined ? String(offer.price) : "",
    shipping: offer.shipping !== undefined ? String(offer.shipping) : "",
    restocking_fee: offer.restocking_fee !== undefined ? String(offer.restocking_fee) : "",
    product_url: offer.product_url ?? "",
  }));
}

const EMPTY_ROWS: OfferRow[] = [
  { id: "row-1", retailer: "", price: "", shipping: "", restocking_fee: "", product_url: "" },
  { id: "row-2", retailer: "", price: "", shipping: "", restocking_fee: "", product_url: "" },
];

type CompareResponse = WorkflowResponse<{
  comparison: JsonObject;
  recommendedId: string | null;
  recommendedPolicy: JsonObject | null;
  recommendedScore: JsonObject | null;
  resolved: Record<string, { id: string | null; name: string | null; country: string | null }>;
}>;

export function CompareWorkflow() {
  const searchParams = useSearchParams();
  const [initial] = useState(() => {
    const demo = COMPARE_DEMOS.find((item) => item.id === searchParams.get("demo"));
    if (demo) return { rows: toRows(demo.request), probability: demo.request.return_probability };
    const retailer = searchParams.get("retailer");
    if (retailer) {
      return {
        rows: [
          { id: "q-1", retailer, price: "", shipping: "", restocking_fee: "", product_url: "" },
          { id: "q-2", retailer: "", price: "", shipping: "", restocking_fee: "", product_url: "" },
        ],
        probability: 0.15,
      };
    }
    return { rows: EMPTY_ROWS, probability: 0.15 };
  });
  const [rows, setRows] = useState<OfferRow[]>(initial.rows);
  const [returnProbability, setReturnProbability] = useState(initial.probability);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<CompareResponse | null>(null);

  const applyDemo = useCallback((id: string) => {
    const demo = COMPARE_DEMOS.find((item) => item.id === id);
    if (!demo) return;
    setRows(toRows(demo.request));
    setReturnProbability(demo.request.return_probability);
    setResponse(null);
    setError(null);
  }, []);

  function updateRow(id: string, key: keyof OfferRow, value: string) {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, [key]: value } : row)));
  }

  function addRow() {
    if (rows.length >= 10) return;
    setRows((current) => [
      ...current,
      { id: `row-${Date.now()}`, retailer: "", price: "", shipping: "", restocking_fee: "", product_url: "" },
    ]);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResponse(null);
    try {
      const offers = rows
        .filter((row) => row.retailer.trim())
        .map((row) => ({
          retailer: row.retailer.trim(),
          ...(row.price ? { price: Number(row.price) } : {}),
          ...(row.shipping ? { shipping: Number(row.shipping) } : {}),
          ...(row.restocking_fee ? { restocking_fee: Number(row.restocking_fee) } : {}),
          ...(row.product_url ? { product_url: row.product_url.trim() } : {}),
        }));

      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offers, return_probability: returnProbability }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError([data.error, ...(data.details ?? [])].filter(Boolean).join(" · "));
        return;
      }
      setResponse(data as CompareResponse);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-7">
      <div>
        <Eyebrow>01 · Compare offers</Eyebrow>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Find the better deal.</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Enter two or more offers. Pricemend works out the true landed cost — including shipping and the cost of returning
          — so a lower sticker price doesn&apos;t hide a worse deal.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">Demo scenarios:</span>
        {COMPARE_DEMOS.map((demo) => (
          <button
            key={demo.id}
            type="button"
            onClick={() => applyDemo(demo.id)}
            title={demo.description}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1 text-xs font-medium text-foreground/80 transition-colors hover:border-emerald-500/40 hover:text-emerald-700 dark:bg-card/60 dark:hover:text-emerald-400"
          >
            <Sparkles className="size-3 text-emerald-600 dark:text-emerald-400" />
            {demo.label}
          </button>
        ))}
      </div>

      <Card className="border-border/70 bg-white dark:bg-card/60">
        <CardContent className="p-5 sm:p-6">
          <form onSubmit={submit} className="space-y-5">
            <div className="space-y-3">
              <div className="grid grid-cols-12 gap-2 px-0.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <span className="col-span-12 sm:col-span-4">Retailer</span>
                <span className="col-span-4 sm:col-span-3">Price</span>
                <span className="col-span-4 sm:col-span-3">Shipping</span>
                <span className="col-span-4 sm:col-span-2 text-right">Action</span>
              </div>
              {rows.map((row, index) => (
                <div key={row.id} className="rounded-lg border border-border/70 bg-muted/20 p-3">
                  <div className="grid grid-cols-12 items-end gap-2">
                    <div className="col-span-12 sm:col-span-4">
                      <Label className="mb-1 block text-[11px] text-muted-foreground sm:hidden">Retailer</Label>
                      <Input
                        value={row.retailer}
                        onChange={(event) => updateRow(row.id, "retailer", event.target.value)}
                        placeholder="e.g. Best Buy"
                        list="retailer-suggestions"
                        aria-label={`Offer ${index + 1} retailer`}
                        required={index < 2}
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-3">
                      <Label className="mb-1 block text-[11px] text-muted-foreground sm:hidden">Price</Label>
                      <Input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={row.price}
                        onChange={(event) => updateRow(row.id, "price", event.target.value)}
                        placeholder="349.99"
                        aria-label={`Offer ${index + 1} price`}
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-3">
                      <Label className="mb-1 block text-[11px] text-muted-foreground sm:hidden">Shipping</Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={row.shipping}
                        onChange={(event) => updateRow(row.id, "shipping", event.target.value)}
                        placeholder="0"
                        aria-label={`Offer ${index + 1} shipping`}
                      />
                    </div>
                    <div className="col-span-4 flex justify-end sm:col-span-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setRows((current) => current.filter((item) => item.id !== row.id))}
                        disabled={rows.length <= 2}
                        aria-label={`Remove offer ${index + 1}`}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                  {showAdvanced && (
                    <div className="mt-2.5 grid gap-2 border-t border-border/60 pt-2.5 sm:grid-cols-2">
                      <div>
                        <Label className="mb-1 block text-[11px] text-muted-foreground">
                          Known restocking fee (optional)
                        </Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={row.restocking_fee}
                          onChange={(event) => updateRow(row.id, "restocking_fee", event.target.value)}
                          placeholder="Only if it applies to this item"
                        />
                      </div>
                      <div>
                        <Label className="mb-1 block text-[11px] text-muted-foreground">Product URL (optional)</Label>
                        <Input
                          type="url"
                          value={row.product_url}
                          onChange={(event) => updateRow(row.id, "product_url", event.target.value)}
                          placeholder="https://..."
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
              <datalist id="retailer-suggestions">
                {["Best Buy", "Target", "Walmart", "Costco", "Apple Store", "Nordstrom", "Macy's", "REI", "IKEA US", "John Lewis", "Argos", "noon"].map(
                  (name) => (
                    <option key={name} value={name} />
                  ),
                )}
              </datalist>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/70 pt-4">
              <div className="flex flex-wrap items-center gap-4">
                <Button type="button" variant="outline" size="sm" onClick={addRow} disabled={rows.length >= 10}>
                  <Plus className="mr-1.5 size-3.5" /> Add offer
                </Button>
                <button
                  type="button"
                  onClick={() => setShowAdvanced((value) => !value)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  <ChevronDown className={`size-3.5 transition-transform ${showAdvanced ? "rotate-180" : ""}`} />
                  Fee & URL options
                </button>
              </div>
              <div className="flex items-center gap-3">
                <Label htmlFor="return-probability" className="whitespace-nowrap text-xs text-muted-foreground">
                  Chance of return: <strong className="text-foreground">{Math.round(returnProbability * 100)}%</strong>
                </Label>
                <Slider
                  id="return-probability"
                  value={[returnProbability]}
                  min={0}
                  max={1}
                  step={0.05}
                  onValueChange={(value) =>
                    setReturnProbability(Array.isArray(value) ? Number(value[0]) : Number(value))
                  }
                  className="w-28"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-4">
              <p className="text-xs text-muted-foreground">Compare 2–10 offers using Pricemend&apos;s live policy corpus.</p>
              <Button type="submit" disabled={loading} className="min-w-40">
                {loading ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ArrowLeftRight className="mr-2 size-4" />}
                {loading ? "Comparing…" : "Compare offers"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error && <ErrorPanel message={error} />}
      {loading && <CompareSkeleton />}
      {response && <CompareResult response={response} />}
      {response && (
        <PoweredByPricemend
          activity={response.activity}
          warnings={response.warnings}
          generatedAt={response.generatedAt}
        />
      )}
    </div>
  );
}

function CompareSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-56 w-full rounded-xl" />
      <Skeleton className="h-40 w-full rounded-xl" />
    </div>
  );
}

function CompareResult({ response }: { response: CompareResponse }) {
  const { comparison, recommendedId, recommendedPolicy, recommendedScore } = response.result;
  const offers = asArray(get(comparison, "offers"));
  const verdict = str(get(comparison, "verdict"));
  const method = str(get(comparison, "method"));
  const bestAfterRisk = str(get(comparison, "best_after_return_risk"));
  const cheapestUpfront = str(get(comparison, "cheapest_upfront"));
  const currency = str(get(offers[0], "currency")) ?? "USD";
  const bestExpected = num(get(offers[0], "expected_cost"));

  return (
    <div className="space-y-5">
      {verdict && (
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
                Pricemend recommendation
              </p>
              <p className="mt-1 text-base font-semibold leading-snug">{verdict}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {bestAfterRisk && <RiskBadge value="safe_to_buy" label={`Best after return risk: ${bestAfterRisk}`} />}
                {cheapestUpfront && <Badge variant="outline">Lowest upfront: {cheapestUpfront}</Badge>}
                {method && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Info className="size-3" /> Return probability {num(get(comparison, "return_probability")) ?? 0.15}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border/70 bg-white dark:bg-card/60">
        <div className="flex items-center justify-between border-b border-border/70 px-4 py-3 sm:px-5">
          <h2 className="text-sm font-semibold">Effective cost breakdown</h2>
          <span className="text-[11px] text-muted-foreground">Ranked by expected cost</span>
        </div>
        <div className="divide-y divide-border/60">
          {offers.map((item, index) => {
            const offer = asObject(item);
            if (!offer) return null;
            const id = str(offer.retailer_id) ?? "";
            const isRecommended = id === (bestAfterRisk ?? recommendedId);
            const expected = num(offer.expected_cost);
            const delta = expected !== null && bestExpected !== null ? expected - bestExpected : null;
            const currencyCode = str(offer.currency) ?? currency;
            const sources = asArray(offer.sources)
              .map((source) => str(source))
              .filter((source): source is string => !!source);
            const homepage = retailerHomepage(sources);
            const conditionalFees = asArray(offer.conditional_fees);
            const priceProtection = asObject(offer.price_protection);
            const returnCost = asObject(offer.return_cost_if_returned);

            return (
              <div key={`${id}-${index}`} className={isRecommended ? "bg-emerald-500/[0.04] p-4 sm:p-5" : "p-4 sm:p-5"}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex size-6 items-center justify-center rounded-full border border-border bg-muted/50 font-mono text-[11px] font-semibold text-muted-foreground">
                      {index + 1}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold">{text(offer.name, id || "Unknown retailer")}</h3>
                        {isRecommended && <RiskBadge value="safe_to_buy" label="Recommended" />}
                        {offer.known === false && <RiskBadge value="caution" label="Not covered" />}
                        {offer.grade && <RiskBadge value={String(offer.grade)} label={`Grade ${offer.grade}`} />}
                        {offer.risk && <RiskBadge value={String(offer.risk)} label={String(offer.risk)} />}
                      </div>
                      {str(offer.note) && <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">{str(offer.note)}</p>}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-lg font-bold tracking-tight">
                      {formatMoney(expected, currencyCode) ?? "Not priced"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {delta !== null && delta > 0
                        ? `+${formatMoney(delta, currencyCode)} vs best`
                        : delta === 0
                          ? "Best expected cost"
                          : "Expected cost"}
                    </p>
                  </div>
                </div>

                {offer.known !== false && (
                  <>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      <Metric label="Item price" value={formatMoney(offer.price, currencyCode)} />
                      <Metric label="Shipping" value={formatMoney(offer.shipping, currencyCode) ?? "Not stated"} />
                      <Metric
                        label="Upfront total"
                        value={formatMoney(offer.upfront, currencyCode) ?? "—"}
                      />
                      <Metric
                        label="Return window"
                        value={num(offer.return_window_days) !== null ? `${offer.return_window_days} days` : "Not stated"}
                      />
                    </div>

                    {(conditionalFees.length > 0 || str(get(returnCost, "max"))) && (
                      <div className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/[0.04] px-3 py-2.5 text-xs">
                        <p className="font-semibold text-amber-900 dark:text-amber-200">Return-related considerations</p>
                        {conditionalFees.map((fee, feeIndex) => (
                          <p key={feeIndex} className="mt-1 text-amber-900/85 dark:text-amber-200/85">
                            {text(get(fee, "fee"), "Fee")}: {text(get(fee, "quote"))} — {text(get(fee, "note"))}
                          </p>
                        ))}
                      </div>
                    )}

                    {priceProtection && (
                      <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                        <span className="font-medium text-foreground">Price protection: </span>
                        {text(get(priceProtection, "quote"), "Not stated")}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                      {homepage && (
                        <a
                          href={homepage}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                          Visit {text(offer.name, id)} <ExternalLink className="size-3" />
                        </a>
                      )}
                      {sources.length > 0 && (
                        <a
                          href={sources[0]}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                        >
                          Policy source <ArrowRight className="size-3" />
                        </a>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {recommendedPolicy && (
        <Card className="border-border/70 bg-white dark:bg-card/60">
          <CardContent className="space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Return-related considerations
                </p>
                <h2 className="mt-0.5 text-base font-semibold">{text(recommendedPolicy.name, recommendedId ?? "")}</h2>
              </div>
              <ConfidencePill policy={recommendedPolicy} />
            </div>
            {str(recommendedPolicy.summary) && (
              <p className="text-sm leading-relaxed text-foreground/90">{str(recommendedPolicy.summary)}</p>
            )}
            <div className="grid gap-2 sm:grid-cols-2">
              <DetailRow label="Return window" value={formatWindow(recommendedPolicy)} />
              <DetailRow label="Restocking fee" value={text(recommendedPolicy.restocking_fee, "None stated")} />
              <DetailRow label="Return shipping" value={text(recommendedPolicy.return_shipping_fee, "Not stated")} />
              <DetailRow
                label="Price adjustment"
                value={
                  recommendedPolicy.remedy === "adjust"
                    ? "Refunds a price drop"
                    : recommendedPolicy.remedy === "return"
                      ? "Return and rebuy only"
                      : text(recommendedPolicy.remedy, "Not stated")
                }
              />
            </div>
            {str(recommendedPolicy.opened_condition) && (
              <p className="text-xs leading-relaxed text-muted-foreground">
                <span className="font-medium text-foreground">Opened items: </span>
                {str(recommendedPolicy.opened_condition)}
              </p>
            )}
            {asArray(recommendedPolicy.exclusions).length > 0 && (
              <details className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2 text-xs">
                <summary className="cursor-pointer font-medium">
                  {asArray(recommendedPolicy.exclusions).length} retailer exclusions to know about
                </summary>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">
                  {asArray(recommendedPolicy.exclusions).map((item, index) => (
                    <li key={index}>{text(item)}</li>
                  ))}
                </ul>
              </details>
            )}
            <Provenance
              payload={recommendedPolicy}
              extra={
                method ??
                "Grade and risk rate the retailer's return terms overall, not this specific item. Conditional fees are not included in expected cost."
              }
            />
          </CardContent>
        </Card>
      )}

      {recommendedScore && str(recommendedScore.summary) && (
        <Card className="border-border/70 bg-white dark:bg-card/60">
          <CardContent className="p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Retailer return-risk grade
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              {recommendedScore.grade && <RiskBadge value={String(recommendedScore.grade)} label={`Grade ${recommendedScore.grade}`} />}
              {recommendedScore.risk && <RiskBadge value={String(recommendedScore.risk)} label={String(recommendedScore.risk)} />}
              <span className="text-sm font-medium">{str(recommendedScore.summary)}</span>
            </div>
            <Provenance payload={recommendedScore} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ConfidencePill({ policy }: { policy: JsonObject }) {
  const confidence = str(policy.confidence);
  if (!confidence) return null;
  return <RiskBadge value={confidence} label={`Confidence: ${confidence}`} />;
}

function formatWindow(policy: JsonObject): string {
  const days = num(policy.window_days);
  if (days !== null) return `${days} days`;
  if (policy.no_deadline === true) return "No deadline stated";
  return text(policy.window_days, "Not stated");
}

function Metric({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-lg border border-border/60 bg-muted/20 px-2.5 py-2">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-mono text-xs font-semibold">{value ?? "—"}</p>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2 text-xs">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-medium">{value}</p>
    </div>
  );
}
