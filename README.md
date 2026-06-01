# Plot — Phase 0: the HUNT + SCORE brain

This is the **riskiest, most important** part of Plot: the engine that finds streams of
existing demand it could intercept, and *judges* which ones are genuinely **winnable**
(a small auto-built thing could actually rank/surface) **and monetizable**.

If this surfaces good opportunities, the rest of Plot (build → launch → track) is mostly
solved engineering. If it surfaces junk, nothing downstream matters. So we prove it first.

## Run it (no API key needed)

```bash
npm install
npm run hunt -- --category "ecommerce" --top 8
```

Other examples:

```bash
npm run hunt -- --list                 # show sample categories
npm run hunt -- --top 12               # rank across ALL sample demand
npm run hunt -- --category "shopify"   # fuzzy match query/category
```

By default it scores with a **deterministic rules engine** (winnability × monetizability ×
value × demand × build-feasibility) so you can see the kind of opportunities it surfaces.

## Upgrade to LLM judgment (the real moat)

Drop a Claude API key into `.env` (copy from `.env.example`):

```
ANTHROPIC_API_KEY=sk-ant-...
```

Now SCORE uses Claude to judge each candidate (artifact type, money model, scores,
rationale). Falls back to rules automatically if the call fails.

## What's mocked vs real

- **Mocked:** the HUNT data source (sample keyword/trend/pain candidates standing in for
  DataForSEO / SERP / Trends / Reddit). Swap `src/hunt` adapters for live APIs later.
- **Real:** the SCORE layer, the SPEC decision, the ranking — this is the actual brain.

Output is printed as a ranked table and written to `output/opportunities-*.json`.
