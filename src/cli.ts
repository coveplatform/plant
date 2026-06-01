import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { hunt, availableCategories } from './hunt/index.js';
import { score } from './score/index.js';
import type { Opportunity } from './types.js';

// --- tiny .env loader (no dependency) -------------------------------------
function loadEnv() {
  const path = resolve(process.cwd(), '.env');
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

// --- args -----------------------------------------------------------------
const args = process.argv.slice(2);
const has = (f: string) => args.includes(f);
const opt = (f: string, d?: string) => {
  const i = args.indexOf(f);
  return i !== -1 && args[i + 1] ? args[i + 1] : d;
};

// --- color helpers --------------------------------------------------------
const useColor = !!process.stdout.isTTY && !process.env.NO_COLOR;
const wrap = (code: string) => (s: string | number) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : `${s}`);
const bold = wrap('1');
const dim = wrap('2');
const green = wrap('32');
const yellow = wrap('33');
const cyan = wrap('36');
const magenta = wrap('35');

function scoreColor(n: number) {
  return n >= 70 ? green(n) : n >= 55 ? yellow(n) : dim(n);
}
function bar(n: number) {
  const filled = Math.round((n / 100) * 14);
  return (useColor ? (n >= 70 ? '\x1b[32m' : n >= 55 ? '\x1b[33m' : '\x1b[2m') : '') +
    '█'.repeat(filled) + '░'.repeat(14 - filled) + (useColor ? '\x1b[0m' : '');
}

function printOpportunity(o: Opportunity, rank: number) {
  const s = o.subScores;
  console.log(
    `${bold(`#${rank}`)}  ${bar(o.score)} ${scoreColor(o.score)}  ${bold(o.title)}  ${dim(`[${o.category}]`)}`,
  );
  console.log(
    `      ${cyan(o.artifactType.replace('_', ' '))} ${dim('·')} ${magenta(o.moneyModel)} ${dim('·')} ${o.audience} ${dim('·')} conf ${o.confidence}`,
  );
  console.log(
    dim(`      demand ${s.demand}  win ${s.winnability}  money ${s.monetizability}  value ${s.value}  build ${s.buildFeasibility}`),
  );
  const trend = o.metrics.trendVelocity >= 0.1 ? ` · +${Math.round(o.metrics.trendVelocity * 100)}%` : '';
  console.log(dim(`      ${o.metrics.monthlyVolume.toLocaleString()}/mo · difficulty ${o.metrics.difficulty}${trend}`));
  console.log(`      ${dim('why:')} ${o.why}`);
  console.log('');
}

async function main() {
  loadEnv();

  if (has('--list')) {
    console.log(bold('\nSample categories:'));
    for (const c of availableCategories()) console.log(`  · ${c}`);
    console.log(dim('\nrun: npm run hunt -- --category "ecommerce" --top 8\n'));
    return;
  }

  const category = opt('--category') ?? (has('--all') ? 'all' : 'all');
  const top = Math.max(1, parseInt(opt('--top', '8')!, 10) || 8);

  const candidates = await hunt(category);
  if (candidates.length === 0) {
    console.log(yellow(`\nNo demand found for "${category}".`));
    console.log(dim('Try --list to see sample categories.\n'));
    return;
  }

  console.log(bold(`\n🌱 Plot · HUNT + SCORE`));
  console.log(
    dim(
      `category: ${category}  ·  candidates found: ${candidates.length}  ·  scoring…`,
    ),
  );

  const { opportunities, scoredBy } = await score(candidates);

  const provider = process.env.OPENAI_API_KEY ? 'OpenAI' : process.env.ANTHROPIC_API_KEY ? 'Claude' : 'LLM';
  console.log(
    dim(`scored by: `) +
      (scoredBy === 'llm' ? green(`${provider} (LLM judgment)`) : yellow('rules engine (no API key — add one for LLM judgment)')),
  );
  console.log(bold(`\nTop ${Math.min(top, opportunities.length)} opportunities:\n`));

  opportunities.slice(0, top).forEach((o, i) => printOpportunity(o, i + 1));

  // write full results
  const outDir = resolve(process.cwd(), 'output');
  mkdirSync(outDir, { recursive: true });
  const safe = category.replace(/[^a-z0-9-]/gi, '_');
  const file = resolve(outDir, `opportunities-${safe}.json`);
  writeFileSync(
    file,
    JSON.stringify({ category, scoredBy, generatedAt: new Date().toISOString(), opportunities }, null, 2),
  );
  console.log(dim(`Full ranked results (${opportunities.length}) written to output/opportunities-${safe}.json\n`));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
