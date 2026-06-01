import type { Candidate, Opportunity, ArtifactType, MoneyModel, Audience } from '../types.js';
import { llmText, llmProvider, extractJson } from '../llm.js';

const ARTIFACT_TYPES = [
  'calculator', 'generator', 'quiz', 'checker', 'comparison', 'template_pack', 'mini_saas', 'extension', 'content_site',
];
const MONEY_MODELS = ['affiliate', 'ads', 'subscription', 'product', 'lead'];

const RUBRIC = `You are the SCORE brain of "Plot", an engine that auto-builds tiny digital businesses
which make money by INTERCEPTING existing search/marketplace demand (not by creating demand).

For each demand candidate, judge it on five 0-100 sub-scores:
- winnability: could a small, auto-built tool/page realistically rank or surface here? (low difficulty + weak current results = high)
- monetizability: is there commercial/transactional intent and a clear way to earn?
- value: value PER customer (B2B/subscription/lead >> consumer ad pennies)
- demand: how much real, ongoing demand (volume + trend) exists?
- buildFeasibility: can a templated artifact serve it well? (calculator/quiz easy; mini_saas harder)

Then choose:
- artifactType: one of [${ARTIFACT_TYPES.join(', ')}]
- moneyModel: one of [${MONEY_MODELS.join(', ')}]
- score: 0-100 overall (weight winnability and value most heavily)
- confidence: 0-1
- why: <=240 chars, concrete and honest

Be skeptical: most candidates are mediocre. Reserve high scores for genuinely winnable,
monetizable gaps. Return ONLY a JSON array, one object per candidate, each:
{"query","artifactType","moneyModel","subScores":{"demand","winnability","monetizability","value","buildFeasibility"},"score","confidence","why"}`;

interface LlmResult {
  query: string;
  artifactType: ArtifactType;
  moneyModel: MoneyModel;
  subScores: Opportunity['subScores'];
  score: number;
  confidence: number;
  why: string;
}

/** SCORE via LLM. Returns Opportunities keyed by query, or null (caller uses rules). */
export async function scoreWithLLM(candidates: Candidate[]): Promise<Map<string, Opportunity> | null> {
  if (!llmProvider()) return null;

  const payload = candidates.map((c) => ({
    query: c.query,
    category: c.category,
    monthlyVolume: c.monthlyVolume,
    difficulty: c.difficulty,
    serpWeakness: c.serpWeakness,
    intent: c.intent,
    audience: c.audience,
    trendVelocity: c.trendVelocity,
    painMentions: c.painMentions,
  }));

  const text = await llmText(`${RUBRIC}\n\nCANDIDATES:\n${JSON.stringify(payload, null, 2)}`);
  if (!text) return null;

  try {
    const parsed: LlmResult[] = JSON.parse(extractJson(text));
    const byQuery = new Map<string, Candidate>(candidates.map((c) => [c.query, c]));
    const out = new Map<string, Opportunity>();
    for (const r of parsed) {
      const c = byQuery.get(r.query);
      if (!c) continue;
      out.set(r.query, {
        title: r.query.split(' ').map((w) => (w.length > 2 ? w[0].toUpperCase() + w.slice(1) : w)).join(' '),
        query: r.query,
        category: c.category,
        artifactType: r.artifactType,
        moneyModel: r.moneyModel,
        audience: c.audience as Audience,
        score: Math.round(r.score),
        confidence: Number((r.confidence ?? 0.7).toFixed(2)),
        subScores: {
          demand: Math.round(r.subScores.demand),
          winnability: Math.round(r.subScores.winnability),
          monetizability: Math.round(r.subScores.monetizability),
          value: Math.round(r.subScores.value),
          buildFeasibility: Math.round(r.subScores.buildFeasibility),
        },
        why: r.why,
        metrics: { monthlyVolume: c.monthlyVolume, difficulty: c.difficulty, trendVelocity: c.trendVelocity, painMentions: c.painMentions },
        scoredBy: 'llm',
      });
    }
    return out.size ? out : null;
  } catch (err) {
    console.warn(`  (LLM JSON parse failed: ${(err as Error).message} — falling back to rules)`);
    return null;
  }
}
