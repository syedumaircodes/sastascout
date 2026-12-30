"use client";

import {
  ChevronDown,
  ExternalLink,
  Link2,
  Loader2,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { PoweredByPricemend } from "@/components/powered-by-pricemend";
import { ErrorPanel, Provenance, RiskBadge } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { PROTECTION_DEMOS } from "@/lib/demo-scenarios";
import type { JsonObject, WorkflowResponse } from "@/lib/pricemend/types";
import {
  asArray,
  asObject,
  confidenceInfo,
  formatDate,
  formatMoney,
  get,
  num,
  str,
  text,
  toneForRisk,
} from "@/lib/pricemend/values";
import type { ProtectionRequest } from "@/lib/validation";

type ProtectionResponse = WorkflowResponse<{
  guardrail: JsonObject;
  retailerPolicy: JsonObject | null;
  recall: JsonObject | null;
  retailerId: string | null;
}>;

interface FormState {
  description: string;
  product_url: string;
  retailer: string;
  price: string;
  condition: "new" | "open_box" | "refurbished" | "final_sale";
  final_sale: boolean;
  member: boolean;
  country: string;
  channel: "online" | "in_store";
  check_recall: boolean;
  brand: string;
  model: string;
  upc: string;
}

function demoToForm(request: ProtectionRequest): FormState {
  return {
    description: request.description ?? "",
    product_url: request.product_url ?? "",
    retailer: request.retailer ?? "",
    price: request.price !== undefined ? String(request.price) : "",
    condition: request.condition,
    final_sale: request.final_sale,
    member: request.member,
    country: request.country ?? "US",
    channel: request.channel,
    check_recall: request.check_recall,
    brand: request.brand ?? "",
    model: request.model ?? "",
    upc: request.upc ?? "",
  };
}

const EMPTY_FORM: FormState = {
  description: "",
  product_url: "",
  retailer: "",
  price: "",
  condition: "new",
  final_sale: false,
  member: false,
  country: "US",
  channel: "online",
  check_recall: false,
  brand: "",
  model: "",
  upc: "",
};

export function ProtectionWorkflow() {
  const searchParams = useSearchParams();
  const [form, setForm] = useState<FormState>(() => {
    const demo = PROTECTION_DEMOS.find((item) => item.id === searchParams.get("demo"));
    if (demo) return demoToForm(demo.request);
    const url = searchParams.get("url");
    return url ? { ...EMPTY_FORM, product_url: url } : EMPTY_FORM;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<ProtectionResponse | null>(null);

  const applyDemo = useCallback((id: string) => {
    const demo = PROTECTION_DEMOS.find((item) => item.id === id);
    if (!demo) return;
    setForm(demoToForm(demo.request));
    setResponse(null);
    setError(null);
  }, []);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResponse(null);
    try {
      const res = await fetch("/api/protection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(form.description ? { description: form.description } : {}),
          ...(form.product_url ? { product_url: form.product_url } : {}),
          ...(form.retailer ? { retailer: form.retailer } : {}),
          ...(form.price ? { price: Number(form.price) } : {}),
          condition: form.condition,
          final_sale: form.final_sale,
          member: form.member,
          ...(form.country ? { country: form.country.toUpperCase() } : {}),
          channel: form.channel,
          check_recall: form.check_recall,
          ...(form.brand ? { brand: form.brand } : {}),
          ...(form.model ? { model: form.model } : {}),
          ...(form.upc ? { upc: form.upc } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError([data.error, ...(data.details ?? [])].filter(Boolean).join(" · "));
        return;
      }
      setResponse(data as ProtectionResponse);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs text-muted-foreground">02 · Purchase protection</p>
        <h1 className="mt-2 text-[30px] font-medium tracking-tight">Understand the risks</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Screen a product or checkout URL for hidden return restrictions, fees and non-returnable conditions before you
          commit to buying.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span>Examples</span>
        {PROTECTION_DEMOS.map((demo) => (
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
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="product-url" className="mb-1.5 flex items-center gap-2">
                  <Link2 className="size-4 text-muted-foreground" strokeWidth={1.5} /> Product or checkout URL
                </Label>
                <Input
                  id="product-url"
                  type="url"
                  value={form.product_url}
                  onChange={(event) => set("product_url", event.target.value)}
                  placeholder="https://www.bestbuy.com/site/..."
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="description" className="mb-1.5 block">
                  What are you buying
                </Label>
                <Input
                  id="description"
                  value={form.description}
                  onChange={(event) => set("description", event.target.value)}
                  placeholder="e.g. Sony WH-1000XM5 Wireless Headphones"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Provide a description, checkout URL, UPC or model — at least one is required
                </p>
              </div>
              <div>
                <Label htmlFor="retailer" className="mb-1.5 block">
                  Retailer
                </Label>
                <Input
                  id="retailer"
                  value={form.retailer}
                  onChange={(event) => set("retailer", event.target.value)}
                  placeholder="e.g. Best Buy"
                  list="protection-retailers"
                />
                <datalist id="protection-retailers">
                  {["Best Buy", "Target", "Walmart", "Costco", "Apple Store", "REI", "Nordstrom", "IKEA US", "noon"].map(
                    (name) => (
                      <option key={name} value={name} />
                    ),
                  )}
                </datalist>
              </div>
              <div>
                <Label htmlFor="price" className="mb-1.5 block">
                  Price
                </Label>
                <Input
                  id="price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price}
                  onChange={(event) => set("price", event.target.value)}
                  placeholder="349.99"
                />
              </div>
              <div>
                <Label className="mb-1.5 block">Condition</Label>
                <Select value={form.condition} onValueChange={(value) => set("condition", value as FormState["condition"])}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">New</SelectItem>
                    <SelectItem value="open_box">Open box</SelectItem>
                    <SelectItem value="refurbished">Refurbished</SelectItem>
                    <SelectItem value="final_sale">Final sale</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="mb-1.5 block">Channel</Label>
                  <Select value={form.channel} onValueChange={(value) => set("channel", value as FormState["channel"])}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="online">Online</SelectItem>
                      <SelectItem value="in_store">In store</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="country" className="mb-1.5 block">
                    Buyer country
                  </Label>
                  <Input
                    id="country"
                    maxLength={2}
                    value={form.country}
                    onChange={(event) => set("country", event.target.value.toUpperCase())}
                    placeholder="US"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-4 rounded-lg border border-border bg-background/50 p-4 sm:grid-cols-3">
              <ToggleRow label="Marked final sale" checked={form.final_sale} onCheckedChange={(value) => set("final_sale", value)} />
              <ToggleRow label="Loyalty member" checked={form.member} onCheckedChange={(value) => set("member", value)} />
              <ToggleRow label="Also check recalls" checked={form.check_recall} onCheckedChange={(value) => set("check_recall", value)} />
            </div>

            {form.check_recall && (
              <div className="grid gap-4 rounded-lg border border-border p-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="brand" className="mb-1.5 block text-xs">
                    Brand
                  </Label>
                  <Input id="brand" value={form.brand} onChange={(event) => set("brand", event.target.value)} placeholder="CLAM" />
                </div>
                <div>
                  <Label htmlFor="model" className="mb-1.5 block text-xs">
                    Model
                  </Label>
                  <Input id="model" value={form.model} onChange={(event) => set("model", event.target.value)} placeholder="OCH01" />
                </div>
                <div>
                  <Label htmlFor="upc" className="mb-1.5 block text-xs">
                    UPC or barcode
                  </Label>
                  <Input id="upc" value={form.upc} onChange={(event) => set("upc", event.target.value)} placeholder="850036694694" />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">Runs checkout_guardrail and retailer policy checks live</p>
              <Button type="submit" disabled={loading}>
                {loading ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
                {loading ? "Assessing" : "Check purchase"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error && <ErrorPanel message={error} />}
      {loading && <ProtectionSkeleton />}
      {response && <ProtectionResult response={response} />}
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

function ToggleRow({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-2 text-sm">
      <span>{label}</span>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </label>
  );
}

function ProtectionSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}

function ProtectionResult({ response }: { response: ProtectionResponse }) {
  const { guardrail, retailerPolicy, recall } = response.result;
  const verdict = str(get(guardrail, "cart_verdict"));
  const safeToBuy = get(guardrail, "safe_to_buy");
  const items = asArray(get(guardrail, "items"));
  const currency = str(get(items[0], "currency")) ?? "USD";
  const recallRecalled = recall?.recalled === true;
  const recallVerdict = str(get(asObject(recall?.resale), "verdict"));
  const tone = recallRecalled ? "bad" : toneForRisk(verdict);
  const recallTitle = str(get(asArray(recall?.recalls)[0], "title"));

  return (
    <div className="space-y-6">
      <div
        className={
          tone === "bad"
            ? "rounded-xl border border-border border-l-2 border-l-[var(--negative)] bg-card p-5"
            : "rounded-xl border border-border border-l-2 border-l-[var(--signal)] bg-card p-5"
        }
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">Purchase assessment</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className="text-lg font-medium tracking-tight">
                {recallRecalled ? "Active recall found — do not buy" : verdict === "safe_to_buy" ? "Safe to buy" : verdict === "high_return_risk" ? "High return risk" : "Caution before checkout"}
              </h2>
              <RiskBadge value={recallRecalled ? recallVerdict ?? "do_not_sell" : verdict} />
            </div>
            {recallRecalled && recallTitle && (
              <p className="mt-2 text-sm text-foreground/90">{recallTitle}</p>
            )}
          </div>
          {safeToBuy === false && !recallRecalled && (
            <span className="text-xs text-[var(--negative)]">Reconsider before checkout</span>
          )}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-4 text-sm sm:grid-cols-4">
          <Stat label="Cart value" value={formatMoney(get(guardrail, "total_cart_value"), currency)} />
          <Stat label="Non-returnable value" value={formatMoney(get(guardrail, "non_returnable_value"), currency)} />
          <Stat label="Worst-case return fees" value={formatMoney(get(guardrail, "worst_case_return_fees"), currency)} />
          <Stat label="High-risk items" value={String(get(guardrail, "high_risk_items") ?? 0)} />
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-base font-medium">Item-level findings</h2>
        {items.map((entry, index) => {
          const item = asObject(entry);
          if (!item) return null;
          const exceptions = asArray(item.exceptions);
          const conditionalFees = asArray(item.conditional_fees);
          const reasons = asArray(item.risk_reasons);
          const shopRisk = asObject(item.shop_risk);
          const rule = asObject(item.rule);
          const fees = asObject(item.fees);

          return (
            <Card key={index}>
              <CardContent className="space-y-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <h3 className="text-base font-medium">{text(item.description, "Item")}</h3>
                      <RiskBadge value={item.guardrail} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {text(item.retailer_id, "Retailer inferred from URL")} · {text(item.condition, "new")} ·{" "}
                      {formatMoney(item.line_total, currency) ?? "Price not stated"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="num font-mono text-lg font-medium">
                      {formatMoney(item.effective_price_with_return_risk, currency) ?? "—"}
                    </p>
                    <p className="text-xs text-muted-foreground">Effective price with return risk</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Metric label="Return deadline" value={formatDate(item.deadline) ?? "None"} />
                  <Metric label="Days left" value={num(item.days_left) !== null ? `${item.days_left} days` : "—"} />
                  <Metric label="Worst-case fee" value={formatMoney(item.worst_case_return_cost, currency)} />
                  <Metric
                    label="Store grade"
                    value={shopRisk?.grade ? `${shopRisk.grade} · ${text(shopRisk.risk)}` : "Not graded"}
                  />
                </div>

                {reasons.length > 0 && (
                  <div className="rounded-lg border border-border bg-background/50 p-4 text-xs leading-relaxed">
                    <p className="font-medium">Why this assessment</p>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">
                      {reasons.map((reason, reasonIndex) => (
                        <li key={reasonIndex}>{text(reason)}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {exceptions.length > 0 && (
                  <div className="rounded-lg border border-border bg-secondary/40 p-4 text-xs leading-relaxed">
                    <p className="font-medium">Exceptions and flags</p>
                    <ul className="mt-2 space-y-1.5 text-foreground/90">
                      {exceptions.map((exception, exceptionIndex) => (
                        <li key={exceptionIndex}>
                          <span className="font-medium">{text(get(exception, "rule"), "Flag")}: </span>
                          {text(get(exception, "detail"))}
                          {get(exception, "shop_says") && (
                            <span className="text-muted-foreground"> (“{String(get(exception, "shop_says"))}”)</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {conditionalFees.length > 0 && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    <span className="text-foreground">Conditional fees: </span>
                    {conditionalFees.map((fee, feeIndex) => (
                      <span key={feeIndex}>
                        {feeIndex > 0 ? "; " : ""}
                        {text(get(fee, "quote"))} {text(get(fee, "note"))}
                      </span>
                    ))}
                  </p>
                )}

                {fees && (fees.restocking || fees.return_shipping_fee || fees.notes) && (
                  <div className="grid gap-3 text-xs sm:grid-cols-3">
                    <Detail label="Restocking" value={text(fees.restocking, "None stated")} />
                    <Detail label="Return shipping" value={text(fees.return_shipping, "Not stated")} />
                    <Detail label="Notes" value={text(fees.notes, "—")} />
                  </div>
                )}

                {rule && (
                  <div className="border-t border-border pt-3 text-xs text-muted-foreground">
                    <p>
                      <span className="text-foreground">Rule quoted: </span>“{text(rule.quote)}”
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-4">
                      {formatDate(rule.read_on) && <span>Read {formatDate(rule.read_on)}</span>}
                      {str(rule.source_url) && (
                        <a
                          href={str(rule.source_url)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-foreground/80 underline decoration-border underline-offset-4 hover:text-foreground"
                        >
                          Official policy <ExternalLink className="size-3" strokeWidth={1.5} />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {retailerPolicy && (
        <Card>
          <CardContent className="space-y-4 p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground">Relevant retailer restrictions</p>
                <h2 className="mt-1 text-base font-medium">{text(retailerPolicy.name, response.result.retailerId ?? "")}</h2>
              </div>
              {retailerPolicy.confidence && (
                <RiskBadge value={String(retailerPolicy.confidence)} label={`Confidence: ${retailerPolicy.confidence}`} />
              )}
            </div>
            {str(retailerPolicy.summary) && <p className="text-sm leading-relaxed">{str(retailerPolicy.summary)}</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <Detail
                label="Return window"
                value={num(retailerPolicy.window_days) !== null ? `${retailerPolicy.window_days} days` : text(retailerPolicy.no_deadline === true ? "No deadline stated" : retailerPolicy.window_days)}
              />
              <Detail label="Receipt rule" value={text(retailerPolicy.receipt_rule)} />
            </div>
            {str(retailerPolicy.opened_condition) && (
              <p className="text-xs leading-relaxed text-muted-foreground">
                <span className="text-foreground">Opened condition: </span>
                {str(retailerPolicy.opened_condition)}
              </p>
            )}
            {asArray(retailerPolicy.exclusions).length > 0 && (
              <details className="rounded-lg border border-border bg-background/50 px-4 py-3 text-xs">
                <summary className="flex cursor-pointer items-center gap-1 font-medium">
                  <ChevronDown className="size-3.5" strokeWidth={1.5} />
                  {asArray(retailerPolicy.exclusions).length} exclusions from the retailer&apos;s policy
                </summary>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">
                  {asArray(retailerPolicy.exclusions).map((exclusion, index) => (
                    <li key={index}>{text(exclusion)}</li>
                  ))}
                </ul>
              </details>
            )}
            <Provenance
              payload={retailerPolicy}
              extra="Restrictions come from the retailer's published policy. Confirm final-sale or open-box status on the checkout page."
            />
          </CardContent>
        </Card>
      )}

      {recall && <RecallPanel recall={recall} />}
    </div>
  );
}

function RecallPanel({ recall }: { recall: JsonObject }) {
  const recalled = recall.recalled === true;
  const resale = asObject(recall.resale);
  const matches = asArray(recall.recalls);
  const confidence = confidenceInfo(recall.best_match);
  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-baseline gap-3">
          <p className="text-xs text-muted-foreground">Recall check · CPSC, FDA, NHTSA</p>
          <RiskBadge value={get(resale, "verdict") ?? (recalled ? "do_not_sell" : "no_recall_found")} />
          {confidence && <span className="text-xs text-muted-foreground">Match: {confidence.label}</span>}
        </div>
        {matches.map((entry, index) => {
          const item = asObject(entry);
          if (!item) return null;
          return (
            <div key={index} className="rounded-lg border border-border bg-background/50 p-4 text-xs leading-relaxed">
              <p className="text-sm font-medium">{text(item.title)}</p>
              {str(item.recall_date) && <p className="mt-1 text-muted-foreground">Recalled {formatDate(item.recall_date)}</p>}
              {asArray(item.hazards).map((hazard, hazardIndex) => (
                <p key={hazardIndex} className="mt-2 text-[var(--negative)]">
                  <span className="font-medium">Hazard: </span>
                  {text(hazard)}
                </p>
              ))}
              {asArray(item.remedies).map((remedy, remedyIndex) => (
                <p key={remedyIndex} className="mt-2 text-muted-foreground">
                  <span className="text-foreground">Remedy: </span>
                  {text(remedy)}
                </p>
              ))}
              {str(item.url) && (
                <a
                  href={str(item.url)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-foreground/80 underline decoration-border underline-offset-4 hover:text-foreground"
                >
                  Official recall notice <ExternalLink className="size-3" strokeWidth={1.5} />
                </a>
              )}
            </div>
          );
        })}
        <Provenance payload={recall} extra={str(get(asObject(recall.coverage), "not_covered")) ?? undefined} />
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="num mt-1 font-mono text-base font-medium">{value ?? "—"}</p>
    </div>
  );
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
      <p className="mt-0.5 leading-relaxed">{value}</p>
    </div>
  );
}
