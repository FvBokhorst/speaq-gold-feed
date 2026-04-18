import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { aggregate, type AggregatedPrice } from "./aggregate.js";
import { yahooGoldSource } from "./sources/yahoo.js";
import { stooqGoldSource } from "./sources/stooq.js";
import { goldApiSource } from "./sources/goldapi.js";
import type { GoldSource } from "./sources/types.js";

const SOURCES: GoldSource[] = [
  yahooGoldSource,
  stooqGoldSource,
  // goldapi.io only activates when GOLDAPI_KEY is set — otherwise it throws
  // on every fetch and is counted as a failure, which the aggregator handles.
  goldApiSource,
];

type CacheEntry = { at: number; value: AggregatedPrice };
let cache: CacheEntry | null = null;
const CACHE_TTL_MS = 60_000; // 1 minute — cheap insulation against traffic spikes

async function getPrice(): Promise<AggregatedPrice> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.value;
  const value = await aggregate(SOURCES);
  cache = { at: Date.now(), value };
  return value;
}

const app = new Hono();

app.get("/", (c) =>
  c.json({
    name: "speaq-gold-feed",
    version: "0.1.0",
    endpoints: ["/v1/price", "/healthz"],
    description: "Public multi-source gold price oracle for the SPEAQ Chain.",
  })
);

app.get("/healthz", (c) => c.json({ ok: true }));

app.get("/v1/price", async (c) => {
  try {
    const price = await getPrice();
    return c.json(price);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return c.json({ error: message }, 503);
  }
});

const port = Number(process.env.PORT ?? 8080);
serve({ fetch: app.fetch, port }, (info) => {
  console.log(`speaq-gold-feed listening on :${info.port}`);
});
