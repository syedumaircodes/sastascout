import { NextResponse } from "next/server";

import { createPricemendClient } from "@/lib/pricemend/client";

export const dynamic = "force-dynamic";

export async function GET() {
  const client = createPricemendClient();
  const status = await client.getStatus();
  return NextResponse.json(status, {
    headers: { "Cache-Control": "no-store" },
  });
}
