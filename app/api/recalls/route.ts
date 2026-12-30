import { NextResponse } from "next/server";

import { createPricemendClient } from "@/lib/pricemend/client";
import { handleWorkflowError, readJson } from "@/lib/pricemend/http";
import { StoreResolver } from "@/lib/pricemend/resolve";
import type { JsonObject, WorkflowResponse } from "@/lib/pricemend/types";
import { asObject } from "@/lib/pricemend/values";
import { recallsRequestSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const input = recallsRequestSchema.parse(await readJson(request));
    const client = createPricemendClient();
    await client.initialize();
    const resolver = new StoreResolver(client);
    const warnings: string[] = [];

    const store = input.retailer ? await resolver.resolve(input.retailer) : null;
    if (input.retailer && !store?.id) {
      warnings.push(`Pricemend could not resolve "${input.retailer}" to a known retailer.`);
    }

    const results: {
      label: string;
      item: JsonObject;
      check: JsonObject | null;
    }[] = [];

    for (const [index, item] of input.items.entries()) {
      const { label, ...identifiers } = item;
      const args: Record<string, unknown> = { ...identifiers };
      if (store?.id) args.retailer_id = store.id;
      if (input.purchase_date) args.purchase_date = input.purchase_date;

      const check = await client.callToolSoft("check_recall", args);
      if (!check) warnings.push(`Recall check failed for item ${index + 1}.`);

      const firstIdentifier = item.title || item.upc || item.model || item.brand || item.receipt_line || item.lot;
      results.push({
        label: label ?? firstIdentifier ?? `Item ${index + 1}`,
        item: identifiers,
        check,
      });
    }

    let deadline: JsonObject | null = null;
    if (input.mode === "single" && store?.id && input.purchase_date) {
      deadline = await client.callToolSoft("return_deadline", {
        store: store.id,
        purchased: input.purchase_date,
      });
    }

    const primaryCheck = results[0]?.check ?? null;
    const storeReturn = asObject(primaryCheck?.store_return);

    const payload: WorkflowResponse<{
      mode: "single" | "batch";
      resolvedStore: { id: string | null; name: string | null; country: string | null } | null;
      results: typeof results;
      primaryCheck: JsonObject | null;
      storeReturn: JsonObject | null;
      deadline: JsonObject | null;
    }> = {
      workflow: "recalls",
      result: {
        mode: input.mode,
        resolvedStore: store?.id
          ? { id: store.id, name: store.name, country: store.country }
          : null,
        results,
        primaryCheck,
        storeReturn,
        deadline,
      },
      activity: client.activity,
      warnings,
      generatedAt: new Date().toISOString(),
    };

    return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleWorkflowError(error);
  }
}
