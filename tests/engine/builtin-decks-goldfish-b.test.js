// Every built-in deck plays goldfish games without an engine error: decks 14-31 of the list (the rest: builtin-decks.test.js and its siblings).
// (Part of the built-in deck tests: the decks are loaded by tests/lib/builtin-decks-load.js, which every builtin-decks*.test.js shares. Split so each file runs well under 60 s.)
const { loadBuiltinDecks, makeCheck } = require('../lib/builtin-decks-load.js');
const { check, finish } = makeCheck();
const { index, loaded, failures, G, O } = loadBuiltinDecks((d, di) => di >= 13 && di < 31);
for (const f of failures) check(f[0], false, f[1]);
{ let errs = 0, first = null, games = 0;
  loaded.forEach((L, di) => { if (!L || di < 13 || di >= 31) return; const r = G.monteCarlo(L.cards, Object.assign({}, O, { n: 12 }), 12, 11, null, []); games += 12; if (r.errors) { errs += r.errors; first = first || L.d.name + ': ' + String(r.firstError).slice(0, 300); } });
  check(`${games} goldfish games (twelve with each deck, decks 14-31 of the list) run without an engine error`, errs === 0, first || undefined); }

finish();
