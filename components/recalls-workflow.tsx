"use client";

import { ExternalLink, Loader2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { PoweredByPricemend } from "@/components/powered-by-pricemend";
import { ErrorPanel, Provenance, RiskBadge, WarningList } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { RECALL_DEMOS } from "@/lib/demo-scenarios";
import type { JsonObject, WorkflowResponse } from "@/lib/pricemend/types";
import {
  asArray,
  asObject,
  confidenceInfo,
  formatDate,
  get,
  num,
  str,
  text,
  toneForRisk,
} from "@/lib/pricemend/values";
import type { RecallsRequest } from "@/lib/validation";

type RecallsResponse = WorkflowResponse<{
  mode: "single" | "batch";
  resolvedStore: { id: string | null; name: string | null; country: string | null } | null;
  results: { label: string; item: JsonObject; check: JsonObject | null }[];
  primaryCheck: JsonObject | null;
  storeReturn: JsonObject | null;
  deadline: JsonObject | null;
}>;

interface RecallItemForm {
  label: string;
  title: string;
  upc: string;
  brand: string;
  model: string;
  lot: string;
  receipt_line: string;
}

const EMPTY_ITEM: RecallItemForm = {
  label: "",
  title: "",
  upc: "",
  brand: "",
  model: "",
  lot: "",
  receipt_line: "",
};

function emptyBatch(): RecallItemForm[] {
  return [
    { ...EMPTY_ITEM, label: "Item 1" },
    { ...EMPTY_ITEM, label: "Item 2" },
    { ...EMPTY_ITEM, label: "Item 3" },
  ];
}

function fromDemo(request: RecallsRequest): {
  mode: "single" | "batch";
  retailer: string;
  purchase_date: string;
  single: RecallItemForm;
  batch: RecallItemForm[];
} {
  const first = request.items[0];
  return {
    mode: request.mode,
    retailer: request.retailer ?? "",
    purchase_date: request.purchase_date ?? "",
    single: { ...EMPTY_ITEM, ...first, label: "" },
    batch:
      request.mode === "batch"
        ? request.items.map((item, index) => ({ ...EMPTY_ITEM, ...item, label: item.label ?? `Item ${index + 1}` }))
        : emptyBatch(),
  };
}

const TODAY = new Date().toISOString().slice(0, 10);

export function RecallsWorkflow() {
  const searchParams = useSearchParams();
  const [initial] = useState(() => {
    const demo = RECALL_DEMOS.find((item) => item.id === searchParams.get("demo"));
    return demo
      ? fromDemo(demo.request)
      : { mode: "single" as const, retailer: "", purchase_date: "", single: EMPTY_ITEM, batch: emptyBatch() };
  });

  const [mode, setMode] = useState<"single" | "batch">(initial.mode);
  const [retailer, setRetailer] = useState(initial.retailer);
  const [purchaseDate, setPurchaseDate] = useState(initial.purchase_date);
  const [single, setSingle] = useState<RecallItemForm>(initial.single);
  const [batch, setBatch] = useState<RecallItemForm[]>(initial.batch);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<RecallsResponse | null>(null);

  const applyDemo = useCallback((id: string) => {
    const demo = RECALL_DEMOS.find((item) => item.id === id);
    if (!demo) return;
    const state = fromDemo(demo.request);
    setMode(state.mode);
    setRetailer(state.retailer);
    setPurchaseDate(state.purchase_date);
    setSingle(state.single);
    setBatch(state.batch);
    setResponse(null);
    setError(null);
  }, []);

  function setSingleField(key: keyof RecallItemForm, value: string) {
    setSingle((current) => ({ ...current, [key]: value }));
  }

  function setBatchField(index: number, key: keyof RecallItemForm, value: string) {
    setBatch((current) => current.map((item, i) => (i === index ? { ...item, [key]: value } : item)));
  }

  function addBatchRow() {
    if (batch.length >= 5) return;
    setBatch((current) => [...current, { ...EMPTY_ITEM, label: `Item ${current.length + 1}` }]);
  }

  function cleanItem(item: RecallItemForm): JsonObject {
    const { label, ...fields } = item;
    void label;
    return Object.fromEntries(
      Object.entries(fields).filter(([, value]) => value.trim().length > 0),
    ) as JsonObject;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResponse(null);
    try {
      const items =
        mode === "single"
          ? [cleanItem(single)]
          : batch.map((item, index) => ({ label: item.label || `Item ${index + 1}`, ...cleanItem(item) }));

      const res = await fetch("/api/recalls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          ...(retailer.trim() ? { retailer: retailer.trim() } : {}),
          ...(purchaseDate ? { purchase_date: purchaseDate } : {}),
          items,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError([data.error, ...(data.details ?? [])].filter(Boolean).join(" · "));
        return;
      }
      setResponse(data as RecallsResponse);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[30px] font-medium tracking-tight">Monitor product recalls</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Screen items against CPSC, FDA and NHTSA recalls before buying, listing or reselling, and see your store return
          options if a match is found.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span>Examples</span>
        {RECALL_DEMOS.map((demo) => (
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
          <form onSubmit={submit} className="space-y-5">
            <div className="flex items-center gap-1 border-b border-border pb-3 text-sm">
              {(["single", "batch"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    setMode(option);
                    setResponse(null);
                  }}
                  className={
                    option === mode
                      ? "rounded-lg bg-secondary px-3 py-1.5 font-medium text-foreground ring-1 ring-border"
                      : "rounded-lg px-3 py-1.5 text-muted-foreground transition-colors duration-150 hover:text-foreground"
                  }
                >
                  {option === "single" ? "Single item" : "Batch list"}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="recall-retailer" className="mb-1.5 block">
                  Retailer
                </Label>
                <Input
                  id="recall-retailer"
                  value={retailer}
                  onChange={(event) => setRetailer(event.target.value)}
                  placeholder="e.g. Best Buy"
                  list="recall-retailers"
                />
                <datalist id="recall-retailers">
                  {["Best Buy", "Target", "Walmart", "Costco", "REI", "Nordstrom", "Apple Store", "noon"].map(
                    (name) => (
                      <option key={name} value={name} />
                    ),
                  )}
                </datalist>
              </div>
              <div>
                <Label htmlFor="recall-purchase-date" className="mb-1.5 block">
                  Purchase date
                </Label>
                <Input
                  id="recall-purchase-date"
                  type="date"
                  max={TODAY}
                  value={purchaseDate}
                  onChange={(event) => setPurchaseDate(event.target.value)}
                />
              </div>
            </div>

            {mode === "single" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="recall-title" className="mb-1.5 block">
                    Product title or receipt line
                  </Label>
                  <Input
                    id="recall-title"
                    value={single.title}
                    onChange={(event) => setSingleField("title", event.target.value)}
                    placeholder="e.g. CLAM OCH01 Rechargeable Hand Warmer"
                  />
                </div>
                <div>
                  <Label htmlFor="recall-upc" className="mb-1.5 block">
                    UPC, EAN or GTIN
                  </Label>
                  <Input
                    id="recall-upc"
                    value={single.upc}
                    onChange={(event) => setSingleField("upc", event.target.value)}
                    placeholder="Barcode digits"
                  />
                </div>
                <div>
                  <Label htmlFor="recall-brand" className="mb-1.5 block">
                    Brand
                  </Label>
                  <Input
                    id="recall-brand"
                    value={single.brand}
                    onChange={(event) => setSingleField("brand", event.target.value)}
                    placeholder="e.g. CLAM"
                  />
                </div>
                <div>
                  <Label htmlFor="recall-model" className="mb-1.5 block">
                    Model or part number
                  </Label>
                  <Input
                    id="recall-model"
                    value={single.model}
                    onChange={(event) => setSingleField("model", event.target.value)}
                    placeholder="e.g. OCH01"
                  />
                </div>
                <div>
                  <Label htmlFor="recall-lot" className="mb-1.5 block">
                    Lot or batch code
                  </Label>
                  <Input
                    id="recall-lot"
                    value={single.lot}
                    onChange={(event) => setSingleField("lot", event.target.value)}
                    placeholder="Optional"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {batch.map((item, index) => (
                  <div key={index} className="rounded-lg border border-border bg-background/50 p-4">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <Input
                        value={item.label}
                        onChange={(event) => setBatchField(index, "label", event.target.value)}
                        aria-label={`Item ${index + 1} label`}
                        className="h-8 max-w-56 font-medium"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setBatch((current) => current.filter((_, i) => i !== index))}
                        disabled={batch.length <= 1}
                        aria-label={`Remove item ${index + 1}`}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        Remove
                      </Button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-4">
                      <div className="sm:col-span-2">
                        <Label className="mb-1 block text-xs text-muted-foreground">Title</Label>
                        <Input
                          value={item.title}
                          onChange={(event) => setBatchField(index, "title", event.target.value)}
                          placeholder="Product name"
                          aria-label={`Item ${index + 1} title`}
                        />
                      </div>
                      <div>
                        <Label className="mb-1 block text-xs text-muted-foreground">Brand</Label>
                        <Input
                          value={item.brand}
                          onChange={(event) => setBatchField(index, "brand", event.target.value)}
                          placeholder="Brand"
                          aria-label={`Item ${index + 1} brand`}
                        />
                      </div>
                      <div>
                        <Label className="mb-1 block text-xs text-muted-foreground">Model or UPC</Label>
                        <Input
                          value={item.model}
                          onChange={(event) => setBatchField(index, "model", event.target.value)}
                          placeholder="Model or UPC"
                          aria-label={`Item ${index + 1} model`}
                        />
                      </div>
                    </div>
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={addBatchRow} disabled={batch.length >= 5}>
                  Add item
                </Button>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">
                {mode === "single"
                  ? "Provide a UPC, title, model, brand, lot or receipt line"
                  : `Screening ${batch.length} items · up to 5 per batch`}
              </p>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
                {loading ? "Checking" : "Check recalls"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error && <ErrorPanel message={error} />}
      {loading && <Skeleton className="h-64 w-full rounded-xl" />}
      {response && <RecallsResult response={response} />}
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

function RecallsResult({ response }: { response: RecallsResponse }) {
  const { mode, results, primaryCheck, storeReturn, deadline } = response.result;

  if (mode === "batch") {
    return (
      <div className="space-y-5">
        <WarningList warnings={response.warnings} />
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="flex items-baseline justify-between border-b border-border px-5 py-4">
            <h2 className="text-base font-medium">Batch results</h2>
            <span className="text-xs text-muted-foreground">{results.length} items screened</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-5 py-3 font-normal">Item</th>
                  <th className="px-5 py-3 font-normal">Verdict</th>
                  <th className="px-5 py-3 font-normal">Match</th>
                  <th className="px-5 py-3 font-normal">Recall</th>
                  <th className="px-5 py-3 font-normal">Store return</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {results.map((entry, index) => {
                  const check = asObject(entry.check);
                  const resale = asObject(check?.resale);
                  const verdict = str(resale?.verdict) ?? (check ? "no_recall_found" : null);
                  const recalled = asArray(check?.recalls)[0];
                  const store = asObject(check?.store_return);
                  return (
                    <tr key={index}>
                      <td className="px-5 py-3.5 font-medium">{entry.label}</td>
                      <td className="px-5 py-3.5">
                        <RiskBadge value={verdict} />
                      </td>
                      <td className="px-5 py-3.5 text-xs text-muted-foreground">{text(check?.best_match, "—")}</td>
                      <td className="max-w-xs px-5 py-3.5 text-xs text-muted-foreground">
                        {str(get(recalled, "title")) ?? "—"}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-muted-foreground">
                        {formatDate(get(store, "deadline")) ?? text(get(store, "verdict"), "—")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {results
          .filter((entry) => asArray(asObject(entry.check)?.recalls).length > 0)
          .map((entry, index) => {
            const check = asObject(entry.check);
            return (
              <div key={index} className="space-y-3">
                <h3 className="text-base font-medium">{entry.label}</h3>
                <RecallVerdict check={check} />
                {asArray(check?.recalls).map((record, recordIndex) => (
                  <RecallRecordCard key={recordIndex} record={record} />
                ))}
                <StoreReturnCard storeReturn={asObject(check?.store_return)} deadline={null} />
              </div>
            );
          })}

        {primaryCheck && <Provenance payload={primaryCheck} extra={coverageNote(primaryCheck)} />}
      </div>
    );
  }

  const resale = asObject(primaryCheck?.resale);
  const verdict = str(resale?.verdict) ?? (primaryCheck?.recalled === true ? "do_not_sell" : "no_recall_found");
  const tone = toneForRisk(verdict);
  const match = confidenceInfo(primaryCheck?.best_match);
  const recalls = asArray(primaryCheck?.recalls);

  return (
    <div className="space-y-5">
      <WarningList warnings={response.warnings} />
      <RecallVerdict check={primaryCheck} />

      {recalls.map((record, index) => (
        <RecallRecordCard key={index} record={record} />
      ))}

      <StoreReturnCard storeReturn={storeReturn} deadline={deadline} />

      {primaryCheck && <Provenance payload={primaryCheck} extra={coverageNote(primaryCheck)} />}
      {match && <p className="text-xs text-muted-foreground">Match strength: {match.label}</p>}
      <VerdictFooter tone={tone} />
    </div>
  );
}

function RecallVerdict({ check }: { check: JsonObject | null }) {
  const resale = asObject(check?.resale);
  const verdict = str(resale?.verdict) ?? (check?.recalled === true ? "do_not_sell" : "no_recall_found");
  const tone = toneForRisk(verdict);
  const why = str(resale?.why);
  const law = str(resale?.law);
  const recalled = asArray(check?.recalls);

  return (
    <div
      className={
        tone === "bad"
          ? "rounded-xl border border-border border-l-2 border-l-[var(--negative)] bg-card p-5"
          : tone === "warn"
            ? "rounded-xl border border-border border-l-2 border-l-[var(--caution)] bg-card p-5"
            : "rounded-xl border border-border border-l-2 border-l-[var(--signal)] bg-card p-5"
      }
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-lg font-medium tracking-tight">
          {verdict === "do_not_sell"
            ? "Active recall — do not buy or resell"
            : verdict === "verify"
              ? "Possible recall — verify the model"
              : "No recall found"}
        </h2>
        <RiskBadge value={verdict} />
      </div>
      {why && <p className="mt-2 max-w-3xl text-sm leading-relaxed text-foreground/90">{why}</p>}
      {law && (
        <a
          href={law}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1 text-xs text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
        >
          Resale law reference <ExternalLink className="size-3" strokeWidth={1.5} />
        </a>
      )}
      {recalled.length > 0 && (
        <p className="mt-3 text-xs text-muted-foreground">
          {recalled.length} matching {recalled.length === 1 ? "notice" : "notices"} from CPSC, FDA and NHTSA records
        </p>
      )}
    </div>
  );
}

function RecallRecordCard({ record }: { record: unknown }) {
  const item = asObject(record);
  if (!item) return null;
  const hazards = asArray(item.hazards);
  const remedies = asArray(item.remedies);
  const models = asArray(item.models);
  const firms = asArray(item.firms);
  const options = asArray(item.remedy_options);
  const soldAt = asArray(item.sold_at);
  const reasons = asArray(item.reasons);
  const matched = asObject(item.matched);

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-baseline gap-3 text-xs text-muted-foreground">
              <span>{text(item.source_name, text(item.source))}</span>
              {str(item.number) && <span>Notice {String(item.number)}</span>}
              {formatDate(item.recall_date) && <span>Recalled {formatDate(item.recall_date)}</span>}
            </div>
            <h3 className="mt-1.5 text-base font-medium">{text(item.title)}</h3>
          </div>
          {item.confidence && <RiskBadge value={String(item.confidence)} label={`Match: ${item.confidence}`} />}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Detail label="Product" value={text(item.product)} />
          <Detail label="Firms" value={firms.length ? firms.map((firm) => text(firm)).join(", ") : "Not stated"} />
          <Detail label="Models" value={models.length ? models.map((model) => text(model)).join(", ") : "Not stated"} />
          <Detail label="Units" value={text(item.units)} />
        </div>

        {hazards.length > 0 && (
          <div className="rounded-lg border border-border bg-background/50 p-4 text-sm leading-relaxed">
            <p className="font-medium">Hazard</p>
            <ul className="mt-1.5 list-disc space-y-1 text-muted-foreground">
              {hazards.map((hazard, index) => (
                <li key={index}>{text(hazard)}</li>
              ))}
            </ul>
          </div>
        )}

        {remedies.length > 0 && (
          <div className="rounded-lg border border-border bg-secondary/40 p-4 text-sm leading-relaxed">
            <p className="font-medium">Remedy</p>
            {options.length > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">{options.map((option) => text(option)).join(" · ")}</p>
            )}
            {remedies.map((remedy, index) => (
              <p key={index} className="mt-2 text-xs text-foreground/90">
                {text(remedy)}
              </p>
            ))}
          </div>
        )}

        {str(item.consumer_contact) && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            <span className="text-foreground">Consumer contact: </span>
            {str(item.consumer_contact)}
          </p>
        )}
        {soldAt.length > 0 && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            <span className="text-foreground">Sold at: </span>
            {soldAt.map((line) => text(line)).join(" ")}
          </p>
        )}
        {(reasons.length > 0 || (matched && Object.keys(matched).length > 0)) && (
          <p className="text-xs text-muted-foreground">
            <span className="text-foreground">Matched on: </span>
            {reasons.length > 0
              ? reasons.map((reason) => text(reason)).join("; ")
              : matched
                ? Object.keys(matched).join(", ")
                : "—"}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
          {str(item.url) && (
            <a
              href={str(item.url)!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-foreground/80 underline decoration-border underline-offset-4 hover:text-foreground"
            >
              Official recall notice <ExternalLink className="size-3" strokeWidth={1.5} />
            </a>
          )}
          {str(item.page) && (
            <a
              href={str(item.page)!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 underline decoration-border underline-offset-4 hover:text-foreground"
            >
              Pricemend record <ExternalLink className="size-3" strokeWidth={1.5} />
            </a>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function StoreReturnCard({ storeReturn, deadline }: { storeReturn: JsonObject | null; deadline: JsonObject | null }) {
  if (!storeReturn && !deadline) return null;
  const effectiveDeadline = str(get(deadline, "deadline")) ?? str(storeReturn?.deadline) ?? null;
  const daysLeft = num(get(deadline, "days_left")) ?? num(storeReturn?.days_left);
  const window = asObject(storeReturn?.window);
  const confidence = str(get(deadline, "confidence")) ?? str(get(window, "confidence"));

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h3 className="text-base font-medium">Store return option</h3>
          {storeReturn?.verdict && <RiskBadge value={String(storeReturn.verdict)} />}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Detail label="Retailer" value={text(storeReturn?.name)} />
          <Detail label="Last day to return" value={formatDate(effectiveDeadline)} />
          <Detail
            label="Days left"
            value={daysLeft !== null ? `${daysLeft} days` : "Not stated"}
          />
        </div>
        {str(window?.quote) && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            <span className="text-foreground">Policy quoted: </span>“{str(window?.quote)}”
          </p>
        )}
        {str(deadline?.action) && <p className="text-sm text-foreground/90">{str(deadline?.action)}</p>}
        <Provenance
          payload={deadline ?? storeReturn}
          confidence={confidence}
          reviewed={str(get(window, "read_on"))}
        />
      </CardContent>
    </Card>
  );
}

function coverageNote(check: JsonObject): string | undefined {
  return str(get(asObject(check.coverage), "not_covered")) ?? undefined;
}

function VerdictFooter({ tone }: { tone: string }) {
  if (tone === "bad") {
    return (
      <p className="text-xs text-muted-foreground">
        Stop use and follow the official recall remedy. Recalled consumer products cannot lawfully be resold.
      </p>
    );
  }
  if (tone === "warn") {
    return (
      <p className="text-xs text-muted-foreground">
        Check the model, lot or date code on the item against the recall notice before selling or using it.
      </p>
    );
  }
  return (
    <p className="text-xs text-muted-foreground">
      No match in the checked CPSC, FDA and NHTSA records. Recall coverage has limits listed above.
    </p>
  );
}

function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-lg border border-border bg-background/50 px-3 py-2 text-sm">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 leading-relaxed">{value ?? "Not stated"}</p>
    </div>
  );
}
