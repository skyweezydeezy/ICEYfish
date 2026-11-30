// Wins by round (winseeds.js): the per-deck store of winning Duel seeds: record, bound, grouping by round, drop; and a stored seed replays to the same winner and turn.
const W = require('../../goldfish/static/winseeds.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const w = (seed, turn, first = 1, opp = 'x.txt') => ({ seed, first, turn, round: turn, opp });
let l = W.record([], [w(1, 3), w(2, 3), w(3, 4), w(1, 3)]);
check('record keeps every win and drops a duplicate (same seed, first, opponent)', l.length === 3);
check('the same seed with the other first player is a different game', W.record(l, [w(1, 3, 0)]).length === 4);
check('junk is ignored', W.record(l, [null, { seed: 'a' }, { seed: 1, first: 5, turn: 3, opp: 'x' }, w(9, 0)]).length === 3);
check('rounds groups by turn, fastest first, with counts', JSON.stringify(W.rounds(l)) === '[{"turn":3,"n":2},{"turn":4,"n":1}]');
check('a round with no win is not listed', !W.rounds(l).some(r => r.turn === 2));
const p0 = W.pick(l, 3, 0), p1 = W.pick(l, 3, 1), p2 = W.pick(l, 3, 2);
check('pick steps through the wins of a round and wraps', p0.win.seed === 1 && p1.win.seed === 2 && p2.win.seed === 1 && p0.of === 2);
check('pick of an empty round is null', W.pick(l, 7, 0) === null);
const many = []; for (let i = 1; i <= 40; i++) many.push(w(i, 5));
check(`at most ${W.PER_TURN} wins per round`, W.record([], many).length === W.PER_TURN);
const mixed = []; for (let t = 2; t <= 7; t++) for (let i = 1; i <= 12; i++) mixed.push(w(t * 100 + i, t));
const b = W.record([], mixed);
check(`at most ${W.MAX} wins in all, the slowest rounds trimmed first`, b.length === W.MAX && W.rounds(b)[0].n === 12 && Math.max(...b.map(x => x.turn)) <= 7 && W.rounds(b).slice(0, 4).every(r => r.n === 12));
check('drop removes exactly that win', W.drop(l, w(2, 3)).length === 2 && !W.drop(l, w(2, 3)).some(x => x.seed === 2));
check('recording again does not grow the list', W.record(l, l).length === l.length);
// a stored seed replays to the same winner and turn (determinism), and a seed that does not win is rejected by the same check
const F = require('../../tools/lib/fastest.js'), L = F.loadDecks(), doc = require('../../goldfish/static/decks/fastest.json'), by = new Map(L.decks.map(d => [d.file, d]));
const [file, e] = Object.entries(doc.decks).find(([, x]) => !x.none);
const A = by.get(file), B = by.get(e.opp), r1 = F.playDuel(A, B, e.seed, e.first), r2 = F.playDuel(A, B, e.seed, e.first);
check('a stored win replays to a win on the same turn, twice', r1.winner === 0 && r1.turn === e.turn && r2.winner === 0 && r2.turn === e.turn, `${file} seed ${e.seed} turn ${e.turn}`);
let found = 0; for (let s = 1; s < 60 && !found; s++) { const r = F.playDuel(A, B, s, 1); if (!(r.winner === 0 && r.turn === e.turn)) found = s; }
check('a seed that does not win on that turn fails the same check (so it would be dropped)', found > 0);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
