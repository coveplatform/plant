import type { Artifact } from '../build/index.js';

export interface GateIssue {
  check: string;
  ok: boolean;
  critical: boolean;
  note?: string;
}
export interface GateResult {
  pass: boolean;
  score: number;
  issues: GateIssue[];
}

function visibleTextLength(html: string): number {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim().length;
}

function scriptsValid(html: string): { ok: boolean; note?: string } {
  const re = /<script([^>]*)>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const attrs = m[1];
    const code = m[2].trim();
    // skip non-JS script blocks (e.g. application/ld+json schema)
    const typeMatch = attrs.match(/type\s*=\s*["']([^"']+)["']/i);
    const type = typeMatch ? typeMatch[1].toLowerCase() : '';
    if (type && !/javascript|module/.test(type)) continue;
    if (!code) continue;
    try {
      // compile-only: catches syntax errors without executing browser code
      new Function(code);
    } catch (e) {
      return { ok: false, note: (e as Error).message };
    }
  }
  return { ok: true };
}

/** GATE — quality control. Rejects slop before it ever launches. */
export function gate(a: Artifact): GateResult {
  const html = a.html;
  const textLen = visibleTextLength(html);
  const js = scriptsValid(html);

  const substantial = a.interactive ? /<script/i.test(html) : textLen > 600;

  const issues: GateIssue[] = [
    { check: 'title length (10–68)', ok: a.title.length >= 10 && a.title.length <= 68, critical: false },
    { check: 'meta description (50–160)', ok: a.metaDescription.length >= 50 && a.metaDescription.length <= 160, critical: false },
    { check: 'has <h1>', ok: /<h1[\s>]/i.test(html), critical: true },
    {
      check: a.interactive ? 'interactive logic present' : 'substantial content (>600 chars)',
      ok: substantial,
      critical: true,
      note: a.interactive ? undefined : `${textLen} chars`,
    },
    { check: 'javascript compiles', ok: js.ok, critical: true, note: js.note },
    { check: 'has monetization', ok: /class="mon|rel="nofollow sponsored"|type="email"/i.test(html), critical: false },
    { check: 'has analytics beacon', ok: /__plot\/signal/.test(html), critical: false },
    { check: 'size sane (1.5k–200k)', ok: a.sizeBytes >= 1500 && a.sizeBytes <= 200000, critical: false, note: `${a.sizeBytes}b` },
  ];

  const score = Math.round((issues.filter((i) => i.ok).length / issues.length) * 100);
  const criticalsOk = issues.filter((i) => i.critical).every((i) => i.ok);
  const pass = score >= 70 && criticalsOk;

  return { pass, score, issues };
}
