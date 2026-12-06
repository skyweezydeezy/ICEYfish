// deck-import-6: the five Drive decks added by DECK-IMPORT-6 (Blinking Bridge, Plenty of Fish, Ignoble Gases, Land Shark, Deep Cuts) load and play without an engine error
// in every table mode: Build (list parses, 100 cards, every card in the database, commander found, the index line and the bracket lines agree),
// Practice/goldfish (single player), Duel 1v1 (the deck in each seat against another built-in deck), Pod (the deck among four).
// Card-level tests live in crystal-shard.test.js / peel-from-reality.test.js (the two cards taught for Blinking Bridge).
const fs = require('fs'), path = require('path');
const { loadBuiltinDecks, makeCheck } = require('../lib/builtin-decks-load.js');
const { check, finish } = makeCheck();
const FILES = ['blinking-bridge', 'plenty-of-fish', 'ignoble-gases', 'land-shark', 'deep-cuts'];
const NAMES = { 'blinking-bridge': 'Esika, God of the Tree // The Prismatic Bridge', 'plenty-of-fish': 'Salinae, the Ocean Mother', 'ignoble-gases': 'The Noble Serpent', 'land-shark': 'Goramou the Coral-Taken', 'deep-cuts': '"Zekes, Acid Rock Fan"' };
const { index, loaded, failures, G, O } = loadBuiltinDecks(d => FILES.includes(d.file.replace(/\.txt$/, '')));
for (const f of failures) check(f[0], false, f[1]);
const mine = FILES.map(f => loaded[index.decks.findIndex(d => d.file === f + '.txt')]);
// the opponent for the duel/pod: two other built-in commander decks, loaded the same way
const others = loadBuiltinDecks(d => /^(second-helpings|five-golden-rings|void-tax)\.txt$/.test(d.file)).loaded.filter(Boolean);

FILES.forEach((f, i) => {
  const L = mine[i], name = L && L.d.name;
  check(`${f} [Build]: the deck is in the index with 100 cards, a commander and a bracket line`, !!L && L.d.cards === 100 && L.d.commanders.length === 1 && L.d.bracket >= 3, L && JSON.stringify([L.d.cards, L.d.commanders, L.d.bracket]));
  if (!L) return;
  check(`${f} [Build]: the commander is ${NAMES[f]} and is marked as the commander`, L.cards.some(c => c.commander && c.name === NAMES[f].replace(/"/g, '')) || L.cards.some(c => c.commander && c.name === NAMES[f]), L.cards.filter(c => c.commander).map(c => c.name).join('|'));
  const txt = fs.readFileSync(path.join(__dirname, '..', '..', 'goldfish', 'static', 'decks', f + '.txt'), 'utf8');
  check(`${f} [Build]: the file carries the verified bracket and the "Checked by ICEYfish" line`, /^\/\/ Bracket [345]$/m.test(txt) && /^\/\/ Checked by ICEYfish \(v\d+, 20,000 games\)/m.test(txt));
  let err = null, done = 0; try { for (let sd = 1; sd <= 6; sd++) { G.simulate(L.deck, Object.assign({}, O, { turns: 12 }), 40 + sd); done++; } } catch (e) { err = e; }
  check(`${f} [Practice/goldfish]: 6 seeded goldfish games finish, no throw or hang`, !err && done === 6, err ? String(err.stack || err).slice(0, 200) : done);
  const opp = others[i % others.length];
  const r1 = G.matchMonteCarlo(L.cards, [], opp.cards, [], Object.assign({}, O, { turns: 14 }), 4, 70 + i);
  check(`${f} [Duel auto]: 4 matches against ${opp.d.name}, the deck in the first and the second seat, no engine error`, !r1.errors, r1.firstError && String(r1.firstError).slice(0, 200));
  const r2 = G.matchMonteCarlo(opp.cards, [], L.cards, [], Object.assign({}, O, { turns: 14 }), 4, 80 + i);
  check(`${f} [Duel auto b]: 4 matches with the deck in the second seat, no engine error`, !r2.errors, r2.firstError && String(r2.firstError).slice(0, 200));
  const ps = [L].concat(others.slice(0, 3)).map(x => ({ cards: x.cards, tokens: [], name: x.d.name, policy: {} }));
  const r3 = G.podMonteCarlo(ps, Object.assign({}, O, { turns: 16 }), 2, 90 + i);
  check(`${f} [Pod]: 2 four-player pod games with the deck in seat 1, no engine error`, !r3.errors, r3.firstError && String(r3.firstError).slice(0, 200));
});
// every built-in deck file reads one or two commanders and a library of at least 90 cards (a list with no "// DECK" line once read all 94 cards as commanders: the game crashed on an empty library)
{ const Source = require('../../goldfish/static/source.js'), DECKS = path.join(__dirname, '..', '..', 'goldfish', 'static', 'decks'), bad = [];
  for (const d of index.decks) { const e = Source.parseDecklist(fs.readFileSync(path.join(DECKS, d.file), 'utf8')), cmd = e.filter(x => x.commander).length, lib = e.filter(x => !x.commander).reduce((n, x) => n + x.qty, 0); if (d.commanders.length && (cmd < 1 || cmd > 2 || lib < 90)) bad.push(d.file + ' (' + cmd + ' commanders, ' + lib + ' library)'); }
  check('every built-in Commander deck file parses with 1-2 commanders and a library of 90+ cards', bad.length === 0, bad.join(', ') || index.decks.length + ' decks'); }
finish();
