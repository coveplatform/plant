import type { Candidate } from '../types.js';

// Stand-in for live HUNT data (DataForSEO / SERP / Google Trends / Reddit).
// Numbers are realistic but illustrative. Swap this module for live adapters later.
export const SAMPLE_CANDIDATES: Candidate[] = [
  // ---- ecommerce / shopify (B2B, higher value) ----
  { query: 'shopify bulk discount code generator', source: 'keyword', category: 'ecommerce', monthlyVolume: 1900, difficulty: 32, serpWeakness: 0.6, intent: 'transactional', audience: 'b2b', trendVelocity: 0.15, painMentions: 24 },
  { query: 'etsy fee calculator', source: 'keyword', category: 'ecommerce', monthlyVolume: 14000, difficulty: 38, serpWeakness: 0.5, intent: 'transactional', audience: 'b2b', trendVelocity: 0.1, painMentions: 15 },
  { query: 'shopify product description generator', source: 'keyword', category: 'ecommerce', monthlyVolume: 5400, difficulty: 64, serpWeakness: 0.25, intent: 'commercial', audience: 'b2b', trendVelocity: 0.35, painMentions: 30 },
  { query: 'amazon fba profit calculator', source: 'keyword', category: 'ecommerce', monthlyVolume: 9200, difficulty: 55, serpWeakness: 0.35, intent: 'transactional', audience: 'b2b', trendVelocity: 0.08, painMentions: 18 },
  { query: 'shopify shipping rate calculator app', source: 'serp', category: 'ecommerce', monthlyVolume: 880, difficulty: 45, serpWeakness: 0.4, intent: 'commercial', audience: 'b2b', trendVelocity: 0.05, painMentions: 9 },

  // ---- home & garden (consumer, affiliate/ads) ----
  { query: 'how much mulch do i need', source: 'keyword', category: 'home-garden', monthlyVolume: 40000, difficulty: 28, serpWeakness: 0.55, intent: 'informational', audience: 'consumer', trendVelocity: 0.0, painMentions: 6 },
  { query: 'raised bed soil calculator', source: 'keyword', category: 'home-garden', monthlyVolume: 3300, difficulty: 18, serpWeakness: 0.7, intent: 'informational', audience: 'consumer', trendVelocity: 0.12, painMentions: 8 },
  { query: 'paint quantity calculator', source: 'keyword', category: 'home-garden', monthlyVolume: 6600, difficulty: 22, serpWeakness: 0.6, intent: 'informational', audience: 'consumer', trendVelocity: 0.02, painMentions: 4 },
  { query: 'deck stain calculator', source: 'keyword', category: 'home-garden', monthlyVolume: 1600, difficulty: 20, serpWeakness: 0.65, intent: 'informational', audience: 'consumer', trendVelocity: 0.03, painMentions: 5 },
  { query: 'best cordless drills 2026', source: 'serp', category: 'home-garden', monthlyVolume: 12000, difficulty: 72, serpWeakness: 0.15, intent: 'commercial', audience: 'consumer', trendVelocity: 0.05, painMentions: 3 },

  // ---- personal finance (consumer / commercial) ----
  { query: 'mortgage overpayment calculator', source: 'keyword', category: 'finance', monthlyVolume: 18000, difficulty: 60, serpWeakness: 0.3, intent: 'transactional', audience: 'consumer', trendVelocity: 0.06, painMentions: 11 },
  { query: 'salary sacrifice pension calculator', source: 'keyword', category: 'finance', monthlyVolume: 8100, difficulty: 42, serpWeakness: 0.45, intent: 'transactional', audience: 'consumer', trendVelocity: 0.1, painMentions: 14 },
  { query: 'freelancer tax calculator uk', source: 'keyword', category: 'finance', monthlyVolume: 5800, difficulty: 38, serpWeakness: 0.5, intent: 'transactional', audience: 'b2b', trendVelocity: 0.18, painMentions: 22 },
  { query: 'compound interest calculator', source: 'keyword', category: 'finance', monthlyVolume: 90000, difficulty: 78, serpWeakness: 0.1, intent: 'informational', audience: 'consumer', trendVelocity: 0.0, painMentions: 2 },

  // ---- fitness & running (consumer) ----
  { query: 'running pace calculator', source: 'keyword', category: 'fitness', monthlyVolume: 33000, difficulty: 48, serpWeakness: 0.35, intent: 'informational', audience: 'consumer', trendVelocity: 0.2, painMentions: 7 },
  { query: 'marathon finish time predictor', source: 'keyword', category: 'fitness', monthlyVolume: 4400, difficulty: 30, serpWeakness: 0.55, intent: 'informational', audience: 'consumer', trendVelocity: 0.25, painMentions: 9 },
  { query: 'macro calculator for cutting', source: 'keyword', category: 'fitness', monthlyVolume: 12000, difficulty: 58, serpWeakness: 0.3, intent: 'commercial', audience: 'consumer', trendVelocity: 0.12, painMentions: 10 },
  { query: 'run club pace finder', source: 'trend', category: 'fitness', monthlyVolume: 720, difficulty: 15, serpWeakness: 0.75, intent: 'commercial', audience: 'consumer', trendVelocity: 0.9, painMentions: 12 },

  // ---- freelancing / solopreneur (B2B) ----
  { query: 'freelance rate calculator', source: 'keyword', category: 'freelancing', monthlyVolume: 2900, difficulty: 34, serpWeakness: 0.55, intent: 'commercial', audience: 'b2b', trendVelocity: 0.14, painMentions: 19 },
  { query: 'invoice generator free', source: 'keyword', category: 'freelancing', monthlyVolume: 60000, difficulty: 80, serpWeakness: 0.1, intent: 'transactional', audience: 'b2b', trendVelocity: 0.05, painMentions: 8 },
  { query: 'contract template for freelancers', source: 'keyword', category: 'freelancing', monthlyVolume: 3600, difficulty: 40, serpWeakness: 0.5, intent: 'transactional', audience: 'b2b', trendVelocity: 0.1, painMentions: 16 },
  { query: 'client onboarding checklist', source: 'reddit', category: 'freelancing', monthlyVolume: 1300, difficulty: 24, serpWeakness: 0.66, intent: 'commercial', audience: 'b2b', trendVelocity: 0.22, painMentions: 13 },

  // ---- trending / spiky (mixed) ----
  { query: 'depop bio generator', source: 'trend', category: 'trending', monthlyVolume: 2400, difficulty: 20, serpWeakness: 0.7, intent: 'commercial', audience: 'consumer', trendVelocity: 0.85, painMentions: 17 },
  { query: 'matcha vs coffee caffeine', source: 'trend', category: 'trending', monthlyVolume: 6700, difficulty: 33, serpWeakness: 0.5, intent: 'informational', audience: 'consumer', trendVelocity: 0.6, painMentions: 6 },
  { query: 'loop earplug finder quiz', source: 'trend', category: 'trending', monthlyVolume: 880, difficulty: 26, serpWeakness: 0.62, intent: 'commercial', audience: 'consumer', trendVelocity: 0.5, painMentions: 11 },
];
