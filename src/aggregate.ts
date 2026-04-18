import type { GoldQuote, GoldSource } from "./sources/types.js";
import { usdPerOunceToUsdPerGram } from "./sources/types.js";

export type AggregatedPrice = {
  price_usd_per_gram: number;
  price_usd_per_troy_ounce: number;
  timestamp: string;
  sources_used: string[];
  sources_failed: string[];
  quotes: GoldQuote[];
  method: "median" | "single";
};

/**
 * Poll every source in parallel, drop failures, drop outliers >5% from the
 * median, then return the median of whatever survives. Requires at least
 * one successful quote — if all sources fail the aggregator throws and the
 * HTTP handler will surface a 503.
 */
export async function aggregate(sources: GoldSource[]): Promise<AggregatedPrice> {
  const results = await Promise.allSettled(sources.map((s) => s.fetchQuote()));

  const quotes: GoldQuote[] = [];
  const failed: string[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") quotes.push(r.value);
    else failed.push(sources[i].name);
  });
  if (quotes.length === 0) {
    throw new Error(`all sources failed: ${failed.join(", ")}`);
  }

  const sorted = [...quotes].sort(
    (a, b) => a.price_usd_per_troy_ounce - b.price_usd_per_troy_ounce
  );
  const median = sorted.length % 2 === 1
    ? sorted[(sorted.length - 1) / 2].price_usd_per_troy_ounce
    : (sorted[sorted.length / 2 - 1].price_usd_per_troy_ounce
        + sorted[sorted.length / 2].price_usd_per_troy_ounce) / 2;

  const tolerance = 0.05;
  const accepted = quotes.filter(
    (q) => Math.abs(q.price_usd_per_troy_ounce - median) / median <= tolerance
  );
  const rejected = quotes.filter(
    (q) => Math.abs(q.price_usd_per_troy_ounce - median) / median > tolerance
  );
  rejected.forEach((q) => failed.push(`${q.source}(outlier)`));

  const finalQuotes = accepted.length > 0 ? accepted : quotes;
  const finalSorted = [...finalQuotes].sort(
    (a, b) => a.price_usd_per_troy_ounce - b.price_usd_per_troy_ounce
  );
  const finalMedian = finalSorted.length % 2 === 1
    ? finalSorted[(finalSorted.length - 1) / 2].price_usd_per_troy_ounce
    : (finalSorted[finalSorted.length / 2 - 1].price_usd_per_troy_ounce
        + finalSorted[finalSorted.length / 2].price_usd_per_troy_ounce) / 2;

  return {
    price_usd_per_troy_ounce: round(finalMedian, 2),
    price_usd_per_gram: round(usdPerOunceToUsdPerGram(finalMedian), 4),
    timestamp: new Date().toISOString(),
    sources_used: finalQuotes.map((q) => q.source),
    sources_failed: failed,
    quotes: finalQuotes,
    method: finalQuotes.length === 1 ? "single" : "median",
  };
}

function round(n: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(n * factor) / factor;
}
