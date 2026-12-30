"use client";

import {
  ChevronDown,
  CircleAlert,
  ExternalLink,
  FileText,
  Loader2,
  RotateCcw,
  Search,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { PoweredByPricemend } from "@/components/powered-by-pricemend";
import {
  ErrorPanel,
  Provenance,
  RiskBadge,
  WarningList,
} from "@/components/shared";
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
import { RETURNS_DEMOS } from "@/lib/demo-scenarios";
import type { JsonObject, WorkflowResponse } from "@/lib/pricemend/types";
import {
  asArray,
  asObject,
  formatDate,
  formatMoney,
  get,
  num,
  str,
  text,
} from "@/lib/pricemend/values";
import type { ReturnsRequest } from "@/lib/validation";

type ReturnsResponse = WorkflowResponse<{
  resolvedStore: { query: string; id: string | null; name: string | null; country: string | null };
  policy: JsonObject | null;
  deadline: JsonObject | null;
  eligibility: JsonObject | null;
  priceAdjustment: JsonObject | null;
  statutoryRights: JsonObject | null;
  returnPlan: JsonObject | null;
}>;

interface StoreMatch {
  id: string;
  name: string;
  country: string | null;
}

function demoToForm(request: ReturnsRequest) {
  return {
    retailer: request.retailer,
    purchase_date: request.purchase_date,
    channel: request.channel,
    member: request.member,
    member_tier: request.member_tier ?? "",
    condition: request.condition ?? "unopened",
    price_paid: request.price_paid !== undefined ? String(request.price_paid) : "",
    include_statutory: request.include_statutory,
    prepare_return: request.prepare_return,
  };
}

const TODAY = new Date().toISOString().slice(0, 10);
const EMPTY_FORM = {
  retailer: "",
  purchase_date: TODAY,
  channel: "online" as "online" | "in_store",
  member: false,
  member_tier: "",
  condition: "unopened" as "unopened" | "opened" | "used",
  price_paid: "",
  include_statutory: true,
  prepare_return: true,
};

export function ReturnsWorkflow() {
  const searchParams = useSearchParams();
  const [form, setForm] = useState(() => {
    const demo = RETURNS_DEMOS.find((item) => item.id === searchParams.get("demo"));
    if (demo) return demoToForm(demo.request);
    const retailer = searchParams.get("retailer");
    return retailer ? { ...EMPTY_FORM, retailer } : EMPTY_FORM;
  });
  const [suggestions, setSuggestions] = useState<StoreMatch[]>([]);
  const [loadingStores, setLoadingStores] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<ReturnsResponse | null>(null);

  const applyDemo = useCallback((id: string) => {
    const demo = RETURNS_DEMOS.find((item) => item.id === id);
    if (!demo) return;
    setForm(demoToForm(demo.request));
    setResponse(null);
    setError(null);
  }, []);

  const storeQuery = form.retailer.trim();
  useEffect(() => {
    if (storeQuery.length < 2) return;
    let active = true;
    const timer = setTimeout(() => {
      setLoadingStores(true);
      fetch(`/api/pricemend/stores?q=${encodeURIComponent(storeQuery)}`, { cache: "no-store" })
        .then((res) => res.json())
        .then((data) => {
          if (!active) return;
          const matches = asArray(get(data.data, "matches"))
            .map((item) => {
              const object = asObject(item);
              const id = str(object?.id);
              const name = str(object?.name);
              return id && name ? { id, name, country: str(object?.country) } : null;
            })
            .filter((item): item is StoreMatch => item !== null);
          setSuggestions(matches.slice(0, 6));
        })
        .catch(() => {
          if (active) setSuggestions([]);
        })
        .finally(() => {
          if (active) setLoadingStores(false);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [storeQuery]);

  function set<K extends keyof typeof EMPTY_FORM>(key: K, value: (typeof EMPTY_FORM)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResponse(null);
    try {
      const res = await fetch("/api/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          retailer: form.retailer.trim(),
          purchase_date: form.purchase_date,
          channel: form.channel,
          member: form.member,
          ...(form.member_tier ? { member_tier: form.member_tier.trim() } : {}),
          condition: form.condition,
          ...(form.price_paid ? { price_paid: Number(form.price_paid) } : {}),
          include_statutory: form.include_statutory,
          prepare_return: form.prepare_return,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError([data.error, ...(data.details ?? [])].filter(Boolean).join(" · "));
        return;
      }
      setResponse(data as ReturnsResponse);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  const showSuggestions = useMemo(
    () => suggestions.length > 0 && form.retailer.trim().length >= 2,
    [suggestions, form.retailer],
  );

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs text-muted-foreground">03 · Return intelligence</p>
        <h1 className="mt-2 text-[30px] font-medium tracking-tight">Know your return window</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Pricemend coordinates retailer lookup, policy, eligibility, deadline and statutory-rights checks to tell you
          whether a purchase still qualifies and what it will cost.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span>Examples</span>
        {RETURNS_DEMOS.map((demo) => (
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
              <div className="relative">
                <Label htmlFor="return-retailer" className="mb-1.5 block">
                  Retailer
                </Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} />
                  <Input
                    id="return-retailer"
                    value={form.retailer}
                    onChange={(event) => set("retailer", event.target.value)}
                    placeholder="Search 1,000+ retailers"
                    className="pl-9"
                    autoComplete="off"
                    required
                  />
                </div>
                {loadingStores && <p className="mt-1 text-xs text-muted-foreground">Looking up retailers</p>}
                {showSuggestions && (
                  <div className="absolute z-20 mt-1 w-full rounded-lg border border-border bg-popover p-1 shadow-sm">
                    {suggestions.map((store) => (
                      <button
                        key={store.id}
                        type="button"
                        onClick={() => {
                          set("retailer", store.name);
                          setSuggestions([]);
                        }}
                        className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors duration-150 hover:bg-secondary"
                      >
                        <span className="font-medium">{store.name}</span>
                        <span className="font-mono text-muted-foreground">{store.country ?? ""} · {store.id}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <Label htmlFor="purchase-date" className="mb-1.5 block">
                  Purchase date
                </Label>
                <Input
                  id="purchase-date"
                  type="date"
                  max={TODAY}
                  value={form.purchase_date}
                  onChange={(event) => set("purchase_date", event.target.value)}
                  required
                />
              </div>
              <div>
                <Label className="mb-1.5 block">Purchase channel</Label>
                <Select value={form.channel} onValueChange={(value) => set("channel", value as typeof form.channel)}>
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
                <Label className="mb-1.5 block">Item condition</Label>
                <Select value={form.condition} onValueChange={(value) => set("condition", value as typeof form.condition)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unopened">Unopened</SelectItem>
                    <SelectItem value="opened">Opened</SelectItem>
                    <SelectItem value="used">Used</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="price-paid" className="mb-1.5 block">
                  Price paid
                </Label>
                <Input
                  id="price-paid"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price_paid}
                  onChange={(event) => set("price_paid", event.target.value)}
                  placeholder="349.99"
                />
              </div>
              <div className="flex flex-col justify-end gap-3">
                <ToggleRow label="Loyalty or paid member" checked={form.member} onCheckedChange={(value) => set("member", value)} />
                {form.member && (
                  <Input
                    value={form.member_tier}
                    onChange={(event) => set("member_tier", event.target.value)}
                    placeholder="Tier name, e.g. Plus or Total"
                    className="h-9 text-sm"
                  />
                )}
              </div>
            </div>

            <div className="grid gap-4 rounded-lg border border-border bg-background/50 p-4 sm:grid-cols-2">
              <ToggleRow
                label="Include price-drop and statutory rights"
                checked={form.include_statutory}
                onCheckedChange={(value) => set("include_statutory", value)}
              />
              <ToggleRow
                label="Prepare return steps and message"
                checked={form.prepare_return}
                onCheckedChange={(value) => set("prepare_return", value)}
              />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">Orchestrates up to 7 live Pricemend checks</p>
              <Button type="submit" disabled={loading}>
                {loading ? <Loader2 className="mr-2 size-4 animate-spin" /> : <RotateCcw className="mr-2 size-4" strokeWidth={1.5} />}
                {loading ? "Checking" : "Check return options"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error && <ErrorPanel message={error} />}
      {loading && <ReturnsSkeleton />}
      {response && <ReturnsResult response={response} />}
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

function ReturnsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-28 w-full rounded-xl" />
      <Skeleton className="h-56 w-full rounded-xl" />
      <Skeleton className="h-40 w-full rounded-xl" />
    </div>
  );
}

function ReturnsResult({ response }: { response: ReturnsResponse }) {
  const { eligibility, deadline, policy, priceAdjustment, statutoryRights, returnPlan, resolvedStore } = response.result;

  if (!policy && !deadline && !eligibility) {
    return (
      <div className="space-y-4">
        <WarningList warnings={response.warnings} />
        <Card>
          <CardContent className="flex items-start gap-3 p-5">
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-[var(--caution)]" strokeWidth={1.5} />
            <div>
              <h2 className="text-base font-medium">Unsupported retailer</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Pricemend did not find a matching retailer for “{resolvedStore.query}”. Pick one of the supported stores
                from the search suggestions above to get a policy-backed answer.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const eligible = eligibility?.eligible;
  const expired = get(eligibility, "expired") === true || get(deadline, "expired") === true;
  const effectiveDeadline = str(get(eligibility, "deadline")) ?? str(get(deadline, "deadline")) ?? null;
  const daysLeft = num(get(eligibility, "days_left")) ?? num(get(deadline, "days_left"));
  const tone = expired || eligible === false ? "bad" : eligible === true ? "good" : "neutral";
  const action = str(get(eligibility, "action")) ?? str(get(deadline, "action"));
  const remedy = str(get(eligibility, "remedy")) ?? str(get(deadline, "remedy"));

  return (
    <div className="space-y-6">
      <WarningList warnings={response.warnings} />

      <div
        className={
          tone === "bad"
            ? "rounded-xl border border-border border-l-2 border-l-[var(--negative)] bg-card p-5"
            : "rounded-xl border border-border border-l-2 border-l-[var(--signal)] bg-card p-5"
        }
      >
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-xs text-muted-foreground">Return eligibility · {text(resolvedStore.name, resolvedStore.query)}</p>
            <h2 className="mt-1.5 text-xl font-medium tracking-tight">
              {expired || eligible === false
                ? "Outside the return window"
                : eligible === true
                  ? "Appears eligible for return"
                  : "Return window assessment"}
            </h2>
            {action && <p className="mt-1.5 text-sm text-foreground/90">{action}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1">
              {eligibility !== undefined && eligibility !== null && <RiskBadge value={String(eligibility)} />}
              {remedy && <RiskBadge value={remedy} label={`Remedy: ${remedy}`} />}
              {get(eligibility, "source.confidence") && (
                <RiskBadge value={get(eligibility, "source.confidence")} label={`Confidence: ${get(eligibility, "source.confidence")}`} />
              )}
            </div>
          </div>
          <div className="min-w-44 rounded-lg border border-border bg-background/50 px-4 py-3">
            <p className="text-xs text-muted-foreground">Last day to act</p>
            <p className="num mt-1 font-mono text-xl font-medium">{formatDate(effectiveDeadline) ?? "Not stated"}</p>
            <p className="text-xs text-muted-foreground">
              {daysLeft !== null ? (daysLeft > 0 ? `${daysLeft} days left` : "No days remaining") : "Days left not stated"}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="space-y-4 p-5">
            <h3 className="text-base font-medium">Deadline and policy details</h3>
            <div className="grid grid-cols-2 gap-3">
              <Detail label="Return window" value={formatWindow(policy ?? eligibility)} />
              <Detail label="Window source" value={text(get(deadline, "window_source") ?? get(policy, "window_source"))} />
              <Detail label="Standard deadline" value={formatDate(get(deadline, "standard_deadline"))} />
              <Detail label="Price-adjustment deadline" value={formatDate(get(deadline, "price_adjustment_deadline"))} />
              <Detail
                label="Restocking fee"
                value={text(get(get(eligibility, "fees"), "restocking_fee") ?? get(policy, "restocking_fee"), "None stated")}
              />
              <Detail
                label="Return shipping"
                value={text(get(get(eligibility, "fees"), "return_shipping_fee") ?? get(policy, "return_shipping_fee"))}
              />
            </div>
            {str(get(deadline, "season.quote")) && (
              <div className="rounded-lg border border-border bg-secondary/40 p-4 text-xs leading-relaxed">
                <span className="font-medium">Seasonal rule: </span>
                {str(get(deadline, "season.quote"))}
              </div>
            )}
            {str(get(deadline, "note")) && <p className="text-xs text-muted-foreground">{str(get(deadline, "note"))}</p>}
            {str(get(eligibility, "receipt_rule")) && (
              <p className="text-xs leading-relaxed text-muted-foreground">
                <span className="text-foreground">Proof of purchase: </span>
                {str(get(eligibility, "receipt_rule"))}
              </p>
            )}
            {str(get(eligibility, "opened_condition")) && (
              <p className="text-xs leading-relaxed text-muted-foreground">
                <span className="text-foreground">Opened items: </span>
                {str(get(eligibility, "opened_condition"))}
              </p>
            )}
            {asArray(policy?.exclusions).length > 0 && (
              <details className="rounded-lg border border-border bg-background/50 px-4 py-3 text-xs">
                <summary className="flex cursor-pointer items-center gap-1 font-medium">
                  <ChevronDown className="size-3.5" strokeWidth={1.5} />
                  {asArray(policy?.exclusions).length} policy exclusions
                </summary>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">
                  {asArray(policy?.exclusions).map((item, index) => (
                    <li key={index}>{text(item)}</li>
                  ))}
                </ul>
              </details>
            )}
            <Provenance
              payload={policy ?? deadline}
              confidence={get(eligibility, "source.confidence") ?? get(deadline, "confidence")}
            />
          </CardContent>
        </Card>

        <div className="space-y-4">
          {priceAdjustment && (
            <Card>
              <CardContent className="space-y-3 p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-base font-medium">Price-drop protection</h3>
                  <RiskBadge
                    value={priceAdjustment.adjusts === true ? "adjust" : "return"}
                    label={priceAdjustment.adjusts === true ? "Refunds difference" : "Return only"}
                  />
                </div>
                {str(priceAdjustment.matching_rules) && (
                  <p className="text-xs leading-relaxed text-muted-foreground">{str(priceAdjustment.matching_rules)}</p>
                )}
                {asArray(priceAdjustment.exclusions).length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    <span className="text-foreground">Excludes: </span>
                    {asArray(priceAdjustment.exclusions)
                      .map((item) => text(get(item, "name")))
                      .join("; ")}
                  </p>
                )}
                <Provenance payload={priceAdjustment} />
              </CardContent>
            </Card>
          )}

          {statutoryRights && (
            <Card>
              <CardContent className="space-y-3 p-5">
                <h3 className="text-base font-medium">
                  Statutory rights · {text(statutoryRights.name, text(statutoryRights.country))}
                </h3>
                {str(statutoryRights.statutory_rights) && (
                  <p className="text-xs leading-relaxed text-muted-foreground">{str(statutoryRights.statutory_rights)}</p>
                )}
                <Provenance payload={statutoryRights} />
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {returnPlan && <ReturnPlanCard plan={returnPlan} amount={num(returnPlan.amount)} currency={str(returnPlan.currency) ?? "USD"} />}
    </div>
  );
}

function ReturnPlanCard({ plan, amount, currency }: { plan: JsonObject; amount: number | null; currency: string }) {
  const fileWith = asObject(plan.file_with);
  const message = asObject(plan.message);
  const costs = asObject(plan.costs);
  const channels = asObject(fileWith?.channels);
  const evidence = asArray(plan.evidence);

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs text-muted-foreground">Prepared return steps</p>
            <h3 className="mt-1 flex items-center gap-2 text-base font-medium">
              <FileText className="size-4 text-muted-foreground" strokeWidth={1.5} />
              {text(plan.status, "Ready")} · {text(plan.route, "return")}
            </h3>
          </div>
          {amount !== null && <span className="num font-mono text-lg font-medium">{formatMoney(amount, currency)}</span>}
        </div>
        {str(fileWith?.how) && <p className="text-xs leading-relaxed">{str(fileWith?.how)}</p>}
        {channels && (
          <div className="flex flex-wrap gap-2 text-xs">
            {str(channels.online) && (
              <a
                href={str(channels.online)!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-foreground/80 underline decoration-border underline-offset-4 hover:text-foreground"
              >
                Return portal <ExternalLink className="size-3" strokeWidth={1.5} />
              </a>
            )}
            {str(channels.phone) && <span className="rounded-lg border border-border px-3 py-1.5">Phone: {str(channels.phone)}</span>}
            {str(channels.in_store) && <span className="rounded-lg border border-border px-3 py-1.5">{str(channels.in_store)}</span>}
          </div>
        )}
        {message && (
          <div className="rounded-lg border border-border bg-background/50 p-4">
            <p className="text-xs font-medium">{text(message.subject, "Message")}</p>
            <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-muted-foreground">
              {text(message.body)}
            </pre>
          </div>
        )}
        {evidence.length > 0 && (
          <p className="text-xs text-muted-foreground">
            <span className="text-foreground">Evidence to keep: </span>
            {evidence.map((item) => text(item)).join("; ")}
          </p>
        )}
        {str(get(costs, "estimated_cost.note")) && (
          <p className="text-xs text-muted-foreground">
            <span className="text-foreground">Estimated return cost: </span>
            {formatMoney(get(costs, "estimated_cost.min"), currency)} – {formatMoney(get(costs, "estimated_cost.max"), currency)} ({str(get(costs, "estimated_cost.note"))})
          </p>
        )}
        {str(plan.submission) && <p className="border-t border-border pt-3 text-xs text-muted-foreground">{str(plan.submission)}</p>}
      </CardContent>
    </Card>
  );
}

function formatWindow(source: JsonObject | null): string {
  if (!source) return "Not stated";
  const days = num(source.window_days);
  if (days !== null) return `${days} days`;
  if (source.no_deadline === true) return "No deadline stated";
  return text(source.window_days);
}

function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-lg border border-border bg-background/50 px-3 py-2 text-sm">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="num mt-0.5 font-medium">{value ?? "Not stated"}</p>
    </div>
  );
}
