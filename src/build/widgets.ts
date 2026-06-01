import type { Opportunity } from '../types.js';
import { matchCalculator } from './calculators.js';
import { authorCalculator } from './llmBuild.js';

export interface Widget {
  bodyHtml: string;
  scriptJs?: string;
  interactive: boolean;
}

const TOOL_WORDS = new Set([
  'how', 'much', 'many', 'do', 'i', 'need', 'calculator', 'calc', 'generator', 'maker',
  'free', 'uk', 'us', 'for', 'the', 'a', 'an', 'of', 'best', '2026', '2025', 'vs',
  'finder', 'quiz', 'app', 'tool', 'cost', 'to', 'my', 'your', 'with', 'and',
]);

export function topicOf(query: string): string {
  const words = query.toLowerCase().split(/\s+/).filter((w) => !TOOL_WORDS.has(w));
  return (words.join(' ') || query).trim();
}

function titleCase(s: string): string {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function renderWidget(opp: Opportunity): Promise<Widget> {
  switch (opp.artifactType) {
    case 'calculator':
      return await calculatorWidget(opp);
    case 'quiz':
      return quizWidget(opp);
    case 'generator':
      return generatorWidget(opp);
    case 'comparison':
      return comparisonWidget(opp);
    case 'template_pack':
      return templatePackWidget(opp);
    case 'mini_saas':
    case 'extension':
      return landingWidget(opp);
    default:
      return contentWidget(opp);
  }
}

// ---- calculator (fully interactive) --------------------------------------
async function calculatorWidget(opp: Opportunity): Promise<Widget> {
  const builtin = matchCalculator(opp.query);
  let inputs = builtin.inputs;
  let computeSource = builtin.compute.toString();
  let resultLabel = builtin.resultLabel;
  let intro = builtin.intro;

  // no built-in match → let the LLM author exact logic for this niche
  if (builtin.id === 'generic') {
    const authored = await authorCalculator(opp.query);
    if (authored) {
      inputs = authored.inputs;
      computeSource = authored.computeSource;
      resultLabel = authored.resultLabel;
      intro = authored.intro;
    }
  }

  const script = [
    'var INPUTS = ' + JSON.stringify(inputs) + ';',
    'var RL = ' + JSON.stringify(resultLabel) + ';',
    'var compute = ' + computeSource + ';',
    'var root = document.getElementById("calc");',
    'var out = document.getElementById("result");',
    'function field(i){',
    '  var w=document.createElement("div");w.className="field";',
    '  var l=document.createElement("label");l.innerHTML=i.label+(i.unit?" <span class=\\"unit\\">("+i.unit+")</span>":"");w.appendChild(l);',
    '  var el;',
    '  if(i.type==="select"){el=document.createElement("select");(i.options||[]).forEach(function(o){var op=document.createElement("option");op.value=o.value;op.textContent=o.label;el.appendChild(op);});}',
    '  else{el=document.createElement("input");el.type="number";if(i.min!=null)el.min=i.min;if(i.step!=null)el.step=i.step;el.value=(i.default!=null?i.default:0);}',
    '  el.id="in_"+i.id;el.addEventListener("input",recalc);el.addEventListener("change",recalc);w.appendChild(el);return w;',
    '}',
    'function recalc(){',
    '  var v={};INPUTS.forEach(function(i){var e=document.getElementById("in_"+i.id);var n=parseFloat(e.value);v[i.id]=isNaN(n)?0:n;});',
    '  var r=compute(v);',
    '  var html="<div class=\\"rl\\">"+RL+"</div><div class=\\"big\\">"+(r.unit==="$"?"$":"")+r.value+(r.unit&&r.unit!=="$"?" "+r.unit:"")+"</div>";',
    '  if(r.breakdown&&r.breakdown.length){html+="<div class=\\"breakdown\\">";r.breakdown.forEach(function(b){html+="<div><span>"+b.label+"</span><span>"+b.value+"</span></div>";});html+="</div>";}',
    '  out.innerHTML=html;',
    '}',
    'INPUTS.forEach(function(i){root.appendChild(field(i));});recalc();',
  ].join('\n');
  return {
    interactive: true,
    bodyHtml: `<div class="card"><p style="color:#5b6b7a;margin-bottom:18px">${intro}</p><div id="calc"></div><div id="result" class="result"></div></div>`,
    scriptJs: script,
  };
}

// ---- quiz (interactive) ---------------------------------------------------
function quizWidget(opp: Opportunity): Widget {
  const topic = topicOf(opp.query);
  const qs = [
    { q: `What matters most for your ${topic}?`, opts: ['Comfort', 'Performance', 'Budget'] },
    { q: 'How often will you use it?', opts: ['Daily', 'Weekly', 'Occasionally'] },
    { q: 'Your experience level?', opts: ['Beginner', 'Intermediate', 'Advanced'] },
  ];
  const body = qs
    .map(
      (item, qi) =>
        `<div class="q"><p>${qi + 1}. ${item.q}</p>${item.opts
          .map((o, oi) => `<label><input type="radio" name="q${qi}" value="${oi}"> ${o}</label>`)
          .join('')}</div>`,
    )
    .join('');
  const script = [
    'var btn=document.getElementById("qbtn");var out=document.getElementById("qres");',
    'btn.addEventListener("click",function(){',
    '  var tally=[0,0,0];var answered=0;',
    '  for(var i=0;i<3;i++){var sel=document.querySelector("input[name=q"+i+"]:checked");if(sel){tally[+sel.value]++;answered++;}}',
    '  if(answered<3){out.innerHTML="Please answer all three questions.";return;}',
    '  var best=tally.indexOf(Math.max.apply(null,tally));',
    '  var picks=["the best-value option","the top performer","the budget pick"];',
    '  out.innerHTML="<div class=\\"rl\\">Your match</div><div class=\\"big\\" style=\\"font-size:24px\\">We recommend "+picks[best]+".</div><p style=\\"margin-top:8px;color:#5b6b7a\\">See our current pick below.</p>";',
    '});',
  ].join('\n');
  return {
    interactive: true,
    bodyHtml: `<div class="card"><p style="color:#5b6b7a;margin-bottom:18px">Answer 3 quick questions to find your ideal ${topic}.</p>${body}<button class="btn" id="qbtn" type="button">Show my match →</button><div id="qres" class="result" style="margin-top:18px"></div></div>`,
    scriptJs: script,
  };
}

// ---- generator (interactive) ---------------------------------------------
function generatorWidget(opp: Opportunity): Widget {
  const topic = topicOf(opp.query);
  const script = [
    'var btn=document.getElementById("gbtn");var inp=document.getElementById("ginp");var out=document.getElementById("gout");',
    'var T=["✨ {x} — curated with care. DM to bundle!","{x} done right. Fast replies, happy customers 💌","Your go-to for {x}. New drops weekly 🔁","Quality {x}, honest prices. Tap to shop 🛍️"];',
    'btn.addEventListener("click",function(){',
    '  var x=(inp.value||"").trim();if(!x){out.innerHTML="Type a few words to generate.";return;}',
    '  var html="";for(var i=0;i<3;i++){html+="<div style=\\"padding:10px 0;border-top:1px dashed #e6e9ee\\">"+T[(i)%T.length].replace("{x}",x)+"</div>";}',
    '  out.innerHTML=html;',
    '});',
  ].join('\n');
  return {
    interactive: true,
    bodyHtml: `<div class="card"><p style="color:#5b6b7a;margin-bottom:14px">Enter your ${topic} keywords and generate ready-to-use variations.</p><div class="field"><input id="ginp" placeholder="e.g. vintage denim, fast shipping"/></div><button class="btn" id="gbtn" type="button">Generate →</button><div id="gout" class="result" style="margin-top:16px"></div></div>`,
    scriptJs: script,
  };
}

// ---- comparison (static, substantial) ------------------------------------
function comparisonWidget(opp: Opportunity): Widget {
  const topic = titleCase(topicOf(opp.query));
  return {
    interactive: false,
    bodyHtml: `<div class="card"><table class="cmp"><thead><tr><th>${topic} option</th><th>Best for</th><th>Rating</th><th></th></tr></thead><tbody>
      <tr><td><strong>Top Pick</strong></td><td>Most people</td><td>★★★★★</td><td><a class="btn" href="#" rel="nofollow sponsored">Check price</a></td></tr>
      <tr><td>Best Value</td><td>Budget</td><td>★★★★☆</td><td><a class="btn" href="#" rel="nofollow sponsored">Check price</a></td></tr>
      <tr><td>Premium</td><td>Enthusiasts</td><td>★★★★☆</td><td><a class="btn" href="#" rel="nofollow sponsored">Check price</a></td></tr>
    </tbody></table></div>
    <div class="section"><h2>How we compared</h2><p>We weighed ${topic.toLowerCase()} on value, reliability and user reviews to surface the picks most buyers are happy with. Prices update via our partners.</p></div>`,
  };
}

// ---- template pack (static, product) -------------------------------------
function templatePackWidget(opp: Opportunity): Widget {
  const topic = titleCase(topicOf(opp.query));
  return {
    interactive: false,
    bodyHtml: `<div class="card"><h2 style="font-family:'Fraunces',Georgia,serif;font-size:24px;margin-bottom:10px">The ${topic} Pack</h2>
    <p style="color:#5b6b7a">Everything you need, ready to edit. Instant download.</p>
    <ul style="margin:16px 0 18px 18px;color:#33414f"><li>Professionally written ${topic.toLowerCase()} template</li><li>Editable in Google Docs &amp; Word</li><li>Plain-English guidance notes</li><li>Lifetime updates</li></ul>
    <a class="btn" href="#" rel="nofollow sponsored">Get the pack — $19 →</a></div>`,
  };
}

// ---- mini_saas / extension landing (static, lead/subscription) -----------
function landingWidget(opp: Opportunity): Widget {
  const topic = titleCase(topicOf(opp.query));
  return {
    interactive: false,
    bodyHtml: `<div class="card"><p style="color:#5b6b7a;margin-bottom:14px">A focused tool that handles your ${topic.toLowerCase()} so you don't have to.</p>
    <ul style="margin:0 0 18px 18px;color:#33414f"><li>Set up in under a minute</li><li>Works automatically in the background</li><li>No spreadsheets, no fuss</li></ul></div>
    <div class="section"><h2>Why it helps</h2><p>${topic} is fiddly and easy to get wrong. This does it consistently, every time, so you can get back to the work that matters.</p></div>`,
  };
}

// ---- content site (static, ads/affiliate) --------------------------------
function contentWidget(opp: Opportunity): Widget {
  const topic = titleCase(topicOf(opp.query));
  return {
    interactive: false,
    bodyHtml: `<div class="section"><h2>What you need to know about ${topic.toLowerCase()}</h2><p>Getting ${topic.toLowerCase()} right comes down to a few simple things most guides overcomplicate. Here's the short version.</p></div>
    <div class="section"><h2>The quick answer</h2><p>Start with the basics, avoid the common mistakes below, and you'll get a result you're happy with without overspending.</p></div>
    <div class="section"><h2>Common mistakes</h2><p>Rushing the prep, ignoring the measurements, and buying the wrong amount are the three things that trip people up most often.</p></div>`,
  };
}
