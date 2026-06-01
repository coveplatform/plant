import type { Candidate, Opportunity, SubScores, Spec, ArtifactType, MoneyModel } from '../types.js';

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

// --- sub-score functions ---------------------------------------------------

function demandScore(c: Candidate): number {
  // log scale: ~100k searches -> 100, ~1k -> 60, ~100 -> 40
  const volNorm = clamp((Math.log10(c.monthlyVolume + 1) / 5) * 100);
  const trendBonus = Math.max(-15, Math.min(25, c.trendVelocity * 60));
  const painBonus = Math.min(10, c.painMentions / 5);
  return clamp(volNorm * 0.8 + trendBonus + painBonus);
}

function winnabilityScore(c: Candidate): number {
  // beatable when difficulty is low AND current top results are weak
  return clamp((100 - c.difficulty) * 0.6 + c.serpWeakness * 100 * 0.4);
}

function monetizabilityScore(c: Candidate): number {
  const base = c.intent === 'transactional' ? 88 : c.intent === 'commercial' ? 68 : 42;
  const painBonus = Math.min(12, c.painMentions / 4);
  return clamp(base + painBonus);
}

const VALUE_BASE: Record<MoneyModel, number> = {
  subscription: 90,
  lead: 82,
  product: 62,
  affiliate: 48,
  ads: 28,
};

function valueScore(c: Candidate, money: MoneyModel): number {
  const base = VALUE_BASE[money];
  return clamp(c.audience === 'b2b' ? base + 10 : base);
}

const BUILD_FEASIBILITY: Record<ArtifactType, number> = {
  calculator: 92,
  checker: 90,
  quiz: 88,
  generator: 85,
  template_pack: 82,
  comparison: 80,
  content_site: 72,
  extension: 70,
  mini_saas: 60,
};

// --- composite -------------------------------------------------------------

const WEIGHTS = {
  winnability: 0.25,
  value: 0.22,
  monetizability: 0.2,
  demand: 0.18,
  buildFeasibility: 0.15,
};

function confidence(c: Candidate): number {
  let conf = 0.5;
  if (c.monthlyVolume > 500) conf += 0.12;
  if (c.serpWeakness > 0.6 || c.difficulty < 35) conf += 0.12;
  if (c.painMentions > 8) conf += 0.1;
  if (c.intent !== 'informational') conf += 0.03;
  return Math.max(0.4, Math.min(0.82, conf));
}

function titleFor(c: Candidate): string {
  return c.query
    .split(' ')
    .map((w) => (w.length > 2 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

function whyFor(c: Candidate, spec: Spec): string {
  const d = c.difficulty;
  const winLabel =
    d < 35 ? `Low competition (difficulty ${d})` : d < 60 ? `Moderate competition (difficulty ${d})` : `Tough competition (difficulty ${d})`;
  const serpNote = c.serpWeakness > 0.55 ? ' with beatable top results' : '';
  const pct = Math.round(c.trendVelocity * 100);
  const trendLabel = c.trendVelocity >= 0.3 ? `, rising fast +${pct}%` : c.trendVelocity >= 0.1 ? `, trending +${pct}%` : '';
  const painLabel =
    c.painMentions >= 15 ? ` Strong unmet-need signal (${c.painMentions} mentions).` : c.painMentions >= 8 ? ' Some unmet-need signal.' : '';
  return `${winLabel}${serpNote} on a ${c.intent} query (${c.monthlyVolume.toLocaleString()}/mo${trendLabel}).${painLabel} A ${spec.artifactType.replace('_', ' ')} can intercept this, monetized via ${spec.moneyModel}.`;
}

export function scoreCandidateRules(c: Candidate, spec: Spec): Opportunity {
  const subScores: SubScores = {
    demand: Math.round(demandScore(c)),
    winnability: Math.round(winnabilityScore(c)),
    monetizability: Math.round(monetizabilityScore(c)),
    value: Math.round(valueScore(c, spec.moneyModel)),
    buildFeasibility: Math.round(BUILD_FEASIBILITY[spec.artifactType]),
  };

  const composite =
    subScores.winnability * WEIGHTS.winnability +
    subScores.value * WEIGHTS.value +
    subScores.monetizability * WEIGHTS.monetizability +
    subScores.demand * WEIGHTS.demand +
    subScores.buildFeasibility * WEIGHTS.buildFeasibility;

  return {
    title: titleFor(c),
    query: c.query,
    category: c.category,
    artifactType: spec.artifactType,
    moneyModel: spec.moneyModel,
    audience: c.audience,
    score: Math.round(composite),
    confidence: Number(confidence(c).toFixed(2)),
    subScores,
    why: whyFor(c, spec),
    metrics: {
      monthlyVolume: c.monthlyVolume,
      difficulty: c.difficulty,
      trendVelocity: c.trendVelocity,
      painMentions: c.painMentions,
    },
    scoredBy: 'rules',
  };
}
