import type { Candidate, ArtifactType, MoneyModel, Spec } from './types.js';

/**
 * SPEC — given a demand candidate, decide what kind of artifact would intercept it
 * and how it would make money. Heuristic first pass; the LLM layer can override.
 */
export function decideSpec(c: Candidate): Spec {
  const q = c.query.toLowerCase();
  const b2b = c.audience === 'b2b';

  let artifactType: ArtifactType;
  if (/calculat|how much|cost of|estimate|converter|convert|how many/.test(q)) {
    artifactType = 'calculator';
  } else if (/generat|maker|create|builder|writer/.test(q)) {
    artifactType = 'generator';
  } else if (/\bvs\b|best |review|alternative|compare|comparison|top \d/.test(q)) {
    artifactType = 'comparison';
  } else if (/quiz|which |finder|recommend|predictor/.test(q)) {
    artifactType = 'quiz';
  } else if (/template|checklist|planner|tracker|contract/.test(q)) {
    artifactType = 'template_pack';
  } else if (/chrome|extension|plugin| app\b|shopify|notion|figma/.test(q)) {
    artifactType = b2b ? 'mini_saas' : 'extension';
  } else if (b2b) {
    artifactType = 'mini_saas';
  } else {
    artifactType = 'content_site';
  }

  let moneyModel: MoneyModel;
  switch (artifactType) {
    case 'mini_saas':
    case 'extension':
      moneyModel = 'subscription';
      break;
    case 'comparison':
      moneyModel = 'affiliate';
      break;
    case 'template_pack':
      moneyModel = 'product';
      break;
    case 'quiz':
      moneyModel = b2b ? 'lead' : 'affiliate';
      break;
    case 'calculator':
      moneyModel = b2b ? 'lead' : 'affiliate';
      break;
    case 'generator':
      moneyModel = b2b ? 'subscription' : 'ads';
      break;
    default:
      moneyModel = 'ads';
  }

  return { artifactType, moneyModel };
}
