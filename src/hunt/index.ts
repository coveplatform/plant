import type { Candidate } from '../types.js';
import { SAMPLE_CANDIDATES } from './sampleData.js';
import { huntDataForSeo } from './dataforseo.js';

// Map our sample categories to a good DataForSEO seed keyword.
// Unknown categories are used directly as the seed.
const SEED_FOR: Record<string, string> = {
  ecommerce: 'shopify app',
  'home-garden': 'garden calculator',
  finance: 'finance calculator',
  fitness: 'running calculator',
  freelancing: 'freelancer tools',
};

function sample(category?: string): Candidate[] {
  if (!category || category.toLowerCase() === 'all') return [...SAMPLE_CANDIDATES];
  const term = category.toLowerCase().trim();
  return SAMPLE_CANDIDATES.filter(
    (c) => c.category.toLowerCase().includes(term) || c.query.toLowerCase().includes(term),
  );
}

/**
 * HUNT — gather candidate demand.
 * Uses live DataForSEO when DATAFORSEO_AUTH is set and a category is given;
 * otherwise (or on failure) falls back to sample data.
 */
export async function hunt(category?: string): Promise<Candidate[]> {
  const auth = process.env.DATAFORSEO_AUTH;
  const isAll = !category || category.toLowerCase() === 'all';

  if (auth && !isAll && category!.toLowerCase() !== 'trending') {
    const seed = SEED_FOR[category!.toLowerCase()] || category!;
    try {
      const live = await huntDataForSeo(seed, auth);
      if (live.length) {
        console.error(`  (HUNT: ${live.length} live candidates from DataForSEO for "${seed}")`);
        return live;
      }
    } catch (e) {
      console.error(`  (DataForSEO failed: ${(e as Error).message} — using sample data)`);
    }
  }
  return sample(category);
}

export function availableCategories(): string[] {
  return [...new Set(SAMPLE_CANDIDATES.map((c) => c.category))].sort();
}
