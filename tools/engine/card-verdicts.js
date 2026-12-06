// card-verdicts: card names in -> per-line probe verdicts out (JSON + a short Markdown comment). Tool only, no change to sim.js.
// Built for the Teach-issue workflow (.github/workflows/teach-probe.yml) and reused by tools/preview-set.js (R15-06).
//
// API (kept small):
//   parseTeachIssue(body)            -> [{ name, lines:[string] }]   the "Teach these cards" body the app writes (goldfish/static/app.js teachUrl)
//   parseTitleNames(title)           -> [name]                       fallback: "Teach: A, B and 2 more" (names with commas cannot be split, so the body wins)
//   matchName(name, db?)             -> { card, how:'exact'|'face'|'fuzzy', score } | null     fuzzy = case/accents/punctuation, then edit distance
//   verdictsFor(names, opts?)        -> { cards:[{ requested, name, status, lines:[{ line, verdict, why }] }], counts }
//        status: 'ok' (every line ran or is a static rule) | 'gap' (a line did nothing / is unread / errored) | 'unmeasured' (only waits/limits left) | 'not-found'
//   toMarkdown(result, opts?)        -> string (starts with MARKER so a workflow can find and update its own comment)
//   run(issue, opts?)                -> { names, result, markdown }
// CLI:  node tools/engine/card-verdicts.js --issue-file FILE.json [--json OUT] [--md OUT]   (FILE = { title, body })
//       node tools/engine/card-verdicts.js "Card A" "Card B" [--json OUT] [--md OUT]
const fs = require('fs');
const MARKER = '<!-- iceyfish-teach-probe -->';
const GAP = ['SILENT', 'ERROR', 'PLAY-PERMISSION', 'IGNORED', 'UNREAD', 'PARTIAL', 'HANG', 'LEGAL-EARLY', 'LEGAL-NEVER'];          // NOOP (applied, nothing visible changed on the probe board) is a watch line, not a gap: status 'unmeasured'
const OK = ['EXECUTED', 'EXECUTED(autopilot)', 'EXECUTED(scene)', 'STATIC', 'MANA'];

function parseTeachIssue(body) {
  const m = String(body || '').match(/###[^\n]*(?:Cards|cards)[^\n]*\n([\s\S]*?)(?:\n###|$)/);
  const sec = (m ? m[1] : String(body || '')).replace(/\r/g, '');
  const out = []; let cur = null;
  for (const raw of sec.split('\n')) {
    const l = raw.trim();
    if (!l) continue;
    if (/^https?:\/\//.test(l)) { if (cur && !cur.url) cur.url = l; continue; }
    if (/^[-*]\s+/.test(l)) { if (cur) cur.lines.push(l.replace(/^[-*]\s+/, '')); continue; }
    if (/^(mode|note):/i.test(l) || /^USER REPORT/.test(l)) continue;
    cur = { name: l, lines: [] }; out.push(cur);
  }
  return out.map(({ name, lines }) => ({ name, lines }));
}
function parseTitleNames(title) {
  let t = String(title || '').replace(/^\s*teach:\s*/i, '').replace(/\s+and \d+ more\s*$/i, '');
  return t.split(/,\s+(?=[A-Z])/).map(s => s.trim()).filter(Boolean);
}
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
function lev(a, b) { const d = []; for (let i = 0; i <= a.length; i++) d[i] = [i]; for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
let _idx = null;
function index(L) { if (_idx) return _idx; const db = L.db(), byFold = new Map(), keys = []; for (const c of db.all) { for (const k of [c.name, c.name.split(' // ')[0]]) { const f = fold(k); if (f && !byFold.has(f)) { byFold.set(f, c); keys.push(f); } } } return (_idx = { db, byFold, keys }); }
function matchName(name, L) {
  L = L || require('./lib.js'); const { db, byFold, keys } = index(L);
  if (db.byName.has(name)) return { card: db.byName.get(name), how: 'exact', score: 1 };
  const f = fold(name); if (!f) return null;
  if (byFold.has(f)) return { card: byFold.get(f), how: 'face', score: 1 };
  let best = null, bd = Infinity;
  for (const k of keys) { if (Math.abs(k.length - f.length) > 3) continue; const d = lev(f, k); if (d < bd) { bd = d; best = k; } }
  const lim = Math.max(1, Math.floor(f.length / 8));
  return best && bd <= lim ? { card: byFold.get(best), how: 'fuzzy', score: +(1 - bd / f.length).toFixed(2) } : null;
}
function cardStatus(lines) {
  if (lines.some(l => GAP.includes(l.verdict))) return 'gap';
  if (lines.some(l => !OK.includes(l.verdict))) return 'unmeasured';
  return 'ok';
}
function verdictsFor(names, opts) {
  opts = opts || {}; const L = opts.lib || require('./lib.js'), P = opts.probe || require('./oracle-probe.js');
  P.G.setOracleLog(true);
  const cards = [], seen = new Set();
  for (const requested of names) {
    const m = matchName(requested, L);
    if (!m) { cards.push({ requested, name: null, status: 'not-found', lines: [] }); continue; }
    if (seen.has(m.card.name)) continue; seen.add(m.card.name);
    const r = P.probe(m.card); P.upgrade(r, null);
    const rows = P.classify(r).map(x => ({ line: x.line, verdict: x.verdict, why: x.why }));
    for (const l of r.lines) if (/^EXECUTED/.test(l.verdict)) rows.push({ line: String(l.line).replace(/\s+/g, ' ').slice(0, 200), verdict: l.verdict, why: '' });
    const dup = new Set(); for (let i = rows.length - 1; i >= 0; i--) { const k = rows[i].verdict + '|' + rows[i].line; if (dup.has(k)) rows.splice(i, 1); else dup.add(k); }
    cards.push({ requested, name: m.card.name, match: m.how, status: cardStatus(rows), lines: rows });
  }
  const counts = {}; cards.forEach(c => { counts[c.status] = (counts[c.status] || 0) + 1; });
  return { cards, counts };
}
// R16-01: the line that starts a Teach session: it writes the six-mode skeleton (tools/new-card-test.js probes each card's question kinds) for the cards that need work.
// Names are the database's (matched), quoted for a shell; a name with a backtick / newline is left out so it cannot break the comment's code fence.
const shq = name => '"' + String(name).replace(/(["$`\\!])/g, '\\$1') + '"';
function startCommand(names, task) { return 'node tools/new-card-test.js ' + names.map(shq).join(' ') + ' --task ' + (task || 'teach-NNN'); }
const esc = s => String(s).replace(/[\\`*_{}\[\]<>#|]/g, '\\$&').replace(/@/g, '@\u200b').replace(/\n/g, ' ');          // no @ ping, no markup from card or issue text
function toMarkdown(res, opts) {
  opts = opts || {}; const o = [MARKER, '**ICEYfish Teach probe** (automatic; each card cast and played once in a linked 1v1 on the probe board, see docs/agents/ORACLE-PROBE.md)', ''];
  const c = res.counts, parts = ['ok', 'gap', 'unmeasured', 'not-found'].filter(k => c[k]).map(k => c[k] + ' ' + k);
  o.push('Summary: ' + (parts.join(', ') || 'no cards found in the request') + '.', '');
  for (const k of res.cards) {
    if (k.status === 'not-found') { o.push(`- **${esc(k.requested)}**: card not found in the app's bundled card data (a set the repo does not hold yet, or a misspelt name)`); continue; }
    const head = { ok: 'every line ok', gap: 'real gaps', unmeasured: 'nothing failed, some lines not exercised' }[k.status];
    o.push(`- **${esc(k.name)}**: ${head}` + (k.match === 'fuzzy' ? ` (matched from "${esc(k.requested)}")` : ''));
    for (const l of k.lines) { if (k.status === 'ok' && !opts.all) continue; const bad = GAP.includes(l.verdict); o.push(`  - ${bad ? '**' + l.verdict + '**' : l.verdict}: ${esc(l.line)}${l.why ? ' (' + esc(l.why) + ')' : ''}`); }
  }
  o.push('', !res.cards.length ? 'No card names could be read from this request.' : c.gap ? 'Cards with real gaps need a Teach session scoped to the lines listed above.' : c['not-found'] ? 'Cards not found need their set imported before they can be taught.' : c.unmeasured ? 'No line failed, but some are not exercised by the probe (waits and limits): re-test those cards in the app before a Teach session.' : 'Every card reads ok: MAIN can skip a Teach session (re-test in the app first).');
  const todo = res.cards.filter(k => (k.status === 'gap' || k.status === 'unmeasured') && k.name && !/[`\n\r]/.test(k.name)).map(k => k.name);
  if (todo.length) o.push('', '**How to start a Teach session** (writes the six-mode test skeleton for the cards above; fill in each SPEC, then `VERBOSE=1 node tools/matrix-check.js` on the file):', '```', startCommand(todo, opts.issueNumber ? 'teach-' + opts.issueNumber : 'teach-NNN'), '```');
  return o.join('\n') + '\n';
}
function run(issue, opts) {
  let names = parseTeachIssue(issue.body).map(x => x.name);
  if (!names.length) names = parseTitleNames(issue.title);
  const result = verdictsFor(names, opts);
  return { names, result, markdown: toMarkdown(result, Object.assign({ issueNumber: issue.number }, opts)) };
}
module.exports = { startCommand, MARKER, parseTeachIssue, parseTitleNames, matchName, verdictsFor, toMarkdown, run, cardStatus, fold };
if (require.main === module) {
  const a = process.argv.slice(2), arg = k => { const i = a.indexOf(k); return i < 0 ? null : a[i + 1]; };
  const skip = new Set(['--issue-file', '--json', '--md']);
  const names = a.filter((x, i) => !x.startsWith('--') && !skip.has(a[i - 1]));
  const f = arg('--issue-file');
  const r = f ? run(JSON.parse(fs.readFileSync(f, 'utf8'))) : (() => { const result = verdictsFor(names); return { names, result, markdown: toMarkdown(result) }; })();
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(r.result, null, 1));
  if (arg('--md')) fs.writeFileSync(arg('--md'), r.markdown); else process.stdout.write(r.markdown);
}
