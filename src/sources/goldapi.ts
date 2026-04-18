import type { GoldQuote, GoldSource } from "./types.js";

/**
 * goldapi.io — requires a free API key set via `GOLDAPI_KEY` env var.
 * Free tier gives 100 requests/day; at a 5-minute polling interval this
 * source alone would hit the ceiling in ~8 hours, so treat it as the
 * tiebreaker alongside yahoo+stooq rather than the primary source.
 */
export const goldApiSource: GoldSource = {
  name: "goldapi-io",
  async fetchQuote(): Promise<GoldQuote> {
    const key = process.env.GOLDAPI_KEY;
    if (!key) throw new Error("goldapi: GOLDAPI_KEY not set");
    const res = await fetch("https://www.goldapi.io/api/XAU/USD", {
      headers: { "x-access-token": key, "Content-Type": "application/json" },
    });
    if (!res.ok) throw new Error(`goldapi: HTTP ${res.status}`);
    const data: any = await res.json();
    const price = data?.price;
    if (typeof price !== "number" || !Number.isFinite(price)) {
      throw new Error("goldapi: missing price");
    }
    const tsSec = typeof data?.timestamp === "number" ? data.timestamp : Math.floor(Date.now() / 1000);
    return {
      source: "goldapi-io",
      price_usd_per_troy_ounce: price,
      timestamp: new Date(tsSec * 1000).toISOString(),
    };
  },
};
