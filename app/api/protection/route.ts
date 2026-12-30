import { NextResponse } from "next/server";

import { createPricemendClient } from "@/lib/pricemend/client";
import { handleWorkflowError, readJson } from "@/lib/pricemend/http";
import { StoreResolver } from "@/lib/pricemend/resolve";
import type { JsonObject, WorkflowResponse } from "@/lib/pricemend/types";
import { asArray, get, str } from "@/lib/pricemend/values";
import { protectionRequestSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const input = protectionRequestSchema.parse(await readJson(request));
    const client = createPricemendClient();
    await client.initialize();
    const resolver = new StoreResolver(client);
    const warnings: string[] = [];

    const store = input.retailer ? await resolver.resolve(input.retailer, input.country?.toUpperCase()) : null;
    if (input.retailer && !store?.id) {
      warnings.push(`Pricemend could not resolve "${input.retailer}" to a known retailer.`);
    }

    const item: Record<string, unknown> = {
      condition: input.condition,
      quantity: 1,
    };
    if (input.description) item.description = input.description;
    if (input.price !== undefined) item.price = input.price;
    if (input.product_url) item.product_url = input.product_url;
    if (store?.id) item.retailer_id = store.id;
    if (input.final_sale) item.final_sale = true;

    const guardrail = await client.callTool<JsonObject>("checkout_guardrail", {
      items: [item],
      ...(store?.id ? { retailer_id: store.id } : {}),
      ...(input.country ? { country: input.country.toUpperCase() } : {}),
      channel: input.channel,
      member: input.member,
    });

    const itemRetailerId =
      str(get(asArray(get(guardrail, "items"))[0], "retailer_id")) ?? store?.id ?? null;

    let retailerPolicy: JsonObject | null = null;
    if (itemRetailerId) {
      retailerPolicy = await client.callToolSoft("store_policy", { store: itemRetailerId });
      if (!retailerPolicy) warnings.push(`Retailer policy details were unavailable for ${itemRetailerId}.`);
    } else {
      warnings.push("Retailer could not be identified, so retailer-specific restrictions were not checked.");
    }

    let recall: JsonObject | null = null;
    if (input.check_recall && (input.description || input.brand || input.model || input.upc)) {
      const recallArgs: Record<string, unknown> = {};
      if (input.description) recallArgs.title = input.description;
      if (input.brand) recallArgs.brand = input.brand;
      if (input.model) recallArgs.model = input.model;
      if (input.upc) recallArgs.upc = input.upc;
      if (itemRetailerId) recallArgs.retailer_id = itemRetailerId;
      recall = await client.callToolSoft("check_recall", recallArgs);
    }

    const payload: WorkflowResponse<{
      guardrail: JsonObject;
      retailerPolicy: JsonObject | null;
      recall: JsonObject | null;
      retailerId: string | null;
    }> = {
      workflow: "protection",
      result: { guardrail, retailerPolicy, recall, retailerId: itemRetailerId },
      activity: client.activity,
      warnings,
      generatedAt: new Date().toISOString(),
    };

    return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleWorkflowError(error);
  }
}
