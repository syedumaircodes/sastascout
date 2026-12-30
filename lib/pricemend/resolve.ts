import type { PricemendClient } from "./client";
import { asArray, asObject, str } from "./values";

export interface ResolvedStore {
  query: string;
  id: string | null;
  name: string | null;
  country: string | null;
  matches: { id: string; name: string; country: string | null }[];
}

/** Res retailer names via the live find_store tool, caching resolutions within a single request. */
export class StoreResolver {
  private cache = new Map<string, ResolvedStore>();

  constructor(private client: PricemendClient) {}

  async resolve(query: string, country?: string): Promise<ResolvedStore> {
    const key = `${query.toLowerCase()}|${country ?? ""}`;
    const cached = this.cache.get(key);
    if (cached) return cached;

    const response = await this.client.callToolSoft("find_store", country ? { query, country } : { query });
    const matches = asArray(response?.matches)
      .map((item) => {
        const object = asObject(item);
        const id = str(object?.id);
        const name = str(object?.name);
        return id && name ? { id, name, country: str(object?.country) } : null;
      })
      .filter((item): item is { id: string; name: string; country: string | null } => item !== null);

    const lower = query.trim().toLowerCase();
    const best =
      matches.find((m) => m.id.toLowerCase() === lower) ??
      matches.find((m) => m.name.toLowerCase() === lower) ??
      matches.find((m) => m.name.toLowerCase().startsWith(lower)) ??
      matches[0] ??
      null;

    const resolved: ResolvedStore = {
      query,
      id: best?.id ?? null,
      name: best?.name ?? null,
      country: best?.country ?? null,
      matches,
    };
    this.cache.set(key, resolved);
    return resolved;
  }
}
