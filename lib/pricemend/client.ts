import "server-only";

import type { JsonObject, JsonValue, McpActivity, McpToolDefinition, PricemendStatus } from "./types";

const DEFAULT_ENDPOINT = "https://pricemend.com/mcp";
const PROTOCOL_VERSION = "2025-06-18";
const REQUEST_TIMEOUT_MS = 25_000;

export class PricemendError extends Error {
  constructor(
    message: string,
    public readonly tool?: string,
    public readonly payload?: JsonValue,
  ) {
    super(message);
    this.name = "PricemendError";
  }
}

interface JsonRpcResponse {
  jsonrpc?: string;
  id?: number | string;
  result?: JsonValue;
  error?: { code?: number; message?: string; data?: JsonValue };
}

function parseSseOrJson(body: string, expectedId: number): JsonRpcResponse | undefined {
  const trimmed = body.trim();
  if (trimmed.startsWith("{")) {
    return JSON.parse(trimmed) as JsonRpcResponse;
  }
  for (const line of body.split(/\r?\n/)) {
    if (!line.startsWith("data:")) continue;
    const payload = line.slice(5).trim();
    if (!payload || payload === "[DONE]") continue;
    try {
      const parsed = JSON.parse(payload) as JsonRpcResponse;
      if (parsed.id === expectedId) return parsed;
    } catch {
      // Ignore non-JSON SSE lines such as comments or pings.
    }
  }
  return undefined;
}

function extractText(result: JsonValue | undefined): JsonValue | null {
  if (!result || typeof result !== "object" || Array.isArray(result)) return null;
  const content = (result as JsonObject).content;
  if (!Array.isArray(content)) return null;
  const parts = content
    .filter((item): item is JsonObject => !!item && typeof item === "object" && !Array.isArray(item))
    .map((item) => item.text)
    .filter((text): text is string => typeof text === "string");
  if (parts.length === 0) return null;
  const joined = parts.join("\n");
  try {
    return JSON.parse(joined) as JsonValue;
  } catch {
    return joined;
  }
}

/**
 * Server-side client for Pricemend's remote MCP server (streamable HTTP).
 * Every call is traced so the UI can show which checks were actually performed.
 */
export class PricemendClient {
  readonly activity: McpActivity[] = [];
  private requestId = 0;
  private sessionId: string | undefined;
  private initialized = false;
  private readonly endpoint: string;
  private readonly apiKey: string | undefined;

  constructor(options: { endpoint?: string; apiKey?: string } = {}) {
    this.endpoint = options.endpoint ?? process.env.PRICEMEND_MCP_URL ?? DEFAULT_ENDPOINT;
    this.apiKey = options.apiKey ?? process.env.PRICEMEND_API_KEY;
  }

  get authenticated(): boolean {
    return Boolean(this.apiKey);
  }

  private async rpc(method: string, params: Record<string, unknown> = {}): Promise<JsonValue | undefined> {
    let lastError: unknown;
    // All Pricemend tools are read-only, so retrying a transient transport failure is safe.
    for (let attempt = 0; attempt < 2; attempt++) {
      const id = ++this.requestId;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      };
      if (this.apiKey) headers.Authorization = `Bearer ${this.apiKey}`;
      if (this.sessionId) headers["Mcp-Session-Id"] = this.sessionId;

      try {
        const response = await fetch(this.endpoint, {
          method: "POST",
          headers,
          body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
          cache: "no-store",
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });

        const session = response.headers.get("mcp-session-id");
        if (session) this.sessionId = session;

        const body = await response.text();
        if (!response.ok) {
          const error = new PricemendError(
            `Pricemend MCP returned HTTP ${response.status}${body ? `: ${body.slice(0, 240)}` : ""}`,
          );
          if (response.status < 500 && response.status !== 429) throw error;
          lastError = error;
          continue;
        }

        const message = parseSseOrJson(body, id);
        if (!message) {
          lastError = new PricemendError(`Pricemend MCP sent no response for ${method}`);
          continue;
        }
        if (message.error) {
          throw new PricemendError(message.error.message ?? `MCP error ${message.error.code ?? ""}`, method, message.error);
        }
        return message.result;
      } catch (caught) {
        if (caught instanceof PricemendError && !caught.message.includes("HTTP 5") && !caught.message.includes("HTTP 429")) {
          throw caught;
        }
        lastError = caught;
      }
    }
    throw lastError;
  }

  async initialize(): Promise<JsonObject> {
    if (this.initialized) return {};
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      const started = Date.now();
      try {
        const result = await this.rpc("initialize", {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: {},
          clientInfo: { name: "sastascout", version: "1.0.0" },
        });
        this.initialized = true;
        return (result && typeof result === "object" && !Array.isArray(result) ? result : {}) as JsonObject;
      } catch (caught) {
        lastError = caught;
        this.activity.push({
          tool: "initialize",
          args: { attempt: attempt + 1 },
          durationMs: Date.now() - started,
          ok: false,
          error: caught instanceof Error ? caught.message : String(caught),
          response: null,
        });
      }
    }
    throw lastError;
  }

  async listTools(): Promise<McpToolDefinition[]> {
    if (!this.initialized) await this.initialize();
    const result = await this.rpc("tools/list");
    if (!result || typeof result !== "object" || !Array.isArray((result as JsonObject).tools)) return [];
    return (result as JsonObject).tools as unknown as McpToolDefinition[];
  }

  async callTool<T extends JsonValue = JsonValue>(
    name: string,
    args: Record<string, unknown> = {},
  ): Promise<T> {
    if (!this.initialized) await this.initialize();
    const started = Date.now();
    let parsed: JsonValue | null = null;
    let ok = false;
    let error: string | undefined;

    try {
      const result = await this.rpc("tools/call", { name, arguments: args });
      parsed = extractText(result);
      const isError =
        !!result && typeof result === "object" && !Array.isArray(result) && (result as JsonObject).isError === true;

      if (isError) {
        const detail =
          parsed && typeof parsed === "object" && !Array.isArray(parsed) && typeof (parsed as JsonObject).error === "string"
            ? ((parsed as JsonObject).error as string)
            : typeof parsed === "string"
              ? parsed
              : `Pricemend tool ${name} reported an error`;
        throw new PricemendError(detail, name, parsed);
      }
      ok = true;
      return parsed as T;
    } catch (caught) {
      error = caught instanceof Error ? caught.message : String(caught);
      throw caught;
    } finally {
      this.activity.push({
        tool: name,
        args,
        durationMs: Date.now() - started,
        ok,
        error,
        response: parsed,
      });
    }
  }

  /** Non-fatal tool call: records the attempt and returns null on tool-level errors. */
  async callToolSoft(name: string, args: Record<string, unknown> = {}): Promise<JsonObject | null> {
    try {
      const value = await this.callTool(name, args);
      return value && typeof value === "object" && !Array.isArray(value) ? (value as JsonObject) : null;
    } catch {
      return null;
    }
  }

  async getStatus(): Promise<PricemendStatus> {
    const checkedAt = new Date().toISOString();
    try {
      const init = await this.initialize();
      const tools = await this.listTools();
      const coverage = await this.callToolSoft("coverage");
      const serverInfo =
        init.serverInfo && typeof init.serverInfo === "object" && !Array.isArray(init.serverInfo)
          ? (init.serverInfo as { name?: string; version?: string })
          : undefined;
      const protocolVersion = typeof init.protocolVersion === "string" ? init.protocolVersion : undefined;
      return {
        connected: true,
        authenticated: this.authenticated,
        endpoint: this.endpoint,
        protocolVersion,
        serverInfo,
        toolCount: tools.length,
        tools: tools.map((t) => t.name).sort(),
        coverage: coverage ?? undefined,
        checkedAt,
      };
    } catch (caught) {
      return {
        connected: false,
        authenticated: this.authenticated,
        endpoint: this.endpoint,
        toolCount: 0,
        tools: [],
        error: caught instanceof Error ? caught.message : String(caught),
        checkedAt,
      };
    }
  }
}

export function createPricemendClient(): PricemendClient {
  return new PricemendClient();
}
