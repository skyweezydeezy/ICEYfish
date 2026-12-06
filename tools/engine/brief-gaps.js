// brief-gaps: decks in -> the cards the engine does not play yet, grouped into session areas -> a Markdown brief (like docs/teach/precon-wave2.md) + a JSON summary.
// Tool only, no change to sim.js. It runs tools/engine/card-verdicts.js on the union of the decks' cards, keeps the "gap" cards, and splits them into areas by deck:
// no card is in two areas, and a card that several decks share belongs to the first deck (input order) that has it. LEGAL-EARLY / LEGAL-NEVER lines are engine-timing
// items (a legality rule, not a card's text), so cards that have only those are listed apart; cards the database does not hold are listed as not found (a data area).
//
// CLI: node tools/engine/brief-gaps.js DECK... (--groups=N | --per=CARDS) [--prefix=PRE-W2] [--title="..."] [--out=brief.md] [--json=summary.json] [--date=YYYY-MM-DD]
//   DECK = a path to a deck file, or a stem: docs/teach/precons/<stem>.txt first, then goldfish/static/decks/<stem>.txt
//   --groups=N  N areas, decks kept in the order given, split so the areas hold about the same number of cards (fewer areas when fewer decks have gaps)
//   --per=K     fill an area with decks until it holds about K cards (a deck is never split; one deck over K is an area of its own)
//   --prefix    area ids: <prefix>A, <prefix>B, ... (default AREA-); also the test file / note names in "Files owned"
// API: parseDeck(text) -> [name]; resolveDeck(arg) -> path; build({ decks:[{stem, cards}], groups|per, prefix, date, verdicts }) -> { json, markdown }
//   opts.verdicts(names) -> verdictsFor() result (tests pass a stub); default is the real probe.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const OK = ['EXECUTED', 'EXECUTED(autopilot)', 'EXECUTED(scene)', 'STATIC', 'MANA'];
const TIMING = ['LEGAL-EARLY', 'LEGAL-NEVER'];
const GAP = ['SILENT', 'ERROR', 'PLAY-PERMISSION', 'IGNORED', 'UNREAD', 'PARTIAL', 'HANG'];          // the probe's real gaps; TIMING lines are reported on their own
const BASIC = /^(?:Snow-Covered )?(?:Plains|Island|Swamp|Mountain|Forest|Wastes)$/;

function parseDeck(text) {
  const out = [], seen = new Set();
  for (const raw of String(text).replace(/\r/g, '').split('\n')) {
    const l = raw.trim(); if (!l || l.startsWith('//') || l.startsWith('#') || /^(?:SIDEBOARD|MAYBEBOARD)\b/i.test(l)) continue;
    const m = /^(\d+)x?\s+(.+?)\s*$/.exec(l); if (!m) continue;
    const name = m[2].replace(/\s+\([A-Za-z0-9]{2,6}\)\s*\S*$/, '');               // "Sol Ring (C21) 263" -> "Sol Ring"
    if (!BASIC.test(name) && !seen.has(name)) { seen.add(name); out.push(name); }
  }
  return out;
}
function resolveDeck(arg) {
  const tries = [arg, path.join(ROOT, arg), path.join(ROOT, 'docs/teach/precons', arg + '.txt'), path.join(ROOT, 'goldfish/static/decks', arg + '.txt')];
  for (const t of tries) { try { if (fs.statSync(t).isFile()) return t; } catch (e) { /* next */ } }
  throw new Error('deck not found: ' + arg + ' (looked for the path, docs/teach/precons/' + arg + '.txt and goldfish/static/decks/' + arg + '.txt)');
}
const stemOf = f => path.basename(f).replace(/\.txt$/, '');
const idOf = (prefix, i) => prefix + (i < 26 ? String.fromCharCode(65 + i) : String(i + 1));

// split items (each {w}) into at most n consecutive groups, minimising the heaviest group (linear partition)
function splitEven(ws, n) {
  n = Math.max(1, Math.min(n, ws.length)); const pre = [0]; ws.forEach(w => pre.push(pre[pre.length - 1] + w));
  const best = Array.from({ length: n + 1 }, () => Array(ws.length + 1).fill(Infinity)), cut = Array.from({ length: n + 1 }, () => Array(ws.length + 1).fill(0));
  best[0][0] = 0;
  for (let k = 1; k <= n; k++) for (let i = k; i <= ws.length; i++) for (let j = k - 1; j < i; j++) {
    const cost = Math.max(best[k - 1][j], pre[i] - pre[j]); if (cost < best[k][i]) { best[k][i] = cost; cut[k][i] = j; }
  }
  const groups = []; let i = ws.length;
  for (let k = n; k >= 1; k--) { const j = cut[k][i]; groups.unshift([j, i]); i = j; }
  return groups;
}
function splitPer(ws, per) {
  const groups = []; let start = 0, load = 0;
  ws.forEach((w, i) => { if (i > start && load + w > per) { groups.push([start, i]); start = i; load = 0; } load += w; });
  if (ws.length > start) groups.push([start, ws.length]);
  return groups;
}

function build(o) {
  const decks = o.decks, prefix = o.prefix || 'AREA-', date = o.date || new Date().toISOString().slice(0, 10);
  if (!o.groups && !o.per) throw new Error('give groups or per');
  const union = [], owner = new Map();
  for (const d of decks) for (const c of d.cards) if (!owner.has(c)) { owner.set(c, d.stem); union.push(c); }
  const res = (o.verdicts || (names => require('./card-verdicts.js').verdictsFor(names)))(union);
  const byName = new Map(res.cards.map(c => [c.requested, c]));
  const gapCards = [], timing = [], notFound = []; let ok = 0, unmeasured = 0;
  for (const name of union) {
    const c = byName.get(name); if (!c) continue;
    if (c.status === 'not-found') { notFound.push({ name, deck: owner.get(name) }); continue; }
    const bad = c.lines.filter(l => !OK.includes(l.verdict) && GAP.includes(l.verdict)), tm = c.lines.filter(l => TIMING.includes(l.verdict));
    if (bad.length) gapCards.push({ name: c.name || name, deck: owner.get(name), lines: c.lines.filter(l => !OK.includes(l.verdict) && (GAP.includes(l.verdict) || TIMING.includes(l.verdict))).map(l => ({ verdict: l.verdict, line: l.line })) });
    else if (tm.length) timing.push({ name: c.name || name, deck: owner.get(name), lines: tm.map(l => ({ verdict: l.verdict, line: l.line })) });
    else if (c.status === 'unmeasured') unmeasured++; else ok++;
  }
  const withGaps = decks.filter(d => gapCards.some(c => c.deck === d.stem)), noGap = decks.filter(d => !withGaps.includes(d)).map(d => d.stem);
  const ws = withGaps.map(d => gapCards.filter(c => c.deck === d.stem).length);
  const cuts = !withGaps.length ? [] : o.groups ? splitEven(ws, o.groups) : splitPer(ws, o.per);
  const areas = cuts.map(([a, b], i) => {
    const ds = withGaps.slice(a, b).map(d => d.stem), cards = gapCards.filter(c => ds.includes(c.deck)), id = idOf(prefix, i);
    return { id, decks: ds, cards, files: ['tests/engine/' + id.toLowerCase() + '.test.js', 'docs/agents/' + id + '.md'] };
  });
  const counts = { unique: union.length, ok, unmeasured, gap: gapCards.length, timing: timing.length, notFound: notFound.length };
  const json = { date, version: o.version || null, decks: decks.map(d => d.stem), counts, areas, timing, notFound, noGapDecks: noGap };
  return { json, markdown: toMarkdown(json, o) };
}

function toMarkdown(j, o) {
  const esc = s => String(s).replace(/\s+/g, ' ');
  const L = [`# ${o.title || 'Gap brief'}`, '',
    `Gap lines: tools/engine/card-verdicts.js${j.version ? ' on live v' + j.version : ''}, ${j.date} (${j.counts.unique} unique cards: ${j.counts.ok} ok, ${j.counts.unmeasured} unmeasured, ${j.counts.gap} gap${j.counts.timing ? ', ' + j.counts.timing + ' engine-timing only' : ''}${j.counts.notFound ? ', ' + j.counts.notFound + ' not found' : ''}). Decks: ${j.decks.join(', ')}. Start each test file with node tools/new-card-test.js.`];
  if (j.noGapDecks.length) L.push(`No gap cards: ${j.noGapDecks.join(', ')}.`);
  for (const a of j.areas) {
    L.push('', `## ${a.id}: ${a.decks.join(', ')} (${a.cards.length} card${a.cards.length === 1 ? "" : "s"})`,
      `Files owned: ${a.files.join(', ')}, and its own parse/fx blocks in goldfish/static/sim.js (push lines inside its own block; no edits to shared hot spots).`);
    for (const c of a.cards) { L.push('', `### ${c.name}`); for (const l of c.lines) L.push(`  ${l.verdict}: ${esc(l.line)}`); }
  }
  if (j.timing.length) {
    L.push('', '## Engine-timing items (not card gaps)', 'LEGAL-EARLY / LEGAL-NEVER: when the engine allows the play, not what the card does. Brief these to the area that owns timing, not to a card area.');
    for (const c of j.timing) { L.push('', `### ${c.name} (${c.deck})`); for (const l of c.lines) L.push(`  ${l.verdict}: ${esc(l.line)}`); }
  }
  if (j.notFound.length) L.push('', '## Cards not found in the card data (a data area, not a card area)', ...j.notFound.map(c => `- ${c.name} (${c.deck})`));
  return L.join('\n') + '\n';
}

module.exports = { parseDeck, resolveDeck, build, splitEven, splitPer, toMarkdown };

if (require.main === module) {
  const a = process.argv.slice(2), opt = {}, decks = [];
  for (const x of a) { const m = /^--([a-z]+)=(.*)$/.exec(x); if (m) opt[m[1]] = m[2]; else if (x.startsWith('--')) { console.error('unknown option ' + x); process.exit(2); } else decks.push(x); }
  const groups = opt.groups ? +opt.groups : 0, per = opt.per ? +opt.per : 0;
  if (!decks.length || (!groups && !per) || (groups && per) || groups < 0 || per < 0) { console.error('usage: node tools/engine/brief-gaps.js DECK... (--groups=N | --per=CARDS) [--prefix=ID-] [--title=...] [--out=FILE.md] [--json=FILE.json] [--date=YYYY-MM-DD]'); process.exit(2); }
  let ds; try { ds = decks.map(d => { const f = resolveDeck(d); return { stem: stemOf(f), cards: parseDeck(fs.readFileSync(f, 'utf8')) }; }); } catch (e) { console.error(e.message); process.exit(2); }
  let version = null; try { version = +/ISF_VERSION\s*=\s*(\d+)/.exec(fs.readFileSync(path.join(ROOT, 'goldfish/static/version.js'), 'utf8'))[1]; } catch (e) { /* no version */ }
  const r = build({ decks: ds, groups, per, prefix: opt.prefix, title: opt.title, date: opt.date, version });
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(r.json, null, 1) + '\n');
  if (opt.out) { fs.writeFileSync(opt.out, r.markdown); console.error(`wrote ${opt.out}: ${r.json.areas.length} areas, ${r.json.counts.gap} gap cards, ${r.json.counts.timing} timing, ${r.json.counts.notFound} not found`); } else process.stdout.write(r.markdown);
}
