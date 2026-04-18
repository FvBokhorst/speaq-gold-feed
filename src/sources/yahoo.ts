import type { GoldQuote, GoldSource } from "./types.js";

/**
 * Yahoo Finance continuous gold-futures contract GC=F. It is a front-month
 * futures price rather than LBMA spot, but it tracks spot within a few
 * dollars and requires no API key. The v8 chart endpoint returns the most
 * recent close in `meta.regularMarketPrice`.
 */
export const yahooGoldSource: GoldSource = {
  name: "yahoo-gcf",
  async fetchQuote(): Promise<GoldQuote> {
    const url = "https://query1.finance.yahoo.com/v8/finance/chart/GC=F?interval=1m&range=1d";
    const res = await fetch(url, {
      headers: { "User-Agent": "speaq-gold-feed/1.0 (+https://thespeaq.com)" },
    });
    if (!res.ok) throw new Error(`yahoo: HTTP ${res.status}`);
    const data: any = await res.json();
    const meta = data?.chart?.result?.[0]?.meta;
    const price = meta?.regularMarketPrice;
    if (typeof price !== "number" || !Number.isFinite(price)) {
      throw new Error("yahoo: missing regularMarketPrice");
    }
    const tsSec = meta?.regularMarketTime ?? Math.floor(Date.now() / 1000);
    return {
      source: "yahoo-gcf",
      price_usd_per_troy_ounce: price,
      timestamp: new Date(tsSec * 1000).toISOString(),
    };
  },
};
