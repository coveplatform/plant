import http from 'node:http';
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { plant } from './pipeline.js';
import { llmProvider, providerName } from './llm.js';
import type { Deployment } from './launch/index.js';

// --- tiny .env loader ------------------------------------------------------
(function loadEnv() {
  const path = resolve(process.cwd(), '.env');
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
})();

const PORT = parseInt(process.env.PORT || '4321', 10);
const ROOT = process.cwd();
const SIGNALS = resolve(ROOT, 'output', 'signals.json');
const DEPLOYMENTS = resolve(ROOT, 'output', 'deployments.json');
const APP_HTML = resolve(ROOT, 'public', 'app.html');

type SignalStore = Record<string, { views: number }>;

function readJson<T>(p: string, def: T): T {
  if (!existsSync(p)) return def;
  try {
    return JSON.parse(readFileSync(p, 'utf8')) as T;
  } catch {
    return def;
  }
}
function writeJson(p: string, o: unknown) {
  mkdirSync(resolve(ROOT, 'output'), { recursive: true });
  writeFileSync(p, JSON.stringify(o, null, 2));
}

// stable pseudo-random in [0,1) from a string
function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

// illustrative conversion rates + value-per-conversion by money model
const CONV: Record<string, { rate: number; val: number }> = {
  lead: { rate: 0.05, val: 8 },
  affiliate: { rate: 0.02, val: 3 },
  subscription: { rate: 0.03, val: 19 },
  product: { rate: 0.015, val: 19 },
  ads: { rate: 0.09, val: 0.4 },
};

function enrich(dep: Deployment, signals: SignalStore) {
  const realViews = signals[dep.slug]?.views || 0;
  // simulated organic baseline so the garden is alive; real beacon views add on top
  const base = dep.status === 'live' ? Math.floor(hashStr(dep.slug) * dep.gateScore * 6) + Math.floor(dep.gateScore / 2) : 0;
  const visits = realViews + base;
  const c = CONV[dep.moneyModel] || CONV.affiliate;
  const conversions = Math.floor(visits * c.rate);
  const revenue = Math.round(conversions * c.val * 100) / 100;
  const stage =
    dep.status !== 'live' ? 'composted' : visits < 10 ? 'sprout' : visits < 80 ? 'growing' : visits < 300 ? 'bud' : 'bloom';
  return { ...dep, visits, realViews, conversions, revenue, stage };
}

// --- helpers ---------------------------------------------------------------
function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((res) => {
    let b = '';
    req.on('data', (c) => (b += c));
    req.on('end', () => res(b));
  });
}
function sendJson(res: http.ServerResponse, code: number, obj: unknown) {
  const s = JSON.stringify(obj);
  res.writeHead(code, { 'content-type': 'application/json', 'content-length': Buffer.byteLength(s) });
  res.end(s);
}
function sendText(res: http.ServerResponse, code: number, body: string, type = 'text/plain') {
  res.writeHead(code, { 'content-type': type });
  res.end(body);
}

// --- server ----------------------------------------------------------------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const path = url.pathname;
  const method = req.method || 'GET';

  try {
    // dashboard
    if (method === 'GET' && (path === '/' || path === '/index.html')) {
      if (!existsSync(APP_HTML)) return sendText(res, 500, 'public/app.html missing');
      return sendText(res, 200, readFileSync(APP_HTML, 'utf8'), 'text/html; charset=utf-8');
    }

    // garden state
    if (method === 'GET' && path === '/api/garden') {
      const deployments = readJson<Deployment[]>(DEPLOYMENTS, []);
      const signals = readJson<SignalStore>(SIGNALS, {});
      const businesses = deployments.map((d) => enrich(d, signals)).sort((a, b) => b.revenue - a.revenue);
      const live = businesses.filter((b) => b.status === 'live');
      const summary = {
        total: businesses.length,
        live: live.length,
        visits: live.reduce((s, b) => s + b.visits, 0),
        revenue: Math.round(live.reduce((s, b) => s + b.revenue, 0) * 100) / 100,
        scoredBy: llmProvider() ? 'llm' : 'rules',
        provider: providerName(),
      };
      return sendJson(res, 200, { businesses, summary });
    }

    // plant a seed
    if (method === 'POST' && path === '/api/plant') {
      const body = JSON.parse((await readBody(req)) || '{}');
      const category = body.mode === 'steer' && body.category ? String(body.category) : undefined;
      const deployments = readJson<Deployment[]>(DEPLOYMENTS, []);
      const exclude = deployments.map((d) => d.slug);

      const run = await plant({ category, top: 1, exclude });
      if (!run.results.length) {
        return sendJson(res, 200, { ok: false, reason: 'no_opportunity', message: 'No fresh opportunities left in that category — try another, or "just go".' });
      }
      const r = run.results[0];
      return sendJson(res, 200, {
        ok: true,
        scoredBy: run.scoredBy,
        business: {
          title: r.artifact.title,
          slug: r.deployment.slug,
          url: r.deployment.url,
          localUrl: r.deployment.status === 'live' ? `/sites/${r.deployment.slug}/` : null,
          artifactType: r.artifact.artifactType,
          moneyModel: r.artifact.moneyModel,
          status: r.deployment.status,
          gateScore: r.gate.score,
          oppScore: r.opportunity.score,
          why: r.opportunity.why,
          category: r.opportunity.category,
        },
      });
    }

    // analytics beacon from generated sites (real WATCH signal)
    if (method === 'POST' && path === '/__plot/signal') {
      const body = await readBody(req);
      try {
        const data = JSON.parse(body);
        const m = String(data.p || '').match(/\/sites\/([^/]+)/);
        if (m) {
          const signals = readJson<SignalStore>(SIGNALS, {});
          signals[m[1]] = { views: (signals[m[1]]?.views || 0) + 1 };
          writeJson(SIGNALS, signals);
        }
      } catch {
        /* ignore malformed beacons */
      }
      res.writeHead(204);
      return res.end();
    }

    // serve generated business sites
    if (method === 'GET' && path.startsWith('/sites/')) {
      const m = path.match(/^\/sites\/([^/]+)\/?(.*)$/);
      if (m) {
        const slug = m[1];
        const file = resolve(ROOT, 'sites', slug, m[2] && m[2] !== '' ? m[2] : 'index.html');
        if (existsSync(file) && file.startsWith(resolve(ROOT, 'sites'))) {
          const type = file.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/plain';
          return sendText(res, 200, readFileSync(file, 'utf8'), type);
        }
      }
      return sendText(res, 404, 'Not found');
    }

    return sendText(res, 404, 'Not found');
  } catch (e) {
    return sendJson(res, 500, { error: (e as Error).message });
  }
});

server.listen(PORT, () => {
  console.log(`\n🌱 Plot dashboard running at  http://localhost:${PORT}\n`);
  console.log(`   scoring: ${llmProvider() ? providerName() + ' (LLM)' : 'rules engine (no API key)'}`);
  console.log(`   open the URL above, then click "Plant a seed".\n`);
});
