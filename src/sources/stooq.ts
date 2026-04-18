import type { GoldQuote, GoldSource } from "./types.js";

/**
 * Stooq.com CSV feed for XAUUSD. No API key required. Returns a single row
 * with columns: Symbol,Date,Time,Open,High,Low,Close,Volume.
 * We use the `Close` column as the current spot-like price.
 */
export const stooqGoldSource: GoldSource = {
  name: "stooq-xauusd",
  async fetchQuote(): Promise<GoldQuote> {
    const url = "https://stooq.com/q/l/?s=xauusd&f=sd2t2ohlcv&h&e=csv";
    const res = await fetch(url, {
      headers: { "User-Agent": "speaq-gold-feed/1.0 (+https://thespeaq.com)" },
    });
    if (!res.ok) throw new Error(`stooq: HTTP ${res.status}`);
    const text = await res.text();
    const lines = text.trim().split("\n");
    if (lines.length < 2) throw new Error("stooq: unexpected csv shape");
    const cols = lines[1].split(",");
    // s,d,t,o,h,l,c,v — close is index 6
    const date = cols[1];
    const time = cols[2];
    const close = Number(cols[6]);
    if (!Number.isFinite(close) || close <= 0) {
      throw new Error(`stooq: invalid close "${cols[6]}"`);
    }
    const tsIso = date && time && date !== "N/D"
      ? new Date(`${date}T${time}Z`).toISOString()
      : new Date().toISOString();
    return {
      source: "stooq-xauusd",
      price_usd_per_troy_ounce: close,
      timestamp: tsIso,
    };
  },
};
