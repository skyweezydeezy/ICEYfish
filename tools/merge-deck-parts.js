#!/usr/bin/env node
// Merges the per-shard part files of a sharded deck check (.github/workflows/deck-baseline.yml, docs/DECK-BASELINE.md) into the stored files.
//   node tools/merge-deck-parts.js --parts=<dir> [--brackets=docs/agents/deck-brackets.json] [--fastest=goldfish/static/decks/fastest.json]
//        [--index=goldfish/static/decks/index.json] [--ratings=goldfish/static/decks/ratings.json] [--table=table.md] [--json=summary.json] [--prune]
//        [--snapshot=<dir>]   also keep the stored files as they were before the merge (and the list of decks the parts touched) in <dir>
//   node tools/merge-deck-parts.js --table-from=<dir> --table=table.md [--index=..] [--ratings=..]
//                                no merge: the table only, from a --snapshot (before) and the files as they are now (after, with the ratings that came later)
// Parts are found anywhere under --parts: brackets-*.json (tools/verify-brackets.js --out=...) and fastest-*.json (tools/fastest-kill.js --out=...).
// MERGED BY DECK FILE NAME, never by position or key: deck-brackets.json "decks" is an array (a shard's array index means nothing in another file),
// fastest.json's "decks" is an object keyed by file (its key order is kept). A part's deck replaces the stored deck of the same file; the other stored decks stay.
// --prune drops stored decks that are no longer in --index (a deck that left the built-ins). Writes the merged files in place (--brackets/--fastest),
// a markdown table (deck, old bracket, new bracket, median, by5, fastest, rating, changed?) and a JSON summary. Exits 1 when a part is unreadable,
// two parts carry the same deck, or a fastest part used another standard opponent than the stored file.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), DECKS = path.join(ROOT, 'goldfish', 'static', 'decks');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };

function walk(dir) { return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]); }
function findParts(dir) {
  const files = fs.existsSync(dir) ? walk(dir).sort() : [];
  return { brackets: files.filter(f => /(^|\/)brackets-[^/]*\.json$/.test(f)), fastest: files.filter(f => /(^|\/)fastest-[^/]*\.json$/.test(f)) };
}
const medianOf = e => e && e.goldfish ? e.goldfish.medianKill : null;

// base: the stored doc ({ decks: [..] }); parts: part docs. Returns { doc, replaced: [file], added: [file] }.
function mergeBrackets(base, parts, opts = {}) {
  const doc = JSON.parse(JSON.stringify(base || { decks: [] })), seen = new Map(), replaced = [], added = [];
  for (const [i, p] of parts.entries()) {
    if (!p || !Array.isArray(p.decks)) throw new Error('bracket part ' + i + ' has no "decks" array');
    for (const e of p.decks) {
      if (!e || !e.file) throw new Error('bracket part ' + i + ' has a deck with no "file"');
      if (seen.has(e.file)) throw new Error(e.file + ' is in two bracket parts (' + seen.get(e.file) + ' and ' + i + ')');
      seen.set(e.file, i);
      const entry = Object.assign({}, e, { version: e.version || p.version, date: e.date || p.date });          // the check line says which engine and day the numbers are from
      const at = doc.decks.findIndex(x => x.file === e.file);
      if (at >= 0) { doc.decks[at] = entry; replaced.push(e.file); } else { doc.decks.push(entry); added.push(e.file); }
    }
  }
  if (opts.index) { const keep = new Set(opts.index.map(d => d.file)); doc.decks = doc.decks.filter(d => keep.has(d.file)); }
  doc.decks.sort((a, b) => a.file.localeCompare(b.file));
  if (parts.length) {
    const first = parts[0];          // the engine and settings of this run; the stored header keeps the last full run's figures and gets one "runs" line
    const run = { only: [...seen.keys()].sort(), version: first.version, date: first.date, gamesPerDeck: first.gamesPerDeck, seed: first.seed, parts: parts.length, seconds: parts.reduce((s, p) => s + (p.seconds || 0), 0) };
    doc.runs = (doc.runs || []).concat([run]);
  }
  return { doc, replaced, added };
}

// base: the stored fastest.json; parts: part docs (tools/fastest-kill.js --out). Returns the merged doc.
function mergeFastest(base, parts) {
  const doc = JSON.parse(JSON.stringify(base || { decks: {} })), seen = new Map();
  if (!doc.decks) doc.decks = {};
  for (const [i, p] of parts.entries()) {
    if (!p || !p.decks || Array.isArray(p.decks)) throw new Error('fastest part ' + i + ' has no "decks" object');
    if (doc.standard && p.standard && p.standard !== doc.standard) throw new Error('fastest part ' + i + ' used the standard opponent ' + p.standard + ', the stored file uses ' + doc.standard);
    for (const [f, e] of Object.entries(p.decks)) {
      if (seen.has(f)) throw new Error(f + ' is in two fastest parts (' + seen.get(f) + ' and ' + i + ')');
      seen.set(f, i); doc.decks[f] = e;
    }
    if (Object.keys(p.decks).length) for (const k of ['v', 'standard', 'fallback', 'stage1', 'stage2Seeds', 'about']) if (p[k] !== undefined) doc[k] = p[k];          // header of the newest search (a part with no deck changes nothing)
  }
  const old = Object.keys((base && base.decks) || {}), added = Object.keys(doc.decks).filter(k => !old.includes(k)).sort(), ordered = {};          // the stored order stays (no diff noise), new decks go last, sorted
  old.concat(added).forEach(k => { ordered[k] = doc.decks[k]; }); doc.decks = ordered;
  return doc;
}

const fastestText = e => !e ? '–' : e.none ? 'none' : `T${e.turn}`;
// One row per deck a part touched: old and new from before/after docs. before/after: { brackets (doc), fastest (doc) }; index: index.json decks (old bracket when never checked); ratings: ratings.json doc.
function tableRows(files, before, after, index, ratings) {
  return files.slice().sort().map(file => {
    const ob = (before.brackets.decks || []).find(x => x.file === file), nb = (after.brackets.decks || []).find(x => x.file === file), ix = (index || []).find(d => d.file === file);
    const oldB = ob ? ob.verified : ix && ix.bracket != null ? ix.bracket : null, newB = nb ? nb.verified : null;
    const of = (before.fastest.decks || {})[file], nf = (after.fastest.decks || {})[file];
    const rating = ratings && ratings.decks && ratings.decks[file] ? ratings.decks[file].rating : null;
    const why = [];
    if (!ob) why.push('new'); else {
      if (oldB !== newB) why.push('bracket');
      if (String(medianOf(ob)) !== String(medianOf(nb))) why.push('median');
      if (ob.goldfish && nb && nb.goldfish && ob.goldfish.by5 !== nb.goldfish.by5) why.push('by5');
    }
    if (fastestText(of) !== fastestText(nf)) why.push('fastest');
    return { file, name: nb ? nb.name : ob ? ob.name : file, oldBracket: oldB, newBracket: newB, median: medianOf(nb || ob), by5: (nb || ob || {}).goldfish ? (nb || ob).goldfish.by5 : null, fastest: fastestText(nf), oldFastest: fastestText(of), rating, changed: why };
  });
}
const bk = b => b == null ? '–' : 'B' + b;
function tableMarkdown(rows) {
  const head = ['| Deck | Old bracket | New bracket | Median kill | % by T5 | Fastest | Rating | Changed? |', '|---|---|---|---|---|---|---|---|'];
  const body = rows.map(r => `| ${String(r.name).replace(/\|/g, '/')} (${r.file.replace(/\.txt$/, '')}) | ${bk(r.oldBracket)} | ${bk(r.newBracket)} | ${r.median == null ? '–' : 'T' + r.median} | ${r.by5 == null ? '–' : r.by5} | ${r.fastest}${r.oldFastest !== r.fastest ? ` (was ${r.oldFastest})` : ''} | ${r.rating == null ? '–' : r.rating} | ${r.changed.length ? '**yes**: ' + r.changed.join(', ') : 'no'} |`);
  return head.concat(body).join('\n') + '\n';
}

function main() {
  if (arg('table-from', '')) {          // the table after the ratings exist: before = the snapshot, after = the stored files now
    const from = arg('table-from'), rd = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
    const before = { brackets: rd(path.join(from, 'before-brackets.json'), { decks: [] }), fastest: rd(path.join(from, 'before-fastest.json'), { decks: {} }) }, touched = rd(path.join(from, 'touched.json'), []);
    const rows = tableRows(touched, before, { brackets: rd(path.resolve(arg('brackets', path.join(ROOT, 'docs', 'agents', 'deck-brackets.json'))), { decks: [] }), fastest: rd(path.resolve(arg('fastest', path.join(DECKS, 'fastest.json'))), { decks: {} }) }, rd(path.resolve(arg('index', path.join(DECKS, 'index.json'))), { decks: [] }).decks, rd(arg('ratings', path.join(DECKS, 'ratings.json')), null));
    fs.writeFileSync(arg('table', path.join(from, 'table.md')), tableMarkdown(rows)); console.log(`table: ${rows.length} decks, ${rows.filter(r => r.changed.length).length} changed`); return;
  }
  const dir = arg('parts', ''); if (!dir) { console.error('usage: node tools/merge-deck-parts.js --parts=<dir> [--brackets=..] [--fastest=..] [--index=..] [--ratings=..] [--table=..] [--json=..] [--prune]'); process.exit(2); }
  const BR = path.resolve(arg('brackets', path.join(ROOT, 'docs', 'agents', 'deck-brackets.json'))), FA = path.resolve(arg('fastest', path.join(DECKS, 'fastest.json')));
  const IDX = path.resolve(arg('index', path.join(DECKS, 'index.json'))), RT = arg('ratings', path.join(DECKS, 'ratings.json'));
  const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), readOr = (f, d) => { try { return read(f); } catch (e) { return d; } };
  const snap = arg('snapshot', '');
  const found = findParts(dir), bParts = found.brackets.map(read), fParts = found.fastest.map(read);
  const before = { brackets: readOr(BR, { decks: [] }), fastest: readOr(FA, { decks: {} }) }, index = readOr(IDX, { decks: [] }).decks;
  const b = bParts.length ? mergeBrackets(before.brackets, bParts, { index: process.argv.includes('--prune') ? index : null }) : { doc: before.brackets, replaced: [], added: [] };
  const f = fParts.length ? mergeFastest(before.fastest, fParts) : before.fastest;
  if (snap) { fs.mkdirSync(snap, { recursive: true }); fs.writeFileSync(path.join(snap, 'before-brackets.json'), JSON.stringify(before.brackets)); fs.writeFileSync(path.join(snap, 'before-fastest.json'), JSON.stringify(before.fastest)); }
  if (bParts.length) fs.writeFileSync(BR, JSON.stringify(b.doc, null, 1) + '\n');
  if (fParts.length) fs.writeFileSync(FA, JSON.stringify(f, null, 1) + '\n');
  const touched = [...new Set([...b.replaced, ...b.added, ...fParts.flatMap(p => Object.keys(p.decks))])];
  if (snap) fs.writeFileSync(path.join(snap, 'touched.json'), JSON.stringify(touched));
  const rows = tableRows(touched, before, { brackets: b.doc, fastest: f }, index, readOr(RT, null));
  if (arg('table', '')) fs.writeFileSync(arg('table'), tableMarkdown(rows));
  if (arg('json', '')) fs.writeFileSync(arg('json'), JSON.stringify({ bracketParts: found.brackets.length, fastestParts: found.fastest.length, replaced: b.replaced, added: b.added, rows }, null, 1) + '\n');
  console.log(`merged ${found.brackets.length} bracket parts (${b.replaced.length} replaced, ${b.added.length} added) and ${found.fastest.length} fastest parts (${fParts.reduce((s, p) => s + Object.keys(p.decks).length, 0)} decks); changed: ${rows.filter(r => r.changed.length).length} of ${rows.length}`);
}
if (require.main === module) { try { main(); } catch (e) { console.error('merge-deck-parts: ' + e.message); process.exit(1); } }
module.exports = { findParts, mergeBrackets, mergeFastest, tableRows, tableMarkdown };
