// precon-decks: the official Commander precons added as built-in decks (PRE-DECKS, wave 1 of docs/teach/precon-queue.md) load and play without an engine error
// in every table mode: Build (list parses with 1-2 commanders, 100 cards, every card in the database, commander found, a verified bracket and the
// "Checked by ICEYfish" line), Practice/goldfish (single player), Duel 1v1 (the deck in each seat against another built-in deck), Pod (the deck among four).
// The cards these decks needed were taught in pre-w1a/b/c (live in v382/v383); card-level checks live in those test files.
const fs = require('fs'), path = require('path');
const { loadBuiltinDecks, makeCheck } = require('../lib/builtin-decks-load.js');
const { check, finish } = makeCheck();
// stem -> commander(s) as the deck file names them
const DECKS = {
  'calling-all-angels': ['Giada, Font of Hope'],
  'enduring-enchantments': ['Anikthea, Hand of Erebos'],
  'draconic-dissent': ['Firkraag, Cunning Instigator'],
  'explorers-of-the-deep': ['Hakbal of the Surging Soul'],
  'keen-engineering': ['Sai, Master Thopterist'],
  'primal-genesis': ['Ghired, Conclave Exile'],
  'riders-of-rohan': ['Éowyn, Shieldmaiden'],
  'tramplesaurus-rex': ['Ghalta, Primal Hunger'],
  'angels-theyre-just-like-us-but-cooler-and-with-wings': ['Gisela, the Broken Blade'],
  'eldrazi-unbound': ['Zhulodok, Void Gorger'],
};
const FILES = Object.keys(DECKS);
const DIR = path.join(__dirname, '..', '..', 'goldfish', 'static', 'decks');
const Source = require('../../goldfish/static/source.js');
const { index, loaded, failures, G, O } = loadBuiltinDecks(d => FILES.includes(d.file.replace(/\.txt$/, '')));
for (const f of failures) check(f[0], false, f[1]);
const others = loadBuiltinDecks(d => /^(second-helpings|five-golden-rings|void-tax)\.txt$/.test(d.file)).loaded.filter(Boolean);

FILES.forEach((f, i) => {
  const L = loaded[index.decks.findIndex(d => d.file === f + '.txt')];
  check(`${f} [Build]: the deck is in the index with 100 cards, ${DECKS[f].length} commander(s) and a bracket`, !!L && L.d.cards === 100 && L.d.commanders.length === DECKS[f].length && L.d.bracket >= 1 && L.d.bracket <= 5, L && JSON.stringify([L.d.cards, L.d.commanders, L.d.bracket]));
  if (!L) return;
  const txt = fs.readFileSync(path.join(DIR, f + '.txt'), 'utf8'), e = Source.parseDecklist(txt);
  const cmd = e.filter(x => x.commander), lib = e.filter(x => !x.commander).reduce((n, x) => n + x.qty, 0) + cmd.reduce((n, x) => n + x.qty, 0);
  check(`${f} [Build]: the list parses with 1-2 commanders (${DECKS[f].join(' + ')}) and 100 cards in all`, cmd.length >= 1 && cmd.length <= 2 && DECKS[f].every(n => cmd.some(c => c.name === n || c.name.split(' // ')[0] === n)) && lib === 100, cmd.map(c => c.name).join('|') + ' / ' + lib);
  check(`${f} [Build]: the commander is marked as the commander in the loaded deck`, DECKS[f].every(n => L.cards.some(c => c.commander && (c.name === n || c.name.split(' // ')[0] === n))), L.cards.filter(c => c.commander).map(c => c.name).join('|'));
  check(`${f} [Build]: the file carries the verified bracket (= index) and the "Checked by ICEYfish" line`, new RegExp('^// Bracket ' + L.d.bracket + '$', 'm').test(txt) && /^\/\/ Checked by ICEYfish \(v\d+, 20,000 games\)/m.test(txt) && /^\/\/ Official precon/m.test(txt));
  let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(L.deck, Object.assign({}, O, { turns: 12 }), 40 + sd); done++; } } catch (x) { err = x; }
  check(`${f} [Practice/goldfish]: 4 seeded goldfish games finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  const opp = others[i % others.length];
  const r1 = G.matchMonteCarlo(L.cards, [], opp.cards, [], Object.assign({}, O, { turns: 14 }), 3, 70 + i);
  check(`${f} [Duel auto]: 3 matches against ${opp.d.name} with the deck in the first seat, no engine error`, !r1.errors, r1.firstError && String(r1.firstError).slice(0, 200));
  const r2 = G.matchMonteCarlo(opp.cards, [], L.cards, [], Object.assign({}, O, { turns: 14 }), 3, 80 + i);
  check(`${f} [Duel auto b]: 3 matches with the deck in the second seat, no engine error`, !r2.errors, r2.firstError && String(r2.firstError).slice(0, 200));
  const ps = [L].concat(others.slice(0, 3)).map(x => ({ cards: x.cards, tokens: [], name: x.d.name, policy: {} }));
  const r3 = G.podMonteCarlo(ps, Object.assign({}, O, { turns: 16 }), 2, 90 + i);
  check(`${f} [Pod]: 2 four-player pod games with the deck in seat 1, no engine error`, !r3.errors, r3.firstError && String(r3.firstError).slice(0, 200));
});
finish();
