// Every built-in deck plays matches against the next deck without an engine error: commander decks 34-65 of the list.
// (Part of the built-in deck tests: the decks are loaded by tests/lib/builtin-decks-load.js, which every builtin-decks*.test.js shares. Split so each file runs well under 60 s.)
const { loadBuiltinDecks, makeCheck } = require('../lib/builtin-decks-load.js');
const { check, finish } = makeCheck();
const { index, loaded, failures, G, O } = loadBuiltinDecks((d, di, all) => { const cmd = all.map((x, k) => k).filter(k => all[k].commanders.length), p = cmd.indexOf(di); return p >= 0 && ((p >= 33 && p < 65) || (((p - 1 + cmd.length) % cmd.length) >= 33 && ((p - 1 + cmd.length) % cmd.length) < 65)); });
for (const f of failures) check(f[0], false, f[1]);
{ let errs = 0, first = null, games = 0; const cmd = index.decks.map((d, di) => di).filter(di => index.decks[di].commanders.length);
  for (let i = 33; i < Math.min(65, cmd.length); i++) { const A = loaded[cmd[i]], B = loaded[cmd[(i + 1) % cmd.length]]; const r = G.matchMonteCarlo(A.cards, [], B.cards, [], Object.assign({}, O, { turns: 14 }), 2, 5 + i); games += 2; if (r.errors) { errs += r.errors; first = first || A.d.name + ' vs ' + B.d.name + ': ' + String(r.firstError).slice(0, 300); } }
  check(`${games} matches (commander decks 34-65 of the list, each against the next one) run without an engine error`, errs === 0, first || undefined); }

finish();
