import { NextResponse } from "next/server";

import { createPricemendClient } from "@/lib/pricemend/client";
import { badRequest, handleWorkflowError } from "@/lib/pricemend/http";
import { statusQuerySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const parsed = statusQuerySchema.safeParse({
      q: url.searchParams.get("q") ?? "",
      country: url.searchParams.get("country") ?? undefined,
    });
    if (!parsed.success) return badRequest(parsed.error);

    const client = createPricemendClient();
    const response = await client.callTool("find_store", {
      query: parsed.data.q,
      ...(parsed.data.country ? { country: parsed.data.country } : {}),
    });
    return NextResponse.json(
      { data: response, activity: client.activity },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return handleWorkflowError(error);
  }
}
