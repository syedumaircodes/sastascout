import { NextResponse } from "next/server";

import { createPricemendClient } from "@/lib/pricemend/client";
import { handleWorkflowError, readJson } from "@/lib/pricemend/http";
import { StoreResolver } from "@/lib/pricemend/resolve";
import type { JsonObject, WorkflowResponse } from "@/lib/pricemend/types";
import { get, str } from "@/lib/pricemend/values";
import { returnsRequestSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const input = returnsRequestSchema.parse(await readJson(request));
    const client = createPricemendClient();
    await client.initialize();
    const resolver = new StoreResolver(client);
    const warnings: string[] = [];

    const store = await resolver.resolve(input.retailer);
    if (!store.id) {
      return NextResponse.json(
        {
          workflow: "returns",
          result: {
            resolvedStore: {
              query: store.query,
              id: store.id,
              name: store.name,
              country: store.country,
            },
            policy: null,
            deadline: null,
            eligibility: null,
            priceAdjustment: null,
            statutoryRights: null,
            returnPlan: null,
          },
          activity: client.activity,
          warnings: [
            `Pricemend does not cover a retailer called "${input.retailer}". Try one of the supported retailers in the picker.`,
          ],
          generatedAt: new Date().toISOString(),
        } satisfies WorkflowResponse,
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    await client.initialize();
    const [policy, deadline, eligibility, priceAdjustment] = await Promise.all([
      client.callToolSoft("store_policy", { store: store.id }),
      client.callToolSoft("return_deadline", {
        store: store.id,
        purchased: input.purchase_date,
        channel: input.channel,
        member: input.member,
      }),
      client.callToolSoft("eligibility", {
        store: store.id,
        purchase_date: input.purchase_date,
        channel: input.channel,
        ...(input.member_tier ? { member_tier: input.member_tier } : {}),
        ...(input.condition ? { condition: input.condition } : {}),
      }),
      client.callToolSoft("price_adjustment_rules", { store: store.id }),
    ]);

    if (!policy) warnings.push("Retailer policy details were unavailable.");
    if (!deadline) warnings.push("Return deadline calculation was unavailable.");
    if (!eligibility) warnings.push("Eligibility assessment was unavailable.");

    const country =
      str(get(policy, "country")) ?? str(get(deadline, "country")) ?? store.country ?? null;
    let statutoryRights: JsonObject | null = null;
    if (input.include_statutory && country) {
      statutoryRights = await client.callToolSoft("statutory_rights", { country });
    }

    let returnPlan: JsonObject | null = null;
    if (input.prepare_return) {
      returnPlan = await client.callToolSoft("start_return", {
        retailer_id: store.id,
        purchase_date: input.purchase_date,
        channel: input.channel,
        member: input.member,
        ...(input.price_paid !== undefined ? { price_paid: input.price_paid } : {}),
        ...(input.condition ? { opened: input.condition !== "unopened" } : {}),
      });
    }

    const payload: WorkflowResponse<{
      resolvedStore: { query: string; id: string | null; name: string | null; country: string | null };
      policy: JsonObject | null;
      deadline: JsonObject | null;
      eligibility: JsonObject | null;
      priceAdjustment: JsonObject | null;
      statutoryRights: JsonObject | null;
      returnPlan: JsonObject | null;
    }> = {
      workflow: "returns",
      result: {
        resolvedStore: {
          query: store.query,
          id: store.id,
          name: store.name,
          country: store.country,
        },
        policy,
        deadline,
        eligibility,
        priceAdjustment,
        statutoryRights,
        returnPlan,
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
