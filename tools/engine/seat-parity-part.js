// SEAT-PARITY: a seated person who takes every default plays exactly the autopilot's game (firm requirement 8).
// FIX-PHYLIFE's sweep of Cheap Thrills against every built-in deck (both orders, seeds 11/12/13, both seats) found six games where they parted;
// each is replayed here turn by turn, the seated copy against a copy nobody plays, and D.dump must match after every turn.
// TEST-FAST: the six cases are split over K files (case i runs in part i % K; tests/engine/seat-parity*.test.js call main(k, K)); was one file of 40 s alone.
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const F = require(path.join(ROOT, 'tools', 'lib', 'fastest.js')), G = F.G, D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
function main(PART, PARTS) {
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const O = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let by;          // only the decks of this part's cases are built (loadDecks(only): building all 85 was 10 s of every part)
const parity = (a, b, seed, seat) => {
  const A = by.get(a + '.txt'), B = by.get(b + '.txt'), mk = () => G.newPod([A.deck, B.deck], [O, O], seed, ['a', 'b'], 0);
  const H = mk(), P = mk(); D.seat(H.games[seat]);
  let where = null, qs = 0;
  for (let r = 0; r < 14 && H.match.winner == null && !where; r++) for (let k = 0; k < 2 && !where; k++) {
    if (H.match.winner != null) break;
    const pid = H.match.order[k].pid;
    D.resolveSync(H.games, seat, gs => D.playPlan(gs, pid), () => { qs++; return 'auto'; }); D.playPlan(P.games, pid);
    const x = D.dump(H.games), y = D.dump(P.games);
    if (x !== y) { let i = 0; while (x[i] === y[i]) i++; where = `round ${r} pid ${pid}: person ${x.slice(Math.max(0, i - 80), i + 60)} /// autopilot ${y.slice(i, i + 60)}`; }
  }
  return { where, qs };
};
const CASES = [
  ['hatsune-miku', 'cheap-thrills', 13, 1, 'Talisman of Curiosity pain with Kinnan out'],
  ['mob-storm', 'cheap-thrills', 13, 1, 'Talisman of Curiosity pain with Kinnan out'],
  ['moving-parts', 'cheap-thrills', 12, 1, 'Talisman of Curiosity pain with Kinnan out'],
  ['cheap-thrills', 'mermaids', 11, 0, 'Thrasios scry'],
  ['the-shoal-must-go-on', 'cheap-thrills', 12, 0, 'attack size'],
  ['fine-print-fatal-clause', 'cheap-thrills', 13, 0, "the opponent's turn: instant-speed cast"],
];
const mine = CASES.filter((c, i) => i % PARTS === PART);
by = new Map(F.loadDecks([...new Set([].concat(...mine.map(c => [c[0], c[1]])))]).decks.map(d => [d.file, d]));
mine.forEach(([a, b, seed, seat, what]) => {
  const { where, qs } = parity(a, b, seed, seat);
  check(`${a} v ${b}, seed ${seed}, seat ${seat} (${what}), every default (${qs} questions): the autopilot's game`, !where, where || undefined);
});
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
}
module.exports = main;
