// teach-group (R16-01): open Teach issues in -> cards grouped by MECHANIC -> one suggested Teach session per group (Markdown out). Tool only, no change to sim.js.
// The mechanic of a card comes from its probe verdicts (tools/engine/card-verdicts.js): the gap lines first (SILENT/ERROR/IGNORED/UNREAD/PARTIAL/...), else the lines the probe
// could not exercise (WAIT/NOOP/PROBE-LIMIT). Each such line is read for a keyword / ability shape (MECHANICS below, first match wins); a card with several takes its first
// line's mechanic. Cards that read ok are listed as "skip", cards not found as "ask", so MAIN sees at a glance what needs a session.
//
// API
//   fetchOpenTeachIssues({ repo, token, fetchImpl, apiBase }) -> [{ number, title, body }]   open issues whose title starts "Teach:" (GitHub API; pull requests skipped; paged)
//   mechanicOf(lines)       -> { key, label }       lines = [{ line, verdict }] of one card
//   groupCards(issues, opts) -> { groups:[{ key, label, cards:[{ name, issues, status, lines }], sessions:[[card...]] }], skip:[card], ask:[card], counts }
//        issues = [{ number, title, body }]; opts.verdicts = precomputed verdictsFor() result (tests), opts.maxCards = cards per session (default 8)
//   toMarkdown(grouping, opts) -> string
//   skeletonFor(cardNames, { task, verdicts }) -> string   the test file tools/new-card-test.js writes (called through its CLI with --stdout), with each card's gap lines added as comments
//   startCommand(cardNames, task) -> string                the shell line that writes the skeleton (card names come from the database match, quoted)
// CLI: node tools/engine/teach-group.js --issues FILE.json [--md OUT] [--json OUT] [--skeleton DIR]     FILE = [{ number, title, body }]
//      node tools/engine/teach-group.js --repo owner/name [...]      (GITHUB_TOKEN optional for a public repo)
const fs = require('fs'), path = require('path'), cp = require('child_process');
const V = require('./card-verdicts.js');
const ROOT = path.join(__dirname, '..', '..');

// first match wins; the label is what MAIN reads, the key is stable (a session title / branch suffix)
const MECHANICS = [
  ['saga', 'Saga chapters', /^(?:[IVX]+(?:, [IVX]+)*\s*[—-]|read ahead)/i],
  ['saddle-crew', 'Saddle / crew / vehicles', /\b(?:saddle|saddled|crew|vehicle)\b/i],
  ['x-cost', 'X in a cost or effect', /\{X\}|\bwhere X is\b|\bvalue of X\b/],
  ['copy', 'Copy a spell / permanent', /\bcopy\b|\bcopies\b/i],
  ['cast-from-elsewhere', 'Cast or play from exile / graveyard / library top', /\b(?:cast|play)\b[^.]*\bfrom\b[^.]*\b(?:exile|graveyard|library|top of)|\bmay (?:cast|play) (?:it|that card|them)|without paying (?:its|their) mana cost/i],
  ['modal-choice', 'Choose one / modes / "choose a ..." (not a target)', /\bchoose (?:one|two|three|a|an|up to)\b|\bmay choose\b|\bdefending player chooses\b|\bchooses? (?:a|an|one)\b/i],
  ['tutor-library', 'Library search, reveal, look at the top', /\bsearch (?:your|target|its owner's) library|\breveal cards from the top\b|\blook at the top\b|\bscry\b|\bsurveil\b|\bmill\b/i],
  ['counters', 'Counters on permanents or players', /\bcounters?\b/i],
  ['tokens', 'Create tokens', /\bcreate\b[^.]*\btokens?\b|\btokens? (?:you control|with)\b/i],
  ['combat-trigger', 'Attack / block / combat-damage triggers', /\bwhenever\b[^.]*\b(?:attacks|blocks|deals combat damage|is blocked)\b|\bat the beginning of (?:combat|the declare)/i],
  ['targeted-spell', 'Targeted spell or ability', /\btarget\b/i],
  ['continuous-static', 'Continuous / static effect (anthem, cost change, color, keywords)', /\b(?:get|gets|have|has)\b[^.]*(?:\+\d|\bkeyword|\bflying|\btrample|\bhexproof|\bcolors?\b)|\bcosts? \{?\d*\}? ?(?:less|more)\b|\bas long as\b|\bare (?:all )?colors?\b/i],
  ['triggered', 'Other triggered ability', /^(?:whenever|when|at the beginning of)\b/i],
  ['activated', 'Other activated ability', /^[^"]{1,60}:\s/],
  ['keyword', 'Keyword ability', /^[A-Z][a-z]+(?: \d+| \{[^}]+\})?(?:,\s*[A-Za-z ]+)*$/],
];
const NEED = ['SILENT', 'ERROR', 'PLAY-PERMISSION', 'IGNORED', 'UNREAD', 'PARTIAL', 'HANG', 'NO-RESOLVE'], WATCH = ['WAIT', 'NOOP', 'PROBE-LIMIT'];

function mechanicOf(lines) {
  const pick = vs => (lines || []).filter(l => vs.includes(l.verdict));
  const rows = pick(NEED).length ? pick(NEED) : pick(WATCH);
  for (const l of rows) { for (const [key, label, re] of MECHANICS) if (re.test(String(l.line || '').trim())) return { key, label }; }
  const v = rows[0] && rows[0].verdict;
  return v ? { key: 'other-' + v.toLowerCase(), label: 'Other (' + v + ' line, no mechanic keyword)' } : { key: 'none', label: 'No problem line' };
}

async function fetchOpenTeachIssues(o) {
  const f = o.fetchImpl || fetch, base = o.apiBase || 'https://api.github.com', out = [];
  if (!/^[\w.-]+\/[\w.-]+$/.test(o.repo || '') || /(^|\/)\.\.?(\/|$)/.test(o.repo)) throw new Error('bad repo');
  const h = { Accept: 'application/vnd.github+json', 'User-Agent': 'ICEYfish-teach-group' }; if (o.token) h.Authorization = 'Bearer ' + o.token;
  for (let page = 1; page <= 10; page++) {
    const r = await f(`${base}/repos/${o.repo}/issues?state=open&per_page=100&page=${page}`, { headers: h });
    if (!r.ok) throw new Error('list issues: HTTP ' + r.status);
    const rows = await r.json();
    for (const i of rows) if (!i.pull_request && /^\s*teach:/i.test(i.title || '')) out.push({ number: i.number, title: i.title, body: i.body || '' });
    if (rows.length < 100) break;
  }
  return out;
}

function groupCards(issues, opts) {
  opts = opts || {}; const max = opts.maxCards || 8;
  const asked = new Map();                               // requested name -> [issue numbers]
  for (const is of issues) {
    let names = V.parseTeachIssue(is.body).map(x => x.name); if (!names.length) names = V.parseTitleNames(is.title);
    for (const n of names) { if (!asked.has(n)) asked.set(n, []); if (!asked.get(n).includes(is.number)) asked.get(n).push(is.number); }
  }
  const res = opts.verdicts || V.verdictsFor([...asked.keys()]);
  const by = new Map(); const skip = [], ask = [], seen = new Set();
  for (const c of res.cards) {
    const nums = asked.get(c.requested) || [];
    if (c.status === 'not-found') { ask.push({ name: c.requested, issues: nums }); continue; }
    if (seen.has(c.name)) continue; seen.add(c.name);
    const card = { name: c.name, issues: nums, status: c.status, lines: c.lines.filter(l => NEED.includes(l.verdict) || WATCH.includes(l.verdict)) };
    if (c.status === 'ok') { skip.push(card); continue; }
    const m = mechanicOf(c.lines);
    if (!by.has(m.key)) by.set(m.key, { key: m.key, label: m.label, cards: [] });
    by.get(m.key).cards.push(card);
  }
  const groups = [...by.values()].sort((a, b) => b.cards.length - a.cards.length || a.key.localeCompare(b.key));
  for (const g of groups) { g.cards.sort((a, b) => (a.status === 'gap' ? 0 : 1) - (b.status === 'gap' ? 0 : 1) || a.name.localeCompare(b.name)); g.sessions = []; for (let i = 0; i < g.cards.length; i += max) g.sessions.push(g.cards.slice(i, i + max).map(c => c.name)); }
  return { groups, skip, ask, counts: { groups: groups.length, cards: groups.reduce((n, g) => n + g.cards.length, 0), skip: skip.length, ask: ask.length, sessions: groups.reduce((n, g) => n + g.sessions.length, 0) } };
}

const esc = s => String(s).replace(/[\\`*_{}\[\]<>#|]/g, '\\$&').replace(/@/g, '@\u200b').replace(/\n/g, ' ');
const refs = nums => nums.map(n => '#' + n).join(' ');
const startCommand = V.startCommand;
function toMarkdown(g, opts) {
  opts = opts || {}; const o = ['# Teach requests grouped by mechanic', ''];
  o.push(`${g.counts.cards} card(s) to teach in ${g.counts.groups} mechanic group(s), ${g.counts.sessions} suggested Teach session(s); ${g.counts.skip} read ok (skip), ${g.counts.ask} not found (ask).`, '');
  g.groups.forEach((gr, gi) => {
    o.push(`## ${gi + 1}. ${esc(gr.label)} (${gr.cards.length} card${gr.cards.length > 1 ? 's' : ''})`, '');
    for (const c of gr.cards) { o.push(`- **${esc(c.name)}** ${refs(c.issues)}: ${c.status === 'gap' ? 'real gap' : 'lines not exercised by the probe'}`); for (const l of c.lines) o.push(`  - ${l.verdict}: ${esc(String(l.line).slice(0, 140))}`); }
    gr.sessions.forEach((s, si) => { o.push('', `Suggested session ${gi + 1}${gr.sessions.length > 1 ? String.fromCharCode(97 + si) : ''}: ${s.length} card(s).`, '```', startCommand(s, 'teach-' + gr.key), '```'); });
    o.push('');
  });
  if (g.skip.length) o.push('## Skip (every line reads ok: re-test in the app, then close with the probe evidence)', '', ...g.skip.map(c => `- ${esc(c.name)} ${refs(c.issues)}`), '');
  if (g.ask.length) o.push('## Ask the requester (card not found: exact name / set needed)', '', ...g.ask.map(c => `- ${esc(c.name)} ${refs(c.issues)}`), '');
  return o.join('\n');
}

// the skeleton: tools/new-card-test.js (A6) writes the six-mode blocks and probes the question kinds; the verdicts add each card's gap lines as comments so the author starts from them
function skeletonFor(names, o) {
  o = o || {}; const task = o.task || 'teach-NNN';
  const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools', 'new-card-test.js'), ...names, '--task', task, '--stdout'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error('new-card-test.js failed: ' + String(r.stderr).split('\n').filter(Boolean).slice(-2).join(' | '));
  let t = r.stdout; const res = o.verdicts || V.verdictsFor(names);
  for (const c of res.cards) {
    if (!c.name) continue; const bad = c.lines.filter(l => NEED.includes(l.verdict) || WATCH.includes(l.verdict)); if (!bad.length) continue;
    const head = '// ---- ' + c.name + ':', at = t.indexOf(head); if (at < 0) continue;
    const eol = t.indexOf('\n', at);
    t = t.slice(0, eol + 1) + bad.map(l => '// verdict ' + l.verdict + ': ' + String(l.line).replace(/\s+/g, ' ').slice(0, 160)).join('\n') + '\n' + t.slice(eol + 1);
  }
  return t;
}

module.exports = { MECHANICS, mechanicOf, fetchOpenTeachIssues, groupCards, toMarkdown, skeletonFor, startCommand };
if (require.main === module) {
  const a = process.argv.slice(2), arg = k => { const i = a.indexOf(k); return i < 0 ? null : a[i + 1]; };
  (async () => {
    const issues = arg('--issues') ? JSON.parse(fs.readFileSync(arg('--issues'), 'utf8')) : arg('--repo') ? await fetchOpenTeachIssues({ repo: arg('--repo'), token: process.env.GITHUB_TOKEN }) : null;
    if (!issues) { console.error('usage: node tools/engine/teach-group.js (--issues FILE.json | --repo owner/name) [--md OUT] [--json OUT] [--skeleton DIR]'); process.exit(2); }
    const g = groupCards(issues), md = toMarkdown(g);
    if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(g, null, 1));
    if (arg('--md')) fs.writeFileSync(arg('--md'), md); else process.stdout.write(md);
    if (arg('--skeleton')) {
      fs.mkdirSync(arg('--skeleton'), { recursive: true });
      g.groups.forEach(gr => gr.sessions.forEach((s, i) => { const task = 'teach-' + gr.key + (gr.sessions.length > 1 ? '-' + (i + 1) : ''), f = path.join(arg('--skeleton'), task + '.test.js'); fs.writeFileSync(f, skeletonFor(s, { task })); console.error('wrote ' + f); }));
    }
  })().catch(e => { console.error(String(e && e.message || e)); process.exit(1); });
}
