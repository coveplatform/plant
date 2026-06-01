import type { Candidate, Intent, Audience } from '../types.js';

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

const B2B_HINTS = /shopify|etsy|amazon|saas|api|invoice|freelanc|wholesale|b2b|crm|ecommerce|seller|dropship|notion|figma|client/i;

function classifyIntent(keyword: string, dfoIntent?: string): Intent {
  if (dfoIntent) {
    const i = dfoIntent.toLowerCase();
    if (i === 'transactional') return 'transactional';
    if (i === 'commercial') return 'commercial';
    return 'informational'; // navigational/informational
  }
  const k = keyword.toLowerCase();
  if (/buy|price|cheap|deal|discount|order|coupon/.test(k)) return 'transactional';
  if (/best|top|review|vs|compare|alternative/.test(k)) return 'commercial';
  return 'informational';
}

function trendFromMonthly(monthly?: { search_volume?: number }[]): number {
  if (!monthly || monthly.length < 6) return 0;
  const vals = monthly.map((m) => m.search_volume || 0);
  const recent = vals.slice(0, 3).reduce((a, b) => a + b, 0) / 3;
  const older = vals.slice(3, 6).reduce((a, b) => a + b, 0) / 3;
  if (older <= 0) return 0;
  return clamp((recent - older) / older, -0.5, 2);
}

/**
 * Live HUNT via DataForSEO Labs "keyword ideas". Maps results into Candidate shape.
 * Throws on failure so the caller can fall back to sample data.
 */
export async function huntDataForSeo(seed: string, auth: string, limit = 25): Promise<Candidate[]> {
  const body = [
    {
      keywords: [seed],
      language_name: 'English',
      location_code: 2840, // United States
      limit,
      order_by: ['keyword_info.search_volume,desc'],
    },
  ];

  const res = await fetch('https://api.dataforseo.com/v3/dataforseo_labs/google/keyword_ideas/live', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Basic ${auth}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const data: any = await res.json();
  const items: any[] = data?.tasks?.[0]?.result?.[0]?.items ?? [];
  if (!items.length) throw new Error(data?.tasks?.[0]?.status_message || 'no items');

  const candidates: Candidate[] = [];
  for (const it of items) {
    const keyword: string = it.keyword;
    const ki = it.keyword_info || {};
    const volume = ki.search_volume || 0;
    if (!keyword || volume < 50) continue;

    const difficulty =
      it.keyword_properties?.keyword_difficulty != null
        ? it.keyword_properties.keyword_difficulty
        : Math.round((ki.competition || 0) * 100);

    candidates.push({
      query: keyword,
      source: 'keyword',
      category: seed,
      monthlyVolume: volume,
      difficulty: clamp(difficulty, 1, 100),
      serpWeakness: clamp(0.2 + (1 - difficulty / 100) * 0.6, 0.1, 0.85),
      intent: classifyIntent(keyword, it.search_intent_info?.main_intent),
      audience: B2B_HINTS.test(keyword) || B2B_HINTS.test(seed) ? ('b2b' as Audience) : ('consumer' as Audience),
      trendVelocity: trendFromMonthly(ki.monthly_searches),
      painMentions: 0, // DataForSEO has no pain signal; Reddit adapter supplies this later
    });
  }
  if (!candidates.length) throw new Error('no usable candidates');
  return candidates.slice(0, limit);
}
