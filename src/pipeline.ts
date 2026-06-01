import { hunt } from './hunt/index.js';
import { score } from './score/index.js';
import { build, slugify, type Artifact } from './build/index.js';
import { gate, type GateResult } from './gate/index.js';
import { launch, type Deployment } from './launch/index.js';
import type { Opportunity } from './types.js';

export interface PlantResult {
  opportunity: Opportunity;
  artifact: Artifact;
  gate: GateResult;
  deployment: Deployment;
}

export interface PlantRun {
  scoredBy: 'rules' | 'llm';
  results: PlantResult[];
}

/**
 * The atomic loop: HUNT → SCORE → (pick) → BUILD → GATE → LAUNCH.
 */
export async function plant(opts: { category?: string; top?: number; pick?: number; exclude?: string[] }): Promise<PlantRun> {
  const candidates = await hunt(opts.category);
  const { opportunities, scoredBy } = await score(candidates);

  const exclude = new Set(opts.exclude ?? []);
  const pool = opportunities.filter((o) => !exclude.has(slugify(o.query)));

  let chosen: Opportunity[];
  if (opts.pick) {
    const one = pool[opts.pick - 1];
    chosen = one ? [one] : [];
  } else {
    chosen = pool.slice(0, opts.top ?? 3);
  }

  const results: PlantResult[] = [];
  for (const opportunity of chosen) {
    const artifact = await build(opportunity);
    const g = gate(artifact);
    const deployment = launch(artifact, g);
    results.push({ opportunity, artifact, gate: g, deployment });
  }

  return { scoredBy, results };
}
