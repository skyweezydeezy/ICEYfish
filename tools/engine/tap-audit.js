#!/usr/bin/env node
// CT42: tap / untap / modal-choose lines that read ok or neutral while nothing was built for them (compare the line with what analyze() changed).
//   node tools/engine/tap-audit.js [--all] [--json out.json]      default: the cards of the built-in decks;  --all: the whole set database
const fs = require('fs'), L = require('./lib.js'), G = L.engine();
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
G.traceCoverage(true);
let cards;
if (process.argv.includes('--all')) cards = L.db().all;
else { const seen = new Map(); for (const d of L.index().decks) for (const c of L.loadDeck(d)) if (!seen.has(c.name)) seen.set(c.name, c); cards = [...seen.values()]; }
const TAP = /\b(?:un)?tap(?:s|ped)?\b[^.]*\btarget\b|\btap or untap\b|\btarget [^.]*\b(?:un)?tap\b/i;          // 'tap target X', 'untap target X', 'tap or untap target X'
const hits = [], seen = new Set();
for (const card of cards) {
  if (seen.has(card.name)) continue; seen.add(card.name);
  let an; try { an = G.analyze(Object.assign({ qty: 1 }, card), ['W', 'U', 'B', 'R', 'G']); } catch (e) { continue; }
  const a = an.a || an;
  for (const r of a.coverage || []) {
    if (r.status !== 'ok' && r.status !== 'neutral') continue;
    if (!TAP.test(r.text) || /^\{?t\}?:? (?:untap|tap) target/i.test('')) continue;
    // built = a trigger / activated / loyalty ability whose text covers the line and has effects, any spell effect on an instant or sorcery, or a modal effect (the last line's trace compares against the end of the parse, so it is not reliable)
    const nz = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), ln = nz(r.text.replace(/^[^—]*— /, '')), parts = [].concat(a.triggers || [], a.activated || [], a.pwAbilities || [], a.saga ? a.saga.chapters : [], a.cycleFx ? [{ fx: a.cycleFx.fx, text: r.text }] : [], a.tapAb ? [{ fx: [1], text: r.text }] : []);          // CT45: Saga chapters, a cycling trigger (cycleFx) and Staff of Domination's tap ability (tapAb) count as built
    const built = parts.some(t => t && t.fx && t.fx.length && t.text && (nz(t.text).includes(ln) || ln.includes(nz(t.text)))) || ((a.spellFx || []).length > 0 && /\b(instant|sorcery)\b/i.test(card.type_line || '')) || /"modal"/.test(JSON.stringify(parts));
    // CT48: rules built as a flag the combat / entering / payment code reads (Forbidden Orchard in pay, Tiller Engine in fireEnterWatchers, Reconnaissance and Maze of Ith in afterBlocks, Citadel Siege's Dragons in combatStart, Merrow Reejerey's person trigger in fireCastTriggers, Sword of the Paruns' two abilities)
    if (['orchard', 'tiller', 'recon', 'citadelDragons', 'personCast', 'maze'].some(k => a[k]) || (a.activated || []).some(x => x.key === 'parunsTap' || x.key === 'parunsUntap')) continue;
    if (built) continue;
    hits.push({ card: card.name, status: r.status, src: r.trace ? r.trace.src : null, line: r.text.slice(0, 160) });
  }
}
const out = arg('--json'); if (out) fs.writeFileSync(out, JSON.stringify(hits, null, 1));
console.log(seen.size + ' cards read, ' + hits.length + ' tap/untap lines with nothing built');
for (const h of hits) console.log(h.status.padEnd(8), String(h.src).padEnd(6), h.card, '|', h.line);
