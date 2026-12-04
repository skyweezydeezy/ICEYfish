#!/usr/bin/env node
// r8-10: compare two probe runs (before / after) and slice the open lines per area for the round-8 briefs.
// node tools/engine/probe-slices.js --before DIR --after DIR [--md FILE] [--title 'Probe round 10 (R10-06)'] [--cols 'before (V337 probe),after (r10-06 probe)']  (r10-06: title and column names are arguments)
const fs = require('fs'), path = require('path');
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const load = d => fs.readdirSync(d).filter(f => f.endsWith('.jsonl')).flatMap(f => fs.readFileSync(path.join(d, f), 'utf8').split('\n').filter(Boolean).map(x => JSON.parse(x)));
const OPEN = ['SILENT', 'NOOP', 'IGNORED', 'PARTIAL', 'UNREAD', 'PROBE-LIMIT', 'WAIT', 'COND', 'ERROR', 'HANG', 'PLAY-PERMISSION'];
const AREAS = [['battles', /\bbattle\b|\bsiege\b|\bdefense\b|protector/i], ['Pod reach/removal', /each opponent|each other player|target opponent|any opponent|an opponent|players? (?:who|with)|monarch|goad|will of the council|council's dilemma|each player/i],
  ['stack', /counter target|counter up to|copy target (?:instant|sorcery|spell)|change the target|new targets|activated or triggered|whenever (?:you|an opponent|a player) casts?|when you cast|storm|cascade|split second/i], ['permissions', /you may (?:play|cast)[^.]*(?:exiled|from|top of)|play lands from|cast spells? from|without paying/i],
  ['costs', /as an additional cost|rather than pay|additional cost|\bconvoke\b|\bdelve\b|\bimprovise\b|\bemerge\b|\bbehold\b|\bcollect evidence\b|\bforage\b|\bsqueal\b|\bwaterbend\b|costs? \{?\d*\}? ?(?:less|more)|sacrifice (?:a|an|another)[^:]*:|pay \d+ life|\{E\}/i],
  ['copy', /\bcopy\b|\bcopies\b|becomes? a copy|\bclone\b|create a token that's a copy/i], ['counters/energy', /counter|\{E\}|energy|proliferate|\bphase|\bloyalty|\btime travel\b|\bsuspend\b|\bvanishing\b|\bfading\b|\bmodular\b/i],
  ['damage', /deals? (?:\d+|x|that much|damage)|damage to|prevent (?:all|the next)|\bfights?\b|lifelink|\bdeathtouch\b|\btrample\b|lose \d+ life|loses? life/i], ['Classes/level up', /\bclass\b|level up|\blevel \d|\bleveler\b/i]];
const areaOf = (card, r) => { const t = (card.type || '') + ' ' + r.line; const out = []; for (const [a, re] of AREAS) if (re.test(t)) out.push(a); if (/Battle|Class/.test(card.type || '')) out.push(/Battle/.test(card.type) ? 'battles' : 'Classes/level up'); return [...new Set(out)]; };
function summarize(rows) {
  const v = {}, cards = new Set(); let lines = 0;
  for (const c of rows) for (const r of c.rows) if (OPEN.includes(r.verdict)) { v[r.verdict] = (v[r.verdict] || 0) + 1; cards.add(c.card); lines++; }
  const exec = {}; for (const c of rows) for (const [k, n] of Object.entries(c.counts || {})) if (/^EXECUTED/.test(k)) exec[k] = (exec[k] || 0) + n;
  return { cards: rows.length, openLines: lines, openCards: cards.size, v, exec };
}
// r13-01: --tested marks a card TESTED when a tests/engine (or tests/ui) file names it; with --passing FILE (a JSON list of test basenames that passed) only those files count. A tested card's lines leave the slices (counted, not listed),
// and the "Untested open lines" appendix (SILENT / NOOP / PARTIAL of untested cards) is written to the md, so the slices show only unproven lines.
const TESTED = has('--tested') ? testedSet() : null;
function testedSet() {
  const dirs = ['tests/engine', 'tests/ui'].map(d => path.join(__dirname, '..', '..', d)), pass = arg('--passing') ? new Set(JSON.parse(fs.readFileSync(arg('--passing'), 'utf8'))) : null;
  let txt = ''; for (const d of dirs) { let fl = []; try { fl = fs.readdirSync(d); } catch (e) { continue; } for (const f of fl) if (/\.js$/.test(f) && (!pass || pass.has(f) || pass.has(f.replace(/\.js$/, '')))) txt += fs.readFileSync(path.join(d, f), 'utf8') + '\n'; }
  txt = txt.toLowerCase(); return { has: n => String(n).length > 2 && txt.includes(String(n).toLowerCase()) };
}
function has(k) { return process.argv.includes(k); }
const A = load(arg('--before')), B = load(arg('--after')), sa = summarize(A), sb = summarize(B);
const slice = {}; for (const [a] of AREAS) slice[a] = []; const testedCards = new Set(); if (TESTED) for (const c of B) if (TESTED.has(c.card)) testedCards.add(c.card);
for (const c of B) for (const r of c.rows) { if (testedCards.has(c.card)) continue; if (!['SILENT', 'NOOP', 'ERROR', 'HANG', 'PLAY-PERMISSION', 'PARTIAL', 'IGNORED', 'PROBE-LIMIT', 'WAIT'].includes(r.verdict)) continue; for (const a of areaOf(c, r)) slice[a].push({ card: c.card, verdict: r.verdict, line: r.line }); }
const key = o => Object.keys(o).sort().map(k => k + ' ' + o[k]).join(', ');
const TITLE = arg('--title') || 'Probe: before / after and per-area slices', COLS = (arg('--cols') || 'before,after').split(',').map(x => x.trim());
const lines = ['# ' + TITLE, '', 'Run with `node tools/engine/probe-slices.js --before DIR --after DIR --md FILE` (DIRs hold the four shard `.jsonl` files of `oracle-probe.js --all-cards`).', '',
  `| | ${COLS[0]} | ${COLS[1] || 'after'} |`, '|---|---|---|', `| cards | ${sa.cards} | ${sb.cards} |`, `| open lines | ${sa.openLines} | ${sb.openLines} |`, `| cards with an open line | ${sa.openCards} | ${sb.openCards} |`, `| open lines by verdict | ${key(sa.v)} | ${key(sb.v)} |`, `| EXECUTED lines | ${key(sa.exec)} | ${key(sb.exec)} |`, '',
  '"Open" = SILENT, NOOP, IGNORED, PARTIAL, UNREAD, PROBE-LIMIT, WAIT, COND, ERROR, HANG, PLAY-PERMISSION. An area is matched by keywords on the card type and the Oracle line, so one line can sit in several areas.', '',
  '## Slices (actionable verdicts first: SILENT, NOOP, ERROR, HANG, PLAY-PERMISSION; then PARTIAL / IGNORED / PROBE-LIMIT / WAIT counts)', ''];
for (const [a] of AREAS) {
  const s = slice[a], by = {}; s.forEach(x => by[x.verdict] = (by[x.verdict] || 0) + 1);
  lines.push(`### ${a}`, '', `${s.length} open lines on ${new Set(s.map(x => x.card)).size} cards: ${key(by)}`, '');
  const act = s.filter(x => ['SILENT', 'NOOP', 'ERROR', 'HANG', 'PLAY-PERMISSION'].includes(x.verdict)).slice(0, 25);
  for (const x of act) lines.push(`- ${x.verdict} ${x.card}: ${x.line.slice(0, 110)}`);
  lines.push('');
}
if (TESTED) {
  const ACT = ['SILENT', 'NOOP', 'PARTIAL'], un = B.filter(c => !testedCards.has(c.card)).flatMap(c => c.rows.filter(r => ACT.includes(r.verdict)).map(r => ({ card: c.card, verdict: r.verdict, line: r.line }))), n = v => un.filter(x => x.verdict === v).length;
  const openT = B.filter(c => testedCards.has(c.card)).reduce((m, c) => m + c.rows.filter(r => OPEN.includes(r.verdict)).length, 0);
  lines.push('## TESTED cards (r13-01)', '', `${testedCards.size} of ${B.length} cards are named by a file in tests/engine or tests/ui${arg('--passing') ? ' that passed' : ''}; their ${openT} open lines are left out of the slices above (probe items: the probe board cannot show what their tests prove).`, '',
    `## Untested open lines: SILENT / NOOP / PARTIAL lines of cards no test file names (${un.length} lines on ${new Set(un.map(x => x.card)).size} cards: SILENT ${n('SILENT')}, NOOP ${n('NOOP')}, PARTIAL ${n('PARTIAL')})`, '');
  for (const v of ACT) { lines.push(`### untested ${v} (${n(v)})`); for (const x of un.filter(y => y.verdict === v)) lines.push(`- ${v} ${x.card}: ${String(x.line).slice(0, 110)}`); lines.push(''); }
}
const md = arg('--md'); if (md) fs.writeFileSync(md, lines.join('\n') + '\n');
console.log(JSON.stringify({ before: sa, after: sb, areas: Object.fromEntries(AREAS.map(([a]) => [a, { lines: slice[a].length, cards: new Set(slice[a].map(x => x.card)).size }])) }, null, 1));
