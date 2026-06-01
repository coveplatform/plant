import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Artifact } from '../build/index.js';
import type { GateResult } from '../gate/index.js';

export interface Deployment {
  slug: string;
  title: string;
  url: string;
  localPath: string | null;
  status: 'live' | 'gated';
  gateScore: number;
  artifactType: string;
  moneyModel: string;
  deployedAt: string;
}

const SITES_DIR = resolve(process.cwd(), 'sites');
const REGISTRY = resolve(process.cwd(), 'output', 'deployments.json');

/**
 * LAUNCH — publish a gated artifact.
 * Today: writes a real, openable HTML file locally and registers a mock URL.
 * Later: swap the file-write for a Cloudflare/Vercel deploy API call.
 */
export function launch(a: Artifact, g: GateResult): Deployment {
  const url = `https://${a.slug}.plotsites.app`;
  const base: Deployment = {
    slug: a.slug,
    title: a.title,
    url,
    localPath: null,
    status: g.pass ? 'live' : 'gated',
    gateScore: g.score,
    artifactType: a.artifactType,
    moneyModel: a.moneyModel,
    deployedAt: new Date().toISOString(),
  };

  if (g.pass) {
    const dir = resolve(SITES_DIR, a.slug);
    mkdirSync(dir, { recursive: true });
    const file = resolve(dir, 'index.html');
    writeFileSync(file, a.html, 'utf8');
    base.localPath = file;
  }

  // append to deployments registry
  mkdirSync(resolve(process.cwd(), 'output'), { recursive: true });
  let registry: Deployment[] = [];
  if (existsSync(REGISTRY)) {
    try {
      registry = JSON.parse(readFileSync(REGISTRY, 'utf8'));
    } catch {
      registry = [];
    }
  }
  registry = registry.filter((d) => d.slug !== base.slug);
  registry.push(base);
  writeFileSync(REGISTRY, JSON.stringify(registry, null, 2));

  return base;
}
