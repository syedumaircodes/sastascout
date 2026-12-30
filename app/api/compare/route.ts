import { NextResponse } from "next/server";

import { createPricemendClient } from "@/lib/pricemend/client";
import { handleWorkflowError, readJson } from "@/lib/pricemend/http";
import { StoreResolver } from "@/lib/pricemend/resolve";
import type { JsonObject, WorkflowResponse } from "@/lib/pricemend/types";
import { asArray, get, str } from "@/lib/pricemend/values";
import { compareRequestSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const input = compareRequestSchema.parse(await readJson(request));
    const client = createPricemendClient();
    await client.initialize();
    const resolver = new StoreResolver(client);
    const warnings: string[] = [];

    const resolvedByName = new Map<string, Awaited<ReturnType<StoreResolver["resolve"]>>>();
    for (const offer of input.offers) {
      if (!resolvedByName.has(offer.retailer)) {
        const store = await resolver.resolve(offer.retailer);
        if (!store.id) warnings.push(`Pricemend could not resolve "${offer.retailer}" to a known retailer.`);
        resolvedByName.set(offer.retailer, store);
      }
    }

    const offers = input.offers.map((offer) => ({
      retailer_id: resolvedByName.get(offer.retailer)?.id ?? offer.retailer,
      ...(offer.price !== undefined ? { price: offer.price } : {}),
      ...(offer.shipping !== undefined ? { shipping: offer.shipping } : {}),
      ...(offer.restocking_fee !== undefined ? { restocking_fee: offer.restocking_fee } : {}),
      ...(offer.currency ? { currency: offer.currency } : {}),
      ...(offer.product_url ? { product_url: offer.product_url } : {}),
    }));

    const comparison = await client.callTool<JsonObject>("compare_offers", {
      offers,
      return_probability: input.return_probability,
      ...(input.assumed_return_shipping !== undefined && input.assumed_return_shipping !== null
        ? { assumed_return_shipping: input.assumed_return_shipping }
        : {}),
    });

    for (const unpriced of asArray(get(comparison, "unpriced"))) {
      const why = str(get(unpriced, "why"));
      if (why) warnings.push(why);
    }

    const recommendedId =
      str(get(comparison, "best_after_return_risk")) ?? str(get(comparison, "cheapest_upfront"));

    let policy: JsonObject | null = null;
    let score: JsonObject | null = null;
    if (recommendedId) {
      policy = await client.callToolSoft("store_policy", { store: recommendedId });
      score = await client.callToolSoft("merchant_score", { retailer_id: recommendedId });
    }

    const payload: WorkflowResponse<{
      comparison: JsonObject;
      recommendedId: string | null;
      recommendedPolicy: JsonObject | null;
      recommendedScore: JsonObject | null;
      resolved: Record<string, { id: string | null; name: string | null; country: string | null }>;
    }> = {
      workflow: "compare",
      result: {
        comparison,
        recommendedId,
        recommendedPolicy: policy,
        recommendedScore: score,
        resolved: Object.fromEntries(
          [...resolvedByName.entries()].map(([query, store]) => [
            query,
            { id: store.id, name: store.name, country: store.country },
          ]),
        ),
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
