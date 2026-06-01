import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { plant } from './pipeline.js';

function loadEnv() {
  const path = resolve(process.cwd(), '.env');
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const args = process.argv.slice(2);
const opt = (f: string, d?: string) => {
  const i = args.indexOf(f);
  return i !== -1 && args[i + 1] ? args[i + 1] : d;
};

const useColor = !!process.stdout.isTTY && !process.env.NO_COLOR;
const w = (c: string) => (s: string | number) => (useColor ? `\x1b[${c}m${s}\x1b[0m` : `${s}`);
const bold = w('1'), dim = w('2'), green = w('32'), yellow = w('33'), red = w('31'), cyan = w('36');

async function main() {
  loadEnv();
  const category = opt('--category');
  const top = parseInt(opt('--top', '3')!, 10) || 3;
  const pick = opt('--pick') ? parseInt(opt('--pick')!, 10) : undefined;

  console.log(bold('\n🌱 Plot · PLANT  (HUNT → SCORE → BUILD → GATE → LAUNCH)\n'));
  const run = await plant({ category, top, pick });
  const provider = process.env.OPENAI_API_KEY ? 'OpenAI' : process.env.ANTHROPIC_API_KEY ? 'Claude' : 'LLM';
  console.log(
    dim('scored by: ') +
      (run.scoredBy === 'llm' ? green(`${provider} (LLM judgment)`) : yellow('rules engine')),
  );
  console.log(dim(`planting ${run.results.length} ${run.results.length === 1 ? 'business' : 'businesses'}…\n`));

  let live = 0;
  for (const r of run.results) {
    const { opportunity: o, artifact: a, gate: g, deployment: d } = r;
    const statusTag = d.status === 'live' ? green('● LIVE') : red('✕ GATED');
    if (d.status === 'live') live++;
    console.log(`${statusTag}  ${bold(a.title)}`);
    console.log(`        ${cyan(a.artifactType.replace('_', ' '))} ${dim('·')} ${a.moneyModel} ${dim('·')} opp score ${o.score} ${dim('·')} gate ${g.score}`);
    console.log(`        ${dim('url:')} ${d.url}`);
    if (d.localPath) {
      console.log(`        ${dim('open:')} ${pathToFileURL(d.localPath).href}`);
    }
    const failed = g.issues.filter((i) => !i.ok);
    if (failed.length) {
      console.log(
        `        ${dim('gate notes:')} ` + failed.map((i) => `${i.critical ? red('!') : yellow('~')}${i.check}${i.note ? ` (${i.note})` : ''}`).join(', '),
      );
    }
    console.log('');
  }

  console.log(
    bold(`${live}/${run.results.length} live`) +
      dim(`  ·  files in ./sites/<slug>/index.html  ·  registry in output/deployments.json\n`),
  );
  if (live > 0) {
    console.log(dim('Open any of the "open:" links above in your browser to use the live business.\n'));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
