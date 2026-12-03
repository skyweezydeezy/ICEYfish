// FIX-PHYLIFE: a seated person's look at what they could do (the abilities offered next to a counter question, the priority round) must not
// write the engine's cost scratch (_phyLife, _krrik, ...) on a card the autopilot never looks at. Found by DECK-CT: Cheap Thrills v Current Without End,
// seed 13, the person in seat 1, every default: in round 8 a 'topDraw' ability gate (can the top card of the library be paid for?) costed the
// library's top card (Phyrexian Metamorph) and left "_phyLife": 2 on it, so the seated game's state differed from the autopilot's.
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const F = require(path.join(ROOT, 'tools', 'lib', 'fastest.js')), G = F.G, D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const O = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const L = F.loadDecks(), by = new Map(L.decks.map(d => [d.file, d]));

// every default from the seat matches the autopilot's game, turn by turn (the DECK-CT repro, and its mirror seat and seat 0 on the same seed)
for (const [a, b, seed, seat] of [['cheap-thrills.txt', 'current-without-end.txt', 13, 1], ['cheap-thrills.txt', 'current-without-end.txt', 13, 0], ['current-without-end.txt', 'cheap-thrills.txt', 13, 0]]) {
  const A = by.get(a), B = by.get(b), mk = () => G.newPod([A.deck, B.deck], [O, O], seed, ['a', 'b'], 0);
  const H = mk(), P = mk(); D.seat(H.games[seat]);
  let where = null, qs = 0;
  for (let r = 0; r < 14 && H.match.winner == null && !where; r++) for (let k = 0; k < 2 && !where; k++) {
    if (H.match.winner != null) break;
    const pid = H.match.order[k].pid;
    D.resolveSync(H.games, seat, gs => D.playPlan(gs, pid), () => { qs++; return 'auto'; }); D.playPlan(P.games, pid);
    const x = D.dump(H.games), y = D.dump(P.games);
    if (x !== y) { let i = 0; while (x[i] === y[i]) i++; where = `round ${r} pid ${pid}: ${x.slice(Math.max(0, i - 80), i + 60)}`; }
  }
  check(`${a} v ${b}, seed ${seed}, the person in seat ${seat} takes every default (${qs} questions): the same game as the autopilot`, !where, where || undefined);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
