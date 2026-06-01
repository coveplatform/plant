// Core types for the HUNT + SCORE engine.

export type Intent = 'informational' | 'commercial' | 'transactional';
export type Audience = 'consumer' | 'b2b';

export type ArtifactType =
  | 'calculator'
  | 'generator'
  | 'quiz'
  | 'checker'
  | 'comparison'
  | 'template_pack'
  | 'mini_saas'
  | 'extension'
  | 'content_site';

export type MoneyModel = 'affiliate' | 'ads' | 'subscription' | 'product' | 'lead';

/** A raw demand candidate as it comes out of HUNT (here, sample data). */
export interface Candidate {
  query: string;
  source: 'keyword' | 'trend' | 'reddit' | 'serp';
  category: string;
  monthlyVolume: number; // searches / mo
  difficulty: number; // 0-100 SEO / competition difficulty
  serpWeakness: number; // 0-1, higher = current top results are weak / beatable
  intent: Intent;
  audience: Audience;
  trendVelocity: number; // fraction, e.g. 0.2 = +20% rising
  painMentions: number; // forum/reddit unmet-need mentions
}

export interface SubScores {
  demand: number; // 0-100
  winnability: number; // 0-100  can a small auto-built thing rank/surface here?
  monetizability: number; // 0-100  is there intent + a way to make money?
  value: number; // 0-100  value per customer (B2B/subscription > ad pennies)
  buildFeasibility: number; // 0-100  can a template serve it well?
}

export interface Opportunity {
  title: string;
  query: string;
  category: string;
  artifactType: ArtifactType;
  moneyModel: MoneyModel;
  audience: Audience;
  score: number; // 0-100 composite
  confidence: number; // 0-1
  subScores: SubScores;
  why: string;
  metrics: {
    monthlyVolume: number;
    difficulty: number;
    trendVelocity: number;
    painMentions: number;
  };
  scoredBy: 'rules' | 'llm';
}

export interface Spec {
  artifactType: ArtifactType;
  moneyModel: MoneyModel;
}
