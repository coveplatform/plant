import { llmText, llmProvider, extractJson } from '../llm.js';
import type { CalcInput } from './calculators.js';

export interface AuthoredCalc {
  inputs: CalcInput[];
  computeSource: string; // serialized `function(v){...}`
  resultLabel: string;
  intro: string;
}

// formula safety: only numbers, math operators, parens, Math.*, and v.<id>
const SAFE_CHARS = /^[0-9+\-*/().,\s a-zA-Z_.]+$/;
const BANNED = /(document|window|fetch|function|=>|import|require|eval|process|globalThis|;|=|`|\[|\]|\{|\})/;

/** Does the expression actually parse as JS? Catches unbalanced parens etc. */
function compiles(expr: string): boolean {
  try {
    new Function('v', `return (${expr});`);
    return true;
  } catch {
    return false;
  }
}

function validFormula(f: string, ids: string[]): boolean {
  if (!f || !SAFE_CHARS.test(f) || BANNED.test(f)) return false;
  const refs = [...f.matchAll(/v\.([a-zA-Z_][a-zA-Z0-9_]*)/g)].map((m) => m[1]);
  if (!refs.length) return false; // must use at least one input
  if (!refs.every((r) => ids.includes(r))) return false;
  // any bare identifier that isn't Math / v must be rejected
  const idents = [...f.matchAll(/[a-zA-Z_][a-zA-Z0-9_]*/g)].map((m) => m[0]);
  const identsOk = idents.every((id) => id === 'Math' || id === 'v' || ids.includes(id) || isMathMember(f, id));
  // must also be genuinely parseable JS, not just character-safe
  return identsOk && compiles(f);
}

function isMathMember(f: string, id: string): boolean {
  // allow identifiers that appear as Math.<id> (e.g. round, ceil, sqrt, PI)
  return new RegExp(`Math\\.${id}\\b`).test(f);
}

/**
 * Ask the LLM to author a correct calculator for a query.
 * Returns null if no key, the response is malformed, or any formula fails validation
 * (caller then uses the generic template).
 */
export async function authorCalculator(query: string): Promise<AuthoredCalc | null> {
  if (!llmProvider()) return null;

  const prompt = `Author a small, numerically-correct web CALCULATOR for the search query: "${query}".
Return ONLY JSON, no prose:
{
  "intro": "<one short sentence telling the user what to enter>",
  "resultLabel": "<short label for the main result>",
  "resultUnit": "<unit or empty string>",
  "inputs": [ {"id":"snake_case_id","label":"Label","unit":"unit or empty","default":<number>,"min":<number>,"step":<number>} ],
  "formula": "<JS math expression returning the main number>",
  "breakdown": [ {"label":"Label","formula":"<JS math expression>","suffix":"unit or empty"} ]
}
Rules:
- 2 to 4 numeric inputs.
- formula and every breakdown.formula use ONLY: numbers, + - * / ( ), Math.* functions, and v.<input id>. Nothing else.
- Reference inputs as v.<id> exactly matching the ids you define.
- Be numerically correct for a real user. Keep breakdown to 0-3 items.`;

  // up to 2 attempts: the LLM occasionally emits malformed formulas
  for (let attempt = 0; attempt < 2; attempt++) {
    const text = await llmText(prompt, 1200);
    if (!text) return null;
    const parsed = parseAuthored(text);
    if (parsed) return parsed; // only ever returns valid, compiling logic
  }
  return null;
}

function parseAuthored(text: string): AuthoredCalc | null {
  try {
    const j: any = JSON.parse(extractJson(text));
    const inputs: CalcInput[] = (j.inputs || []).slice(0, 4).map((i: any) => ({
      id: String(i.id).replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase(),
      label: String(i.label || i.id),
      type: 'number' as const,
      unit: i.unit ? String(i.unit) : undefined,
      default: Number(i.default) || 0,
      min: i.min != null ? Number(i.min) : undefined,
      step: i.step != null ? Number(i.step) : undefined,
    }));
    if (inputs.length < 1) return null;
    const ids = inputs.map((i) => i.id);

    const formula = String(j.formula || '');
    if (!validFormula(formula, ids)) return null;

    const breakdown = (j.breakdown || [])
      .filter((b: any) => validFormula(String(b.formula || ''), ids))
      .slice(0, 3);

    const unit = String(j.resultUnit || '');
    const bsrc = breakdown
      .map(
        (b: any) =>
          `{label:${JSON.stringify(String(b.label))},value:(Math.round((${b.formula})*100)/100)+${JSON.stringify(String(b.suffix || ''))}}`,
      )
      .join(',');

    const computeSource = `function(v){var value=Math.round((${formula})*100)/100;if(!isFinite(value))value=0;return {value:value,unit:${JSON.stringify(
      unit,
    )},breakdown:[${bsrc}]};}`;

    return {
      inputs,
      computeSource,
      resultLabel: String(j.resultLabel || 'Result'),
      intro: String(j.intro || ''),
    };
  } catch {
    return null;
  }
}
