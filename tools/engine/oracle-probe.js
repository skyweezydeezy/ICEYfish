#!/usr/bin/env node
// Oracle probe: does every Oracle line the engine calls 'ok' actually DO something when the card is played?
// The static coverage report (false-ok.js) only checks that a rule was matched. This plays the card: it is cast in a linked
// 1v1 match with plenty of mana, a stocked opponent and a stocked library, and the events and the state change are read back.
//   node tools/engine/oracle-probe.js "Ulamog, the Defiler" "Kozilek, Butcher of Truth"   probe these cards, print every line
//   node tools/engine/oracle-probe.js --type Eldrazi [--limit 200] [--silent]               every card whose type line has the word
//   node tools/engine/oracle-probe.js --text "exile the top" --silent                       every card whose Oracle text has the phrase
//   node tools/engine/oracle-probe.js --deck "Fae Accompli"                                 the cards of one built-in deck (by deck name)
//   --silent  print only cards with a line that read 'ok' but left no trace   --json out.json  write every result
// Verdict per line: FIRED (a trigger/note event carries the line, or the state changed in a way only it explains),
//   STATIC (a rule that is not an event: keyword, replacement, cost change; it needs its own scenario), SILENT (marked ok/neutral,
//   was a playable ability line and nothing happened: the bug to chase), IGNORED/PARTIAL (the engine says it does not read it).
// A line whose trigger needs a later game event (attacks, dies, an opponent casts) is probed by the event it waits for where the
// probe can make it (enters, cast, attack, a creature dying), otherwise it is STATIC-WAIT: listed, not judged.
const fs = require('fs'), path = require('path'), L = require('./lib.js'), G = L.engine();
const ROOT = L.ROOT;
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const has = k => process.argv.includes(k);
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const norm = (s, name) => String(s || '').toLowerCase().split(String(name || '').toLowerCase()).join('~').replace(/[^a-z0-9~{}+\-/ ]+/g, ' ').replace(/\s+/g, ' ').trim();

function probe(card) {
  const name = card.name, res = { card: name, lines: [], error: null };
  try {
    const deck = G.buildDeck(base.cards.slice(0, 40).concat([Object.assign({}, card, { qty: 1 })]), base.tokens);
    const mine = deck.unique.find(c => c.name === name);
    if (!mine) { res.error = 'not in the built deck'; return res; }
    const an = mine.a, cov = an.coverage || [];
    const g = G.newGame(deck, O, 3), b = G.newGame(deck, O, 4); G.linkMatch(g, b);
    g.turn = 8; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = [];
    b.turn = 8; b.hand = b.hand.slice(0, 5); b.library = b.library.slice(0, 40); b.graveyard = []; b.exile = [];
    const land = deck.unique.find(x => /Basic Land/.test(x.type_line || '') && /Mountain/.test(x.name)) || deck.unique.find(x => /Land/.test(x.type_line || ''));
    for (let i = 0; i < 14; i++) G.enterWithTriggers(g, { iid: g.nextIid++, card: land }, {}, []);
    g.battlefield.forEach(p => { p.sick = false; p.tapped = false; p.enteredTurn = 1; });
    g.library = g.library.slice(0, 40);
    const before = { oppLib: b.library.length, oppGrave: b.graveyard.length, oppExile: b.exile.length, oppBf: b.battlefield.length, oppHand: b.hand.length, oppLife: b.life,
      lib: g.library.length, hand: g.hand.length, grave: g.graveyard.length, exile: g.exile.length, bf: g.battlefield.length, life: g.life };
    const inst = { iid: g.nextIid++, card: mine }; g.hand.push(inst);
    let ev = []; try { ev = G.castCard(g, inst, true) || []; } catch (e) { res.error = 'cast threw: ' + String(e && e.message || e).slice(0, 120); }
    const events = Array.isArray(ev) ? ev : [];
    const after = { oppLib: b.library.length, oppGrave: b.graveyard.length, oppExile: b.exile.length, oppBf: b.battlefield.length, oppHand: b.hand.length, oppLife: b.life,
      lib: g.library.length, hand: g.hand.length, grave: g.graveyard.length, exile: g.exile.length, bf: g.battlefield.length, life: g.life };
    const moved = Object.keys(before).filter(k => before[k] !== after[k]);
    const onBf = g.battlefield.some(p => p.card === mine || p.inst === inst);
    res.cast = onBf || g.graveyard.some(x => x.card === mine) || g.exile.some(x => x.card === mine) ? 'resolved' : 'did-not-resolve';
    res.moved = moved.map(k => k + ' ' + before[k] + '->' + after[k]);
    res.eventTexts = events.filter(e => e.text).map(e => e.type + ': ' + e.text);
    const evNorm = events.filter(e => e.text).map(e => norm(e.text, name));
    for (const r of cov) {
      const t = norm(r.text, name), head = t.slice(0, 40), st = r.status;
      let v;
      if (st === 'ignored' || st === 'partial' || st === 'unread') v = (st || 'IGNORED').toUpperCase();
      else if (evNorm.some(x => x.includes(head) || (head.length > 12 && t.includes(x.slice(0, 40)) && x.length > 12))) v = 'FIRED';
      else if (/^(when|whenever|at the beginning)/i.test(r.text.replace(/\bthis\b/gi, '~')) && !/enters|cast/i.test(r.text.slice(0, 40))) v = 'STATIC-WAIT';
      else if (/^(when(ever)? (~|this)[^,]* enters|when you cast)/i.test(r.text.replace(/\bthis\b/gi, '~').replace(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '~'))) v = 'SILENT';
      else if (/^[a-z ]+(—.*)?$/i.test(r.text) && r.text.length < 40) v = 'STATIC';
      else v = 'STATIC';
      res.lines.push({ status: st, verdict: v, line: r.text.slice(0, 160), src: r.trace && r.trace.src, changed: r.trace && r.trace.changed });
    }
  } catch (e) { res.error = String(e && e.message || e).slice(0, 160); }
  return res;
}

const names = process.argv.slice(2).filter((x, i, a) => !x.startsWith('--') && !['--type', '--text', '--limit', '--json', '--deck'].includes(a[i - 1]));
let cards = [];
if (names.length) cards = names.map(n => L.db().byName.get(n)).filter(Boolean);
else if (arg('--type')) { const w = arg('--type').toLowerCase(); cards = L.db().all.filter(c => !(c.type_line || '').includes('Land') && (c.type_line || '').toLowerCase().includes(w)); }
else if (arg('--text')) { const w = arg('--text').toLowerCase(); cards = L.db().all.filter(c => !(c.type_line || '').includes('Land') && ((c.oracle_text || '').toLowerCase().includes(w))); }
else if (arg('--deck')) { const d = L.index().decks.find(d => d.name === arg('--deck') || d.file === arg('--deck')); if (!d) { console.error('no such deck'); process.exit(2); } cards = L.loadDeck(d).filter(c => !(c.type_line || '').includes('Land')); }
else { console.error('give card names, or --type X, --text "phrase", or --deck NAME'); process.exit(2); }
const seen = new Set(); cards = cards.filter(c => !seen.has(c.name) && seen.add(c.name));
cards = cards.slice(0, +(arg('--limit') || 200));
const out = [];
let bad = 0;
for (const c of cards) {
  const r = probe(c); out.push(r);
  const silent = r.lines.filter(l => l.verdict === 'SILENT'), unread = r.lines.filter(l => ['IGNORED', 'PARTIAL', 'UNREAD'].includes(l.verdict));
  if (silent.length || r.error || r.cast === 'did-not-resolve' || unread.length) bad++;
  if (has('--silent') && !(silent.length || r.error)) continue;
  console.log(`\n${r.card}  [${r.cast || 'n/a'}]${r.error ? '  ERROR ' + r.error : ''}   state: ${r.moved && r.moved.length ? r.moved.join(', ') : 'nothing moved'}`);
  for (const l of r.lines) console.log(`  ${l.verdict.padEnd(11)} ${String(l.status).padEnd(8)} ${l.line}`);
}
console.log(`\n${cards.length} cards probed, ${bad} with a SILENT/unread line, an error or no resolve`);
const j = arg('--json'); if (j) fs.writeFileSync(j, JSON.stringify(out, null, 1));
