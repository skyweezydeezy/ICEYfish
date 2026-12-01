#!/usr/bin/env node
// CT51: every 'neutral' coverage line of cards in the built-in decks, ranked by how many decks play the card, with a test check.
// Output: docs/teach/neutral-queue.txt   card :: tag :: line :: decks :: tested?   (tested = a test in tests/engine mentions the card name; a text-only check does not count, review by hand)
// A line marked DONE in the existing queue file keeps its mark.  node tools/engine/neutral-audit.js [--stdout]
const fs = require('fs'), path = require('path'), L = require('./lib.js'), G = L.engine();
const ROOT = L.ROOT, OUT = path.join(ROOT, 'docs', 'teach', 'neutral-queue.txt');
const done = new Set(); if (fs.existsSync(OUT)) for (const l of fs.readFileSync(OUT, 'utf8').split('\n')) { const m = l.match(/^DONE (.+?) :: /); if (m) done.add(m[1]); }
const tdir = path.join(ROOT, 'tests', 'engine'); const tests = fs.readdirSync(tdir).filter(f => /\.test\.js$/.test(f)).map(f => fs.readFileSync(path.join(tdir, f), 'utf8')).join('\n');
const rows = new Map();
for (const d of L.index().decks) for (const c of L.loadDeck(d)) {
  let an; try { an = G.analyze(Object.assign({ qty: 1 }, c), ['W', 'U', 'B', 'R', 'G']); } catch (e) { continue; } const a = an.a || an;
  for (const r of a.coverage || []) {
    if (r.status !== 'neutral') continue; const k = c.name + ' :: ' + r.text.replace(/\s+/g, ' ').slice(0, 150);
    if (!rows.has(k)) rows.set(k, { card: c.name, tag: r.tag || '', line: r.text.replace(/\s+/g, ' ').slice(0, 150), decks: new Set(), tested: tests.includes(c.name) });
    rows.get(k).decks.add(d.file);
  }
}
const list = [...rows.values()].sort((x, y) => (x.tested - y.tested) || y.decks.size - x.decks.size || x.card.localeCompare(y.card));
const out = list.map(r => (done.has(r.card + ' :: ' + r.line) ? 'DONE ' : 'TODO ') + r.card + ' :: ' + r.line + ' :: [' + r.tag + '] :: ' + r.decks.size + ' decks :: ' + (r.tested ? 'tested' : 'NO TEST'));
const head = '# CT51 neutral-line queue: ' + list.length + ' lines on ' + new Set(list.map(r => r.card)).size + ' cards in the built-in decks. NO TEST first, then by number of decks.\n# "tested" only means a test file names the card: check by hand that it plays the line in a match.\n';
if (process.argv.includes('--stdout')) console.log(out.join('\n')); else { fs.writeFileSync(OUT, head + out.join('\n') + '\n'); console.log(list.length + ' lines, ' + list.filter(r => !r.tested).length + ' with no test anywhere'); }
