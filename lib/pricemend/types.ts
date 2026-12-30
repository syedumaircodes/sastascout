export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

/** A single tool invocation recorded for the "Powered by Pricemend" activity trail. */
export interface McpActivity {
  tool: string;
  args: Record<string, unknown>;
  durationMs: number;
  ok: boolean;
  error?: string;
  /** The parsed JSON text content returned by the tool, or null when absent/unparseable. */
  response: JsonValue | null;
}

export interface McpToolDefinition {
  name: string;
  description?: string;
  inputSchema?: JsonObject;
}

export interface PricemendStatus {
  connected: boolean;
  authenticated: boolean;
  endpoint: string;
  protocolVersion?: string;
  serverInfo?: { name?: string; version?: string };
  toolCount: number;
  tools: string[];
  coverage?: JsonObject;
  error?: string;
  checkedAt: string;
}

export interface WorkflowResponse<T = JsonObject> {
  workflow: "compare" | "protection" | "returns" | "recalls";
  /** The normalized view consumed by the UI; always derived from live tool output. */
  result: T;
  /** Every MCP call made while serving this request, in order. */
  activity: McpActivity[];
  /** Non-fatal issues (unresolved store, tool error, missing fields) surfaced to the user. */
  warnings: string[];
  generatedAt: string;
}
