import type { Opportunity, ArtifactType, MoneyModel } from '../types.js';
import { renderPage } from './template.js';
import { renderWidget, topicOf } from './widgets.js';

export interface Artifact {
  slug: string;
  query: string;
  title: string;
  metaDescription: string;
  artifactType: ArtifactType;
  moneyModel: MoneyModel;
  interactive: boolean;
  html: string;
  sizeBytes: number;
  score: number;
}

const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

export function slugify(query: string): string {
  return query
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

const TYPE_SUFFIX: Record<ArtifactType, string> = {
  calculator: ' — Free Calculator',
  checker: ' — Free Checker',
  quiz: ' — Free Quiz',
  generator: ' — Free Generator',
  comparison: ' (2026 Guide)',
  template_pack: ' Template',
  mini_saas: '',
  extension: '',
  content_site: '',
};

function makeTitle(opp: Opportunity): string {
  return (opp.title + (TYPE_SUFFIX[opp.artifactType] || '')).slice(0, 68);
}

function makeMeta(opp: Opportunity, topic: string): string {
  const t = topic || opp.title.toLowerCase();
  const word: Record<ArtifactType, string> = {
    calculator: `Free ${t} calculator. Get an instant, accurate result in seconds — no signup.`,
    checker: `Free ${t} checker. Get an instant result in seconds — no signup.`,
    quiz: `Take this free quiz to find the right ${t} for you in under a minute.`,
    generator: `Free ${t} generator — create ready-to-use results instantly. No signup.`,
    comparison: `Our 2026 pick of the best ${t}, compared on value, quality and reviews.`,
    template_pack: `A ready-to-edit ${t} template. Instant download, plain-English guidance.`,
    mini_saas: `A simple tool that handles your ${t} automatically. Try it free.`,
    extension: `A lightweight tool that handles your ${t} automatically. Try it free.`,
    content_site: `Everything you need to know about ${t}, explained simply and quickly.`,
  };
  let m = word[opp.artifactType] || word.calculator;
  if (m.length < 50) m += ' Fast, free and easy to use.';
  return m.slice(0, 158);
}

function makeLead(opp: Opportunity, topic: string): string {
  const t = topic || opp.title.toLowerCase();
  switch (opp.artifactType) {
    case 'calculator':
      return `Work out exactly what you need for your ${t} — instantly and for free.`;
    case 'quiz':
      return `Three quick questions to find the right ${t} for you.`;
    case 'generator':
      return `Generate polished ${t} results in one click.`;
    case 'comparison':
      return `We compared the options so you don't have to. Here are the ${t} picks worth your money.`;
    case 'template_pack':
      return `A professional ${titleCase(t)} template, ready to edit and use today.`;
    case 'mini_saas':
    case 'extension':
      return `Stop doing ${t} by hand. This handles it for you, automatically.`;
    default:
      return `A clear, no-nonsense guide to ${t}.`;
  }
}

function monetization(model: MoneyModel, topic: string): string {
  const t = titleCase(topic || 'options');
  switch (model) {
    case 'affiliate':
      return `<div class="mon"><div class="k">Recommended</div><p style="margin-bottom:10px">Our current top-rated pick for ${t.toLowerCase()}.</p><a class="btn" href="#" rel="nofollow sponsored">See top ${t} →</a></div>`;
    case 'ads':
      return `<div class="mon ad"><div class="k">Advertisement</div>Ad slot</div>`;
    case 'product':
      return `<div class="mon"><div class="k">Instant download</div><p>Secure checkout · 30-day money-back guarantee.</p></div>`;
    case 'lead':
      return `<div class="mon"><div class="k">Get the full breakdown by email</div><form onsubmit="return false" style="display:flex;gap:8px;margin-top:8px"><input type="email" placeholder="you@email.com" style="flex:1"/><button class="btn" type="submit">Send it →</button></form></div>`;
    case 'subscription':
      return `<div class="mon"><div class="k">Be first in line</div><p style="margin-bottom:8px">Join the waitlist for early access and a launch discount.</p><form onsubmit="return false" style="display:flex;gap:8px"><input type="email" placeholder="you@email.com" style="flex:1"/><button class="btn" type="submit">Join waitlist →</button></form></div>`;
  }
}

function jsonLdFor(opp: Opportunity, title: string, meta: string): Record<string, unknown> {
  const map: Record<ArtifactType, string> = {
    calculator: 'WebApplication',
    checker: 'WebApplication',
    quiz: 'WebApplication',
    generator: 'WebApplication',
    mini_saas: 'SoftwareApplication',
    extension: 'SoftwareApplication',
    comparison: 'Article',
    content_site: 'Article',
    template_pack: 'Product',
  };
  const type = map[opp.artifactType];
  const base: Record<string, unknown> = { '@context': 'https://schema.org', '@type': type, name: title, description: meta };
  if (type === 'WebApplication' || type === 'SoftwareApplication') {
    base.applicationCategory = 'UtilitiesApplication';
    base.offers = { '@type': 'Offer', price: '0', priceCurrency: 'USD' };
  }
  if (type === 'Product') base.offers = { '@type': 'Offer', price: '19', priceCurrency: 'USD' };
  return base;
}

/** BUILD — turn a scored Opportunity into a real, self-contained micro-product. */
export async function build(opp: Opportunity): Promise<Artifact> {
  const topic = topicOf(opp.query);
  const widget = await renderWidget(opp);
  const title = makeTitle(opp);
  const metaDescription = makeMeta(opp, topic);

  const html = renderPage({
    title,
    metaDescription,
    h1: title,
    lead: makeLead(opp, topic),
    bodyHtml: widget.bodyHtml,
    scriptJs: widget.scriptJs,
    monetizationHtml: monetization(opp.moneyModel, topic),
    jsonLd: jsonLdFor(opp, title, metaDescription),
    footerNote: opp.artifactType === 'calculator' ? 'Free tool · estimates only.' : 'Free resource.',
  });

  return {
    slug: slugify(opp.query),
    query: opp.query,
    title,
    metaDescription,
    artifactType: opp.artifactType,
    moneyModel: opp.moneyModel,
    interactive: widget.interactive,
    html,
    sizeBytes: Buffer.byteLength(html, 'utf8'),
    score: opp.score,
  };
}
