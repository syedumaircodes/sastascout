import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { PricemendError } from "./client";
import { validationIssues } from "@/lib/validation";

export function badRequest(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "Invalid request", details: validationIssues(error) }, { status: 400 });
  }
  const message = error instanceof Error ? error.message : String(error);
  return NextResponse.json({ error: message }, { status: 400 });
}

export function handleWorkflowError(error: unknown): NextResponse {
  if (error instanceof ZodError) return badRequest(error);
  if (error instanceof PricemendError) {
    return NextResponse.json({ error: `Pricemend MCP: ${error.message}` }, { status: 502 });
  }
  const message = error instanceof Error ? error.message : String(error);
  return NextResponse.json({ error: `Unable to complete this check: ${message}` }, { status: 500 });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new Error("Request body must be valid JSON");
  }
}
