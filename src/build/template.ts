// The page shell every generated business is rendered into.
// Clean, fast, trustworthy — quality is the moat (the GATE rejects slop).

export interface PageOptions {
  title: string;
  metaDescription: string;
  h1: string;
  lead: string;
  bodyHtml: string;
  scriptJs?: string;
  monetizationHtml: string;
  jsonLd?: Record<string, unknown>;
  footerNote?: string;
}

const CSS = `
:root{--ink:#1b2430;--muted:#5b6b7a;--line:#e6e9ee;--bg:#fbfcfd;--card:#fff;--accent:#1f7a5a;--accent-d:#155c43;--shadow:0 1px 2px rgba(20,30,45,.04),0 12px 28px -16px rgba(20,30,45,.25)}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Hanken Grotesk',system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--ink);line-height:1.55;-webkit-font-smoothing:antialiased}
.wrap{max-width:720px;margin:0 auto;padding:40px 20px 80px}
header.site{margin-bottom:28px}
h1{font-family:'Fraunces',Georgia,serif;font-weight:600;font-size:34px;line-height:1.12;letter-spacing:-.02em;margin-bottom:10px}
.lead{color:var(--muted);font-size:17px;max-width:60ch}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;box-shadow:var(--shadow);padding:24px;margin:24px 0}
.field{margin-bottom:16px}
.field label{display:block;font-weight:600;font-size:14px;margin-bottom:6px}
.field .unit{color:var(--muted);font-weight:400}
input,select{width:100%;font:inherit;font-size:16px;padding:12px 14px;border:1.5px solid var(--line);border-radius:10px;background:#fff;outline:none;transition:.15s}
input:focus,select:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(31,122,90,.12)}
.result{margin-top:8px;padding:20px;border-radius:12px;background:#f1f8f4;border:1px solid #d6ebdf}
.result .big{font-family:'Fraunces',Georgia,serif;font-size:36px;font-weight:600;color:var(--accent-d);line-height:1}
.result .rl{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin-bottom:4px}
.breakdown{margin-top:14px;display:grid;gap:6px}
.breakdown div{display:flex;justify-content:space-between;font-size:14px;color:var(--muted);border-top:1px dashed var(--line);padding-top:6px}
.btn{display:inline-block;font:inherit;font-weight:700;font-size:15px;background:var(--accent);color:#fff;border:none;border-radius:999px;padding:12px 22px;cursor:pointer;text-decoration:none;transition:.15s}
.btn:hover{background:var(--accent-d)}
.mon{margin:24px 0;padding:18px 20px;border:1px solid var(--line);border-radius:14px;background:#fff}
.mon .k{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin-bottom:8px}
.mon.ad{background:repeating-linear-gradient(45deg,#fafbfc,#fafbfc 10px,#f4f6f8 10px,#f4f6f8 20px);text-align:center;color:var(--muted)}
.section{margin:22px 0}
.section h2{font-family:'Fraunces',Georgia,serif;font-size:22px;font-weight:600;margin-bottom:8px}
.section p{color:#33414f}
table.cmp{width:100%;border-collapse:collapse;font-size:15px}
table.cmp th,table.cmp td{padding:10px 12px;border-bottom:1px solid var(--line);text-align:left}
table.cmp th{background:#f6f8fa;font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)}
.faq dt{font-weight:600;margin-top:14px}
.faq dd{color:var(--muted);margin-top:4px}
footer.site{margin-top:40px;padding-top:18px;border-top:1px solid var(--line);color:var(--muted);font-size:13px}
.q{margin-bottom:14px}
.q p{font-weight:600;margin-bottom:6px}
.q label{display:block;padding:8px 0;cursor:pointer}
`;

export function renderPage(o: PageOptions): string {
  const jsonLd = o.jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(o.jsonLd)}</script>`
    : '';
  const script = o.scriptJs ? `<script>\n${o.scriptJs}\n</script>` : '';
  // analytics beacon (WATCH) — stub endpoint, swapped for real ingest later
  const beacon = `<script>(function(){try{var d=JSON.stringify({e:'view',p:location.pathname,t:Date.now()});navigator.sendBeacon&&navigator.sendBeacon('/__plot/signal',d);}catch(e){}})();</script>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.metaDescription)}"/>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Hanken+Grotesk:wght@400;600;700&display=swap" rel="stylesheet">
<style>${CSS}</style>
${jsonLd}
</head>
<body>
<div class="wrap">
  <header class="site">
    <h1>${esc(o.h1)}</h1>
    <p class="lead">${esc(o.lead)}</p>
  </header>
  ${o.bodyHtml}
  ${o.monetizationHtml}
  <footer class="site">${esc(o.footerNote ?? 'Free tool · estimates only.')} · © ${new Date().getFullYear()}</footer>
</div>
${script}
${beacon}
</body>
</html>`;
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
