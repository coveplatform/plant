import type { Candidate, Opportunity } from '../types.js';
import { decideSpec } from '../spec.js';
import { scoreCandidateRules } from './rules.js';
import { scoreWithLLM } from './llm.js';

/**
 * SCORE — turn raw demand candidates into ranked Opportunities.
 * Uses Claude judgment when ANTHROPIC_API_KEY is set; otherwise the rules engine.
 */
export async function score(candidates: Candidate[]): Promise<{ opportunities: Opportunity[]; scoredBy: 'rules' | 'llm' }> {
  const llm = await scoreWithLLM(candidates);

  let opportunities: Opportunity[];
  let scoredBy: 'rules' | 'llm';

  if (llm) {
    scoredBy = 'llm';
    opportunities = candidates.map((c) => llm.get(c.query) ?? scoreCandidateRules(c, decideSpec(c)));
  } else {
    scoredBy = 'rules';
    opportunities = candidates.map((c) => scoreCandidateRules(c, decideSpec(c)));
  }

  opportunities.sort((a, b) => b.score - a.score);
  return { opportunities, scoredBy };
}
