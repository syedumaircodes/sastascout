"use client";

import {
  ArrowLeftRight,
  ArrowRight,
  ChevronDown,
  ExternalLink,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { PoweredByPricemend } from "@/components/powered-by-pricemend";
import { ErrorPanel, Provenance, RiskBadge } from "@/components/shared";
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
    <div className="space-y-8">
      <div>
        <p className="text-xs text-muted-foreground">01 · Compare offers</p>
        <h1 className="mt-2 text-[30px] font-medium tracking-tight">Find the better deal</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Enter two or more offers. Pricemend works out the true landed cost, including shipping and the cost of
          returning, so a lower sticker price cannot hide a worse deal.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span>Examples</span>
        {COMPARE_DEMOS.map((demo) => (
          <button
            key={demo.id}
            type="button"
            onClick={() => applyDemo(demo.id)}
            title={demo.description}
            className="text-foreground/80 underline decoration-border underline-offset-4 transition-colors duration-150 hover:text-foreground"
          >
            {demo.label}
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="p-5">
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-12 gap-3 px-1 text-xs text-muted-foreground">
              <span className="col-span-12 sm:col-span-4">Retailer</span>
              <span className="col-span-4 sm:col-span-3">Price</span>
              <span className="col-span-4 sm:col-span-3">Shipping</span>
              <span className="col-span-4 sm:col-span-2 text-right">Remove</span>
            </div>
            {rows.map((row, index) => (
              <div key={row.id} className="rounded-lg border border-border bg-background/50 p-3">
                <div className="grid grid-cols-12 items-center gap-3">
                  <div className="col-span-12 sm:col-span-4">
                    <Label className="mb-1 block text-xs text-muted-foreground sm:hidden">Retailer</Label>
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
                    <Label className="mb-1 block text-xs text-muted-foreground sm:hidden">Price</Label>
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
                    <Label className="mb-1 block text-xs text-muted-foreground sm:hidden">Shipping</Label>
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
                      size="icon-sm"
                      onClick={() => setRows((current) => current.filter((item) => item.id !== row.id))}
                      disabled={rows.length <= 2}
                      aria-label={`Remove offer ${index + 1}`}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <Trash2 className="size-4" strokeWidth={1.5} />
                    </Button>
                  </div>
                </div>
                {showAdvanced && (
                  <div className="mt-3 grid gap-3 border-t border-border pt-3 sm:grid-cols-2">
                    <div>
                      <Label className="mb-1 block text-xs text-muted-foreground">Known restocking fee</Label>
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
                      <Label className="mb-1 block text-xs text-muted-foreground">Product URL</Label>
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

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
              <div className="flex flex-wrap items-center gap-4">
                <Button type="button" variant="outline" size="sm" onClick={addRow} disabled={rows.length >= 10}>
                  <Plus className="mr-1.5 size-3.5" strokeWidth={1.5} /> Add offer
                </Button>
                <button
                  type="button"
                  onClick={() => setShowAdvanced((value) => !value)}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors duration-150 hover:text-foreground"
                >
                  <ChevronDown className={`size-3.5 transition-transform duration-150 ${showAdvanced ? "rotate-180" : ""}`} strokeWidth={1.5} />
                  Fee and URL options
                </button>
              </div>
              <div className="flex items-center gap-3">
                <Label htmlFor="return-probability" className="whitespace-nowrap text-xs text-muted-foreground">
                  Chance of return: <span className="num text-foreground">{Math.round(returnProbability * 100)}%</span>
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

            <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">Compare 2–10 offers using Pricemend&apos;s live policy corpus</p>
              <Button type="submit" disabled={loading}>
                {loading ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ArrowLeftRight className="mr-2 size-4" strokeWidth={1.5} />}
                {loading ? "Comparing" : "Compare offers"}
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
    <div className="space-y-4">
      <Skeleton className="h-24 w-full rounded-xl" />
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
  const currency = str(get(offers[0], "currency")) ?? "USD";
  const bestExpected = num(get(offers[0], "expected_cost"));

  return (
    <div className="space-y-6">
      {verdict && (
        <div className="rounded-xl border border-border border-l-2 border-l-[var(--signal)] bg-card p-5">
          <p className="text-xs text-muted-foreground">Recommendation</p>
          <p className="mt-1.5 text-lg font-medium tracking-tight">{verdict}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            Expected cost = price + shipping + return probability × return cost ·{" "}
            <span className="num">{num(get(comparison, "return_probability")) ?? 0.15}</span> chance of return
          </p>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-baseline justify-between border-b border-border px-5 py-4">
          <h2 className="text-base font-medium">Effective cost breakdown</h2>
          <span className="text-xs text-muted-foreground">Ranked by expected cost</span>
        </div>
        <div className="divide-y divide-border">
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

            return (
              <div key={`${id}-${index}`} className={isRecommended ? "bg-secondary/40 p-5" : "p-5"}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className="num font-mono text-xs text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                    <div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h3 className="text-base font-medium">{text(offer.name, id || "Unknown retailer")}</h3>
                        {isRecommended && <span className="text-xs text-[var(--signal)]">Recommended</span>}
                        {offer.known === false && <span className="text-xs text-[var(--caution)]">Not covered</span>}
                        {offer.grade && <RiskBadge value={String(offer.grade)} label={`Grade ${offer.grade}`} />}
                      </div>
                      {str(offer.note) && <p className="mt-1 text-xs text-muted-foreground">{str(offer.note)}</p>}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="num font-mono text-lg font-medium">
                      {formatMoney(expected, currencyCode) ?? "Not priced"}
                    </p>
                    <p className="text-xs text-muted-foreground">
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
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <Metric label="Item price" value={formatMoney(offer.price, currencyCode)} />
                      <Metric label="Shipping" value={formatMoney(offer.shipping, currencyCode)} />
                      <Metric label="Upfront total" value={formatMoney(offer.upfront, currencyCode)} />
                      <Metric
                        label="Return window"
                        value={num(offer.return_window_days) !== null ? `${offer.return_window_days} days` : null}
                      />
                    </div>

                    {conditionalFees.length > 0 && (
                      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                        <span className="text-foreground">Conditional fee: </span>
                        {conditionalFees.map((fee) => text(get(fee, "quote"))).join("; ")}
                      </p>
                    )}

                    {priceProtection && (
                      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                        <span className="text-foreground">Price protection: </span>
                        {text(get(priceProtection, "quote"))}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
                      {homepage && (
                        <a
                          href={homepage}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-foreground/80 underline decoration-border underline-offset-4 transition-colors duration-150 hover:text-foreground"
                        >
                          Visit {text(offer.name, id)} <ExternalLink className="size-3" strokeWidth={1.5} />
                        </a>
                      )}
                      {sources.length > 0 && (
                        <a
                          href={sources[0]}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 underline decoration-border underline-offset-4 transition-colors duration-150 hover:text-foreground"
                        >
                          Policy source <ArrowRight className="size-3" strokeWidth={1.5} />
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
        <Card>
          <CardContent className="space-y-4 p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground">Return-related considerations</p>
                <h2 className="mt-1 text-base font-medium">{text(recommendedPolicy.name, recommendedId ?? "")}</h2>
              </div>
              <ConfidenceLine policy={recommendedPolicy} />
            </div>
            {str(recommendedPolicy.summary) && (
              <p className="text-sm leading-relaxed text-foreground/90">{str(recommendedPolicy.summary)}</p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Detail label="Return window" value={formatWindow(recommendedPolicy)} />
              <Detail label="Restocking fee" value={text(recommendedPolicy.restocking_fee, "None stated")} />
              <Detail label="Return shipping" value={text(recommendedPolicy.return_shipping_fee, "Not stated")} />
              <Detail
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
                <span className="text-foreground">Opened items: </span>
                {str(recommendedPolicy.opened_condition)}
              </p>
            )}
            {asArray(recommendedPolicy.exclusions).length > 0 && (
              <details className="rounded-lg border border-border bg-background/50 px-4 py-3 text-xs">
                <summary className="cursor-pointer font-medium">
                  {asArray(recommendedPolicy.exclusions).length} retailer exclusions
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
        <Card>
          <CardContent className="space-y-3 p-5">
            <p className="text-xs text-muted-foreground">Retailer return-risk grade</p>
            <div className="flex flex-wrap items-baseline gap-3">
              {str(recommendedScore.grade) && <span className="num font-mono text-lg font-medium">{str(recommendedScore.grade)}</span>}
              <span className="text-sm text-foreground/90">{str(recommendedScore.summary)}</span>
            </div>
            <Provenance payload={recommendedScore} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ConfidenceLine({ policy }: { policy: JsonObject }) {
  const confidence = str(policy.confidence);
  return confidence ? <RiskBadge value={confidence} label={`Confidence: ${confidence}`} /> : null;
}

function formatWindow(policy: JsonObject): string {
  const days = num(policy.window_days);
  if (days !== null) return `${days} days`;
  if (policy.no_deadline === true) return "No deadline stated";
  return text(policy.window_days);
}

function Metric({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-lg border border-border bg-background/50 px-3 py-2">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="num mt-1 font-mono text-sm font-medium">{value ?? "Not stated"}</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-background/50 px-3 py-2 text-sm">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5">{value}</p>
    </div>
  );
}
