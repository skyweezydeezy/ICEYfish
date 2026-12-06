// precon-queue: re-probes every official precon list (docs/teach/precons/*.txt) with tools/engine/card-verdicts.js on today's engine and rewrites docs/teach/precon-queue.md.
// Tool only, no change to sim.js. The owner (2026-12-06): "two tools" (this one and tools/engine/timing-brief.js).
//
// What it does
//   1. Skips lists already built in: goldfish/static/decks/<stem>.txt that carries "// Official precon". A stem that also exists in goldfish/static/decks WITHOUT that line is a NAME CLASH
//      (a different deck holds the name, e.g. hatsune-miku): listed apart, not queued, so nobody overwrites a deck by accident.
//      Stems of a wave that is being added right now (--inprogress=a,b,c; default WAVE2 below) count as built in and are listed as "in progress"; their gap cards count as being taught (a deck that needs one waits, it is not ready now).
//   2. Probes the union of the remaining lists' cards once (basic lands skipped). Gap = REAL card gaps only (SILENT, ERROR, PLAY-PERMISSION, IGNORED, UNREAD, PARTIAL, HANG);
//      LEGAL-EARLY / LEGAL-NEVER are engine-timing items (tools/engine/timing-brief.js), counted in their own column; cards the database lacks are counted in "Not found" (a data job).
//   3. Orders greedily: next deck = fewest NEW cards to teach (a card an earlier deck already counted is not counted twice); ties: fewer gap cards in all, then name.
//      "Ready now" = 0 gap cards and 0 not found on its own: it can go through node tools/verify-brackets.js and into goldfish/static/decks.
//   4. Writes the same table layout as before (# | Deck | Set | New cards to teach | Running total | File) plus Timing and Not found columns, then "Cards to teach, per deck, in queue order".
//
// CLI: node tools/engine/precon-queue.js [--out=docs/teach/precon-queue.md] [--precons=DIR] [--decks=DIR] [--inprogress=stem,stem|none] [--date=YYYY-MM-DD]
//                                        [--top=N --brief [--per=K] [--prefix=PRE-W3] [--brief-out=FILE.md] [--brief-json=FILE.json]] [--json=FILE]
//   --top=N --brief   hands the first N queue decks that still have cards to teach to tools/engine/brief-gaps.js (same probe result, no second probe) and writes the next wave's brief
//                     (--per=K cards per area, default 10; --prefix default PRE-W3; to FILE or stdout).
// API: parseList(text, stem) -> { stem, name, set, cards }; plan({ lists, built, clash, inprogress, verdicts }) -> { queue, ready, ... }; render(plan, meta) -> markdown
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const BG = require('./brief-gaps.js');
const WAVE2 = ['exquisite-invention', 'mind-flayarrrs', 'silverquill-statement', 'wretched-ranks', '20-ways-to-win', 'animated-army', 'arm-for-battle', 'corrupting-influence', 'dance-of-the-elements', 'jeskai-striker', 'lorehold-legacies', 'rebellion-rising', 'scions-spellcraft-final-fantasy-xiv', 'squirreled-away', 'token-triumph'];
const GAP = ['SILENT', 'ERROR', 'PLAY-PERMISSION', 'IGNORED', 'UNREAD', 'PARTIAL', 'HANG'], TIMING = ['LEGAL-EARLY', 'LEGAL-NEVER'];

function parseList(text, stem) {
  const first = (/^\s*\/\/\s*(.+?)\s*$/m.exec(String(text)) || [])[1] || stem;
  const name = first.replace(/\s\([^()]*\)\s*$/, '') || first;          // "Hatsune Miku (Trostani, ...)" -> "Hatsune Miku"
  const set = (/Official precon:\s*([A-Za-z0-9]{2,6})\b/.exec(String(text)) || [])[1] || '';
  return { stem, name, set, cards: BG.parseDeck(text) };
}
// what each card needs: gap (real gap lines), timing (only LEGAL-* lines), notFound
function classify(res) {
  const m = new Map();
  for (const c of res.cards) {
    let k = 'ok';
    if (c.status === 'not-found') k = 'notFound';
    else if (c.lines.some(l => GAP.includes(l.verdict))) k = 'gap';
    else if (c.lines.some(l => TIMING.includes(l.verdict))) k = 'timing';
    m.set(c.requested, k);
  }
  return m;
}
// lists: [{stem,name,set,cards}], pending: Set of card names an in-progress wave is teaching, verdicts(names) -> card-verdicts result (tests pass a stub)
function plan(o) {
  const lists = o.lists, pendingSet = o.pending || new Set(), verdicts = o.verdicts;
  const union = []; const seen = new Set();
  for (const d of lists) for (const c of d.cards) if (!seen.has(c)) { seen.add(c); union.push(c); }
  const res = verdicts(union), kind = classify(res), byName = new Map(res.cards.map(c => [c.requested, c]));
  const decks = lists.map(d => {
    const own = k => d.cards.filter(c => kind.get(c) === k);
    return { ...d, gap: own('gap'), timing: own('timing'), notFound: own('notFound') };
  });
  // a gap card of a wave that is being added right now is being taught: not counted as a card to teach, but the deck waits on it (not "ready now" until that wave is live)
  for (const d of decks) { d.pending = d.gap.filter(c => pendingSet.has(c)); d.gap = d.gap.filter(c => !pendingSet.has(c)); }
  const counted = new Set(), left = decks.slice(), queue = []; let total = 0;
  const ready = decks.filter(d => !d.gap.length && !d.pending.length && !d.notFound.length).sort((a, b) => a.name.localeCompare(b.name) || a.stem.localeCompare(b.stem));
  const rest = left.filter(d => !ready.includes(d));
  while (rest.length) {
    const fresh = d => d.gap.filter(c => !counted.has(c)).length;
    rest.sort((a, b) => fresh(a) - fresh(b) || a.gap.length - b.gap.length || a.pending.length - b.pending.length || a.notFound.length - b.notFound.length || a.name.localeCompare(b.name) || a.stem.localeCompare(b.stem));
    const d = rest.shift(), newCards = d.gap.filter(c => !counted.has(c)); newCards.forEach(c => counted.add(c)); total += newCards.length;
    queue.push({ ...d, newCards, total });
  }
  const waiting = queue.filter(d => !d.gap.length && !d.notFound.length && d.pending.length);          // nothing left to teach except what the in-progress wave is teaching
  return { ready, waiting, queue, kind, byName, counts: { lists: lists.length, uniqueCards: union.length, gapCards: [...kind.values()].filter(k => k === 'gap').length, timingCards: [...kind.values()].filter(k => k === 'timing').length, notFoundCards: [...kind.values()].filter(k => k === 'notFound').length } };
}

const mdc = s => String(s).replace(/\|/g, '\\|');
function render(p, meta) {
  const L = ['# Official Commander precons: teach queue', '',
    `Every official Commander precon (MTGJSON "Commander Deck" lists, which cite the Wizards decklist pages; Collector's Editions folded into their regular deck): ${meta.total} lists. Rewritten by node tools/engine/precon-queue.js.`,
    `Probe: tools/engine/card-verdicts.js on ${meta.date}, engine version ${meta.version == null ? 'unknown' : 'v' + meta.version} (status "gap" = a line did nothing, is unread, errored or is partial; LEGAL-EARLY / LEGAL-NEVER lines are engine-timing items, counted in their own column, never as cards to teach: see node tools/engine/timing-brief.js).`,
    `Order: fewest cards still to teach first (greedy, so cards a deck shares with an earlier one, or that the in-progress wave is already teaching, are not counted twice; ties: fewer gap cards in all, then name). A deck joins goldfish/static/decks only when every card in it probes ok and node tools/verify-brackets.js has rated it (default label B2, the verified bracket wins).`,
    `Lists: ${meta.total}. Built in already (skipped): ${meta.built.length}. In progress (wave being added, treated as built in): ${meta.inprogress.length}. Name clashes (a different deck holds the name): ${meta.clash.length}. Queued: ${p.ready.length + p.queue.length} (ready now ${p.ready.length}; ready once the in-progress wave is live ${p.waiting.length}; a deck is ready only when none of its cards is a gap, still being taught in the in-progress wave, or missing from the data). Unique cards probed: ${p.counts.uniqueCards}: ${p.counts.gapCards} gap, ${p.counts.timingCards} timing only, ${p.counts.notFoundCards} not found.`, ''];
  const head = ['| # | Deck | Set | New cards to teach | Timing (LEGAL) | Not found | Running total | File |', '|---|---|---|---|---|---|---|---|'];
  const rowOf = (i, d, total) => `| ${i} | ${mdc(d.name)} | ${d.set} | ${d.newCards ? d.newCards.length : 0} | ${d.timing.length} | ${d.notFound.length} | ${total} | precons/${d.stem}.txt |`;
  L.push('## Ready now (0 cards to teach)', '');
  if (p.ready.length) { L.push(...head); p.ready.forEach((d, i) => L.push(rowOf(i + 1, d, 0))); } else L.push('None: every queued list has at least one card to teach (or a card the data lacks).');
  L.push('', '## Queue (fewest new cards to teach first)', '', ...head);
  p.queue.forEach((d, i) => L.push(rowOf(i + 1, d, d.total)));
  L.push('', '## Cards to teach, per deck, in queue order', '');
  p.queue.forEach((d, i) => { const bits = []; if (d.newCards.length) bits.push(d.newCards.join('; ')); else if (d.gap.length) bits.push('counted in an earlier deck: ' + d.gap.join('; ')); if (d.pending.length) bits.push('WAITS on wave 2 (being taught): ' + d.pending.join('; ')); if (d.notFound.length) bits.push('NOT FOUND: ' + d.notFound.join('; ')); L.push(`${i + 1}. **${d.name}** (${d.set}): ${bits.join(' | ') || 'nothing new (every gap card is counted in an earlier deck)'}`); });
  const timed = [...p.ready, ...p.queue].filter(d => d.timing.length);
  if (timed.length) { L.push('', '## Engine-timing cards (LEGAL-EARLY / LEGAL-NEVER only: not cards to teach)', ''); timed.forEach(d => L.push(`- **${d.name}** (${d.set}): ${d.timing.join('; ')}`)); }
  if (meta.clash.length) { L.push('', '## Name clashes (a built-in deck with this file name is NOT the official precon)', '', 'Not queued. MAIN decides: rename the precon file (for example <stem>-<set>) or keep the existing deck.', ''); meta.clash.forEach(c => L.push(`- ${c.stem}: ${c.name} (${c.set}), goldfish/static/decks/${c.stem}.txt exists without "// Official precon"`)); }
  if (meta.inprogress.length) { L.push('', '## Wave 2, in progress (being added on claude/merge-pre-w2; treated as built in)', '', meta.inprogress.join(', ')); }
  if (meta.built.length) { L.push('', '## Built in already (goldfish/static/decks, "// Official precon")', '', meta.built.join(', ')); }
  return L.join('\n') + '\n';
}

function load(o) {
  const pdir = o.precons, ddir = o.decks, files = fs.readdirSync(pdir).filter(f => f.endsWith('.txt')).sort();
  const inprog = new Set(o.inprogress), built = [], clash = [], lists = [], inprogress = [], progCards = new Set();
  for (const f of files) {
    const stem = f.replace(/\.txt$/, ''), l = parseList(fs.readFileSync(path.join(pdir, f), 'utf8'), stem);
    let dtext = null; try { dtext = fs.readFileSync(path.join(ddir, f), 'utf8'); } catch (e) { /* no deck file */ }
    if (dtext && /\/\/\s*Official precon/.test(dtext)) built.push(stem);
    else if (inprog.has(stem)) { inprogress.push(stem); l.cards.forEach(c => progCards.add(c)); }
    else if (dtext) clash.push(l);
    else lists.push(l);
  }
  return { lists, built, clash, inprogress, pending: progCards, total: files.length };
}

module.exports = { parseList, plan, render, load, classify, WAVE2 };

if (require.main === module) {
  const opt = {}; for (const x of process.argv.slice(2)) { const m = /^--([a-z-]+)(?:=(.*))?$/.exec(x); if (!m) { console.error('bad argument ' + x); process.exit(2); } opt[m[1]] = m[2] === undefined ? true : m[2]; }
  const known = ['out', 'precons', 'decks', 'inprogress', 'date', 'top', 'brief', 'per', 'prefix', 'brief-out', 'brief-json', 'json', 'title'];
  for (const k of Object.keys(opt)) if (!known.includes(k)) { console.error('unknown option --' + k); process.exit(2); }
  if ((opt.brief && !opt.top) || (opt.top && !opt.brief) || (opt.top && !(+opt.top > 0))) { console.error('--top=N and --brief go together (N > 0)'); process.exit(2); }
  const abs = p => path.isAbsolute(p) ? p : path.join(process.cwd(), p);
  const precons = abs(opt.precons || path.join(ROOT, 'docs/teach/precons')), decks = abs(opt.decks || path.join(ROOT, 'goldfish/static/decks'));
  const inprogress = opt.inprogress === 'none' ? [] : opt.inprogress ? opt.inprogress.split(',').filter(Boolean) : WAVE2;
  const L = load({ precons, decks, inprogress });
  let version = null; try { version = +/ISF_VERSION\s*=\s*(\d+)/.exec(fs.readFileSync(path.join(ROOT, 'goldfish/static/version.js'), 'utf8'))[1]; } catch (e) { /* none */ }
  const date = opt.date || new Date().toISOString().slice(0, 10);
  const CV = require('./card-verdicts.js'); let cache = null;
  const verdicts = names => cache = CV.verdictsFor(names);
  const p = plan({ lists: L.lists, pending: L.pending, verdicts });
  const md = render(p, { date, version, total: L.total, built: L.built, clash: L.clash, inprogress: L.inprogress });
  const out = opt.out ? abs(opt.out) : path.join(ROOT, 'docs/teach/precon-queue.md');
  fs.writeFileSync(out, md);
  if (opt.json) fs.writeFileSync(abs(opt.json), JSON.stringify({ date, version, counts: p.counts, ready: p.ready.map(d => d.stem), queue: p.queue.map(d => ({ stem: d.stem, name: d.name, set: d.set, new: d.newCards, timing: d.timing, notFound: d.notFound, total: d.total })), clash: L.clash.map(c => c.stem), inprogress: L.inprogress, built: L.built }, null, 1) + '\n');
  console.error(`wrote ${out}: ${L.total} lists, ${L.built.length} built in, ${L.inprogress.length} in progress, ${L.clash.length} clash, ${p.ready.length} ready now, ${p.queue.length} queued`);
  if (opt.brief) {
    const top = p.queue.filter(d => d.newCards.length).slice(0, +opt.top);
    const b = BG.build({ decks: top.map(d => ({ stem: d.stem, cards: d.cards.filter(c => !L.pending.has(c)) })), per: +(opt.per || 10), prefix: opt.prefix || 'PRE-W3', date, version, title: opt.title || 'Precons next wave: teach briefs (' + (opt.prefix || 'PRE-W3') + ')',
      verdicts: names => { const set = new Set(names); return { cards: cache.cards.filter(c => set.has(c.requested)), counts: {} }; } });
    if (opt['brief-json']) fs.writeFileSync(abs(opt['brief-json']), JSON.stringify(b.json, null, 1) + '\n');
    if (opt['brief-out']) { fs.writeFileSync(abs(opt['brief-out']), b.markdown); console.error(`wrote ${opt['brief-out']}: ${b.json.areas.length} areas, ${b.json.counts.gap} gap cards`); } else process.stdout.write(b.markdown);
  }
}
