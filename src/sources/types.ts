export type GoldQuote = {
  source: string;
  price_usd_per_troy_ounce: number;
  timestamp: string; // ISO-8601
};

/**
 * A source returns the latest spot-or-spot-proxy gold price in USD per
 * troy ounce. It must throw on any unparseable response so the aggregator
 * can fall back to the other sources without corrupting the median.
 */
export type GoldSource = {
  name: string;
  fetchQuote(): Promise<GoldQuote>;
};

const GRAMS_PER_TROY_OUNCE = 31.1034768;

export function usdPerOunceToUsdPerGram(usdPerOunce: number): number {
  return usdPerOunce / GRAMS_PER_TROY_OUNCE;
}
