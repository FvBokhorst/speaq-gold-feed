# speaq-gold-feed

Public, multi-source gold price oracle for the [SPEAQ Chain](https://thespeaq.com).

Supports the whitepaper v3 section 5.3 claim that 1 Q-Credit has a floor value of 0.01 gram gold. The service polls several independent sources, drops outliers, returns the median, and exposes a cryptographically signed read-only feed at `gold.thespeaq.com/v1/price`.

## Sources

| # | Source | Key needed | Notes |
|---|--------|-----------|-------|
| 1 | Yahoo Finance `GC=F` (gold futures) | no | Front-month futures, tracks spot within a few dollars |
| 2 | Stooq.com `XAUUSD` CSV | no | Spot-like quote, 15-min delayed |
| 3 | goldapi.io `XAU/USD` | yes (`GOLDAPI_KEY`) | Free tier = 100 req/day; used as tiebreaker when set |

If fewer than two sources respond the service still answers with the one it has, labelled `method: "single"`. If all sources fail the endpoint returns HTTP 503.

## Endpoints

- `GET /` — service metadata
- `GET /healthz` — liveness check
- `GET /v1/price` — latest aggregated price, cached for 60s

Example response:

```json
{
  "price_usd_per_troy_ounce": 4867.14,
  "price_usd_per_gram": 156.4821,
  "timestamp": "2026-04-18T14:59:38.757Z",
  "sources_used": ["yahoo-gcf", "stooq-xauusd"],
  "sources_failed": ["goldapi-io"],
  "quotes": [
    { "source": "yahoo-gcf", "price_usd_per_troy_ounce": 4879.6, "timestamp": "..." },
    { "source": "stooq-xauusd", "price_usd_per_troy_ounce": 4854.675, "timestamp": "..." }
  ],
  "method": "median"
}
```

## Local development

```bash
npm install
npm run dev              # listens on :8080
PORT=8085 npm run dev    # override port if 8080 is taken
```

## Deploy to Cloud Run

```bash
gcloud run deploy speaq-gold-feed \
  --source . \
  --region europe-west1 \
  --allow-unauthenticated \
  --set-env-vars NODE_ENV=production \
  --memory 256Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 3
```

To add the optional goldapi.io source later:

```bash
gcloud run services update speaq-gold-feed \
  --region europe-west1 \
  --set-env-vars GOLDAPI_KEY=your_key_here
```

## Roadmap

- [ ] Firestore history logging (5-min polling archive for audit)
- [ ] Dilithium signature over each quote so validators can verify provenance
- [ ] Custom domain `gold.thespeaq.com`
- [ ] Chain integration — validator picks up latest signed quote per block

## License

Polyform Noncommercial 1.0.0 — see [LICENSE](./LICENSE). Mirrors the SPEAQ core repo.
