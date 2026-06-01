# PROJECT PLOT — Architecture (build-ready)

> Working name: **Plot**
> Status: v1 architecture — the spec we build from.
> Last updated: 2026-06-01

---

## 0. What we're building (one paragraph)

A subscription SaaS where a user **plants seeds** and an automated **engine** spins up
small, real, self-running digital businesses on their behalf. Each seed fires a pipeline
that **hunts** for a stream of existing demand it can intercept, **builds** the product
that intercepts it, **launches** it live, and **watches** for signal. The user never sees
the machinery — they see businesses appear in a **dashboard** and track each one's signal
(visits → conversions → revenue). Most won't catch; the few that do are the upside.
**We sell the engine and the at-bats — never guaranteed income.**

The money mechanism is **demand interception**: an automated business with no audience
can't create customers, only intercept people already searching. So every business targets
a specific underserved search/marketplace demand, gets found via free *pull* channels
(SEO + marketplace search), and monetizes the intent-rich traffic.

---

## 1. The Engine (the core — everything else is plumbing)

A pipeline run per seed. Steps 1–2 are the **moat**; steps 3–6 are largely solved.

```
PLANT (user) ──▶ ┌─────────────────────────────────────────────┐
                 │  1. HUNT      find demand gaps to intercept   │  ← rented data (APIs)
                 │  2. SCORE     rank: winnable × monetizable    │  ← OUR brain (LLM+rules)
                 │  3. SPEC      pick artifact type + money model │
                 │  4. BUILD     generate the working product     │  ← Claude API
                 │  5. GATE      quality check, reject slop        │  ← load-bearing
                 │  6. LAUNCH    deploy live + SEO + monetize + track│ ← deploy API
                 └───────────────────┬─────────────────────────┘
                                     ▼
                 7. WATCH     collect signal, detect winners  ──▶ DASHBOARD (user)
                 8. CONCENTRATE  surface winners to scale (later)
```

### 1. HUNT — gather candidate demand
- **Inputs (rented, not built):**
  - Keyword volume + difficulty + SERP → **DataForSEO** (primary), SerpApi (SERP).
  - Trend velocity → **Google Trends** (pytrends / SERP trends).
  - Unmet-need / pain mining → **Reddit API**, GummySearch-style sources.
  - (Later) marketplace gaps → Chrome/Shopify/GPT store search + review mining.
- **Output:** raw candidate list `{ query, volume, difficulty, serp_snapshot, intent, source }`.

### 2. SCORE — the judgment layer (OUR moat)
- LLM + deterministic rules turn raw candidates into ranked opportunities.
- Score dimensions: **winnability** (can a small auto-built thing rank/surface here?),
  **monetizability** (affiliate? subscription? product?), **value-per-customer**,
  **build-feasibility** (can we generate it well?).
- Output: `Opportunity { title, gap, why, artifact_type, money_model, score, confidence }`.
- *This is the part to prove first — if SCORE picks junk, nothing downstream matters.*

### 3. SPEC — decide what to build
- Map opportunity → artifact kind from a **template library**:
  `calculator | generator | quiz | checker | extension | template_pack | mini_saas | content_site`.
- Decide monetization: affiliate links / display ads / Stripe paywall or upgrade / lead capture.
- Produce a concrete build spec (LLM-authored, schema-validated).

### 4. BUILD — generate the product
- **Claude API** generates a real, working artifact from the spec + niche customization.
- Output is self-contained (static + light JS, or a small serverless function set).
- Quantity is cheap; the engine's job is restraint + quality, not volume.

### 5. GATE — quality control (load-bearing)
- Automated checks: does it build/run? non-trivial? passes a "would a human find this
  useful" LLM rubric? originality/dedup check? safe/non-infringing?
- **Reject slop before launch** — slop won't rank or convert anyway, and it poisons
  Google/marketplace standing. No gate = spam cannon = dead on arrival.

### 6. LAUNCH — go live + monetize + track
- Deploy to hosting (see §4 hosting decision), assign URL.
- Inject: SEO (title/meta/schema/sitemap), monetization (affiliate/Stripe/ads), analytics.
- Optionally stage a **marketplace submission** (human-approved) for built-in distribution.

### 7. WATCH — signal & winner detection
- Collect per-business: impressions, visits, uniques, CTA clicks, conversions, revenue.
- Sprout/winner thresholds → surface in dashboard, alert user.
- Compost rule: no signal in N days → suggest retiring (artifact still owned/exportable).

### 8. CONCENTRATE — scale winners (later phase)
- For businesses showing real traction: suggest/enable scaling (more content, paid push,
  feature expansion). Human or focused-automation decision. *Where the real money is.*

---

## 2. System architecture

```
┌──────────────────────── FRONTEND (Next.js / Vercel) ────────────────────────┐
│  Auth · Subscribe · Plant flow (just-go / steer-it) · Dashboard · Biz detail │
└───────────────────────────────────┬──────────────────────────────────────────┘
                                     │ REST/RPC + websockets (live planting)
┌───────────────────────────────────▼──────────────────────────────────────────┐
│                         API / ORCHESTRATION (Node)                            │
│  auth · billing · plant orchestrator · engine step coordination · webhooks    │
│                          JOB QUEUE (BullMQ + Redis)                            │
└───┬───────────┬───────────┬───────────┬───────────┬───────────┬───────────────┘
    │           │           │           │           │           │
┌───▼───┐  ┌────▼────┐  ┌───▼────┐  ┌───▼────┐  ┌───▼─────┐ ┌───▼──────────┐
│ HUNT  │  │ SCORE   │  │ BUILD  │  │ GATE   │  │ LAUNCH  │ │ WATCH        │
│ data  │  │ Claude  │  │ Claude │  │ checks │  │ deploy  │ │ analytics    │
│ APIs  │  │ +rules  │  │ codegen│  │ +rubric│  │ API     │ │ ingest       │
└───┬───┘  └─────────┘  └────────┘  └────────┘  └────┬────┘ └──────────────┘
    │                                                │
┌───▼──────────────┐                      ┌──────────▼───────────────────────┐
│ EXTERNAL DATA     │                      │ GENERATED-BUSINESS HOSTING        │
│ DataForSEO, SERP, │                      │ wildcard subdomains, multi-tenant │
│ Trends, Reddit    │                      │ renderer + per-biz assets         │
└───────────────────┘                      └───────────────────────────────────┘

         ┌──────────────────────── DATA LAYER ─────────────────────────┐
         │   Postgres (Supabase): users, subscriptions, seeds,         │
         │   opportunities, businesses, artifacts, signals, revenue,    │
         │   jobs · Supabase Auth · Storage (artifact assets)           │
         └──────────────────────────────────────────────────────────────┘

  Stripe (user subscriptions  +  monetization of generated businesses)
```

---

## 3. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | Next.js + React + TypeScript + Tailwind | Fast, Vercel-native, rich dashboard UX |
| UI craft | `frontend-design` skill | Distinctive garden/almanac aesthetic |
| App hosting | Vercel | Zero-config, previews, edge |
| API / orchestration | Node (Next API routes → extract to service as it grows) | Co-located start, splittable later |
| Queue / jobs | BullMQ + Redis (Upstash) | Engine runs are async, multi-step, retryable |
| DB / Auth / Storage | Supabase (Postgres) | Batteries-included, fast |
| LLM (SCORE + BUILD) | Claude API (Opus/Sonnet) | Judgment + code generation |
| HUNT data | DataForSEO (primary) + SERP API + Google Trends + Reddit API | Rent data; own the brain |
| Generated-biz hosting | Cloudflare Workers/Pages + KV/R2, OR multi-tenant Next renderer | Cheap at scale, wildcard subdomains |
| Payments | Stripe | User subs + business monetization |
| Analytics (WATCH) | First-party events + Plausible-style | Per-business signal |
| Monetization links | Amazon Associates / affiliate networks / Stripe | Per-business revenue |

---

## 4. Key architectural decisions

1. **Hosting generated businesses — multi-tenant renderer (recommended).**
   Don't do a separate Vercel deploy per business (won't scale to hundreds). Store each
   business as data + generated code/assets; serve via a **wildcard subdomain**
   (`*.plotsites.app`) routed to a single multi-tenant renderer (Cloudflare Workers/Pages
   + KV/R2). Cheap, instant, scales to thousands. Per-biz isolation only if/when needed.

2. **Rent data, own judgment.** External APIs supply HUNT data (a commodity). The SCORE
   layer is proprietary and is the moat. Never wire the business on top of a finished
   third-party "idea finder."

3. **The GATE is non-negotiable.** Without a real quality gate the output is slop that
   can't rank and burns platform standing. Quality, not quantity, is the product.

4. **Marginal cost is real.** Each plant = data queries + LLM tokens (score+build) +
   hosting. Track cost-per-plant; the subscription must cover it with margin. This drives
   pricing and rate-limits (how many plants per tier).

5. **Pull-first distribution.** SEO + marketplace search are the customer engines. Paid
   ads only to scale a proven winner. No mass automated posting (bans/penalties).

---

## 5. Data model (first cut)

```
users(id, email, created_at)
subscriptions(id, user_id, stripe_id, tier, plant_quota, status, period_end)
seeds(id, user_id, mode[just_go|steer], steer_json, created_at, status)
opportunities(id, seed_id, title, gap, query, volume, difficulty, intent,
              artifact_type, money_model, score, confidence, raw_json, chosen bool)
businesses(id, seed_id, opportunity_id, name, slug, url,
           status[building|gated|live|sprout|winner|composted], created_at)
artifacts(id, business_id, kind, code_ref, assets_ref, quality_score, build_log,
          published_at)
signals(id, business_id, ts, kind[impression|visit|unique|click|conversion|revenue], value)
revenue(id, business_id, source[affiliate|ads|stripe|lead], amount, ts)
jobs(id, seed_id, step[hunt|score|spec|build|gate|launch], status, attempts, error, ts)
```

---

## 6. Repo layout

```
plot/
├─ apps/
│  ├─ web/            # Next.js frontend (dashboard, plant flow, auth, billing)
│  └─ renderer/       # Cloudflare multi-tenant renderer for generated businesses
├─ services/
│  ├─ api/            # orchestration API + webhooks
│  └─ engine/         # HUNT · SCORE · SPEC · BUILD · GATE · LAUNCH workers
│     ├─ hunt/        # data-provider adapters (dataforseo, serp, trends, reddit)
│     ├─ score/       # scoring layer (LLM + rules)  ← the moat
│     ├─ spec/        # opportunity → build spec, template library
│     ├─ build/       # Claude codegen + artifact assembly
│     ├─ gate/        # quality checks + rubric
│     └─ launch/      # deploy, SEO, monetization, analytics wiring
├─ packages/
│  ├─ db/             # Supabase schema, migrations, typed client
│  ├─ shared/         # types, scoring schemas, prompts
│  └─ templates/      # artifact templates (calculator, generator, quiz, …)
└─ infra/             # queue, env, deploy config
```

---

## 7. Phased build plan

**Phase 0 — Prove the brain (HUNT + SCORE).** *Riskiest assumption first.*
Wire one data provider (or sample data) → SCORE layer → output a ranked list of
opportunities for a given category. *You judge whether its picks are actually good.*
Nothing else gets built until this earns trust. **← start here**

**Phase 1 — Atomic loop (SPEC + BUILD + GATE + LAUNCH).**
One chosen opportunity → real working artifact → quality-gated → deployed live on a
subdomain with monetization + analytics. Proves "opportunity → live business."

**Phase 2 — The product surface.**
Auth, Stripe subscriptions, plant flow (just-go / steer-it), dashboard, business detail.
Garden aesthetic via `frontend-design`. Wire plant → engine run → dashboard.

**Phase 3 — WATCH.**
Signal + revenue ingestion, winner/sprout detection, compost suggestions, alerts.

**Phase 4 — Scale & concentrate.**
More artifact types, marketplace submission flow, winner-scaling actions, cost/quota tuning.

---

## 8. Honest risks (carried from the strategy work)

- **SCORE quality is the whole business.** Better-than-random, not an oracle; most bets miss.
- **Distribution is bounded.** SEO is slow; marketplaces faster. Getting found is never guaranteed.
- **Marginal cost per plant** must stay below what the subscription supports.
- **Platform hostility** to mass auto-content → GATE + pull-first + human-in-loop on hostile channels.
- **No income claims, ever.** Sell the engine and the at-bats; income is unpromised upside.
- **Processor risk** if positioned as a money-machine → patient-builder positioning keeps disputes low.

---

## 9. What we need to go live (vs. mock)

- **Claude API key** — SCORE + BUILD.
- **A HUNT data provider** (DataForSEO recommended) — pay-as-you-go.
- **Supabase project**, **Stripe account**, a **wildcard domain** + Cloudflare for the renderer.
- Until then: build against **sample data + simulated deploys** so the shape is real and testable.

---

## 10. First move

Build **Phase 0** — the HUNT+SCORE brain — against sample data, and see whether the
opportunities it surfaces are genuinely good. That single test de-risks the entire project.
