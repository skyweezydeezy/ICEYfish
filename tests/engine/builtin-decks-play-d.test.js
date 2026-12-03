// Every built-in deck plays four-player pod games without an engine error: commander decks 33-64 of the list (groups of four).
// (Part of the built-in deck tests: the decks are loaded by tests/lib/builtin-decks-load.js, which every builtin-decks*.test.js shares. Split so each file runs well under 60 s.)
const { loadBuiltinDecks, makeCheck } = require('../lib/builtin-decks-load.js');
const { check, finish } = makeCheck();
const { index, loaded, failures, G, O } = loadBuiltinDecks((d, di, all) => { const cmd = all.map((x, k) => k).filter(k => all[k].commanders.length), p = cmd.indexOf(di); return p >= 32 && p < 64; });
for (const f of failures) check(f[0], false, f[1]);
{ let errs = 0, first = null, games = 0; const cmd = index.decks.map((d, di) => di).filter(di => index.decks[di].commanders.length);
  for (let i = 32; i + 3 < cmd.length && i < 64; i += 4) { const ps = cmd.slice(i, i + 4).map(di => ({ cards: loaded[di].cards, tokens: [], name: loaded[di].d.name, policy: {} })); const r = G.podMonteCarlo(ps, Object.assign({}, O, { turns: 16 }), 3, 9 + i); games += 3; if (r.errors) { errs += r.errors; first = first || ps.map(p => p.name).join(' / ') + ': ' + String(r.firstError).slice(0, 300); } }
  check(`${games} four-player pod games (commander decks 33-64 of the list) run without an engine error`, errs === 0, first || undefined); }

finish();
