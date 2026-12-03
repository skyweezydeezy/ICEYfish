// Every built-in deck (goldfish/static/decks): all its cards are in the set database, every rules line is read by the engine,
// and the decks play goldfish games without an engine error. This file: the static checks for ALL decks, and the goldfish games of the first 13 decks.
// The goldfish games of the other decks: builtin-decks-goldfish-b/c/d.test.js. Matches and pods: builtin-decks-play*.test.js. (Deck loading, shared: tests/lib/builtin-decks-load.js.)
const { loadBuiltinDecks, makeCheck } = require('../lib/builtin-decks-load.js');
const { check, finish } = makeCheck();
const { index, loaded, missing, unread, seenKnown, KNOWN, failures, G, O } = loadBuiltinDecks(() => true);
for (const f of failures) check(f[0], false, f[1]);
check(`all ${index.decks.length} built-in decks: every card is in the set database`, missing === 0, missing + ' missing');
check(`all ${index.decks.length} built-in decks: every rules line is read (none "in development")`, unread === 0, unread + ' unread lines');
check(`every line in t145-known-partial.txt is still partial (taught lines come off the list)`, seenKnown.size === KNOWN.size, [...KNOWN].filter(k => !seenKnown.has(k)).slice(0, 5).join(' || '));

{ let errs = 0, first = null, games = 0;
  loaded.forEach((L, di) => { if (!L || di < 0 || di >= 13) return; const r = G.monteCarlo(L.cards, Object.assign({}, O, { n: 12 }), 12, 11, null, []); games += 12; if (r.errors) { errs += r.errors; first = first || L.d.name + ': ' + String(r.firstError).slice(0, 300); } });
  check(`${games} goldfish games (twelve with each deck, decks 1-13 of the list) run without an engine error`, errs === 0, first || undefined); }

finish();
