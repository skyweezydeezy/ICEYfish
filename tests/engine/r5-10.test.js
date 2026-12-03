// R5-10 (family 13: token creation gaps). "Opponent creates a token" ETB (Slaughter Specialist, Hunted Lammasu, Hunted Horror) and
// Gluttonous Troll (a Food per opponent). Modes: Practice | Goldfish | Duel auto | Duel seated | Pod. Remote: n/a (no question reaches the other device when the opponent is the only choice).
// Plundering Barbarian ("Create a Treasure token") already works on live (the probe's SILENT is only the capital C): checked in practice + duel.
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => Object.assign({}, dbn.get(n), { qty: 1 });
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const NAMES = ['Plundering Barbarian', 'Gluttonous Troll', 'Slaughter Specialist', 'Hunted Lammasu', 'Hunted Horror'];
const deck = G.buildDeck(['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Memnite', 'Serra Angel'].concat(NAMES).map(find), []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
const by = n => deck.unique.find(c => c.name === n);
const clear = g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.library = g.library.slice(0, 40); g.life = 40; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.enteredTurn = 1; return p; };
const lands = g => { for (const b of ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest']) for (let i = 0; i < 3; i++) put(g, b); };
const toks = (g, n) => g.battlefield.filter(p => p.token && p.card.name === n).length;
function scene(mode, seed) {
  const mk = s => { const g = G.newGame(deck, O, s); clear(g); return g; };
  if (mode === 'practice') { const g = mk(seed); lands(g); return { g, os: [] }; }
  if (mode === 'pod') { const P = G.newPod([deck, deck, deck, deck], [O, O, O, O], seed, ['You', 'B', 'C', 'D'], 0); P.games.forEach(clear); P.games.forEach(x => { x.activeTurn = x === P.games[0]; }); const g = P.games[0]; lands(g); return { g, os: P.games.slice(1) }; }
  const a = mk(seed), b = mk(seed + 1); G.linkMatch(a, b); a.activeTurn = true; b.activeTurn = false; lands(a); lands(b); return { g: a, os: [b] };
}
function cast(g, n, seated) {
  const i = { iid: g.nextIid++, card: by(n) }; g.hand.push(i); const qs = [];
  if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  try { G.castCard(g, i); } finally { g.ask = null; } return qs;
}
// card -> [token name, count on each opponent]
const SPEC = { 'Slaughter Specialist': ['Human', 1, true], 'Hunted Lammasu': ['Horror', 1, false], 'Hunted Horror': ['Centaur', 2, false] };
for (const mode of ['practice', 'auto', 'seat', 'pod']) for (const n of Object.keys(SPEC)) T(n + ' ' + mode, () => {
  const [tk, k, each] = SPEC[n]; const { g, os } = scene(mode, 5 + n.length); const qs = cast(g, n, mode === 'seat' || mode === 'pod');
  const lab = `${n} [${mode}]`;
  check(lab + ': the caster makes none of the tokens', toks(g, tk) === 0, g.battlefield.map(p => p.card.name).join());
  if (mode === 'practice') { check(lab + ': no opponent: no crash, the card is on the board', g.battlefield.some(p => p.card.name === n)); return; }
  const got = os.map(o => toks(o, tk));
  if (mode === 'pod' && !each) check(lab + ': exactly one opponent (the targeted one) gets ' + k, got.filter(x => x === k).length === 1 && got.filter(x => x === 0).length === os.length - 1, got.join());
  else check(lab + ': every opponent gets ' + k, got.every(x => x === k), got.join());
  if (mode === 'seat' || mode === 'pod') check(lab + ': every question has legal options', qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi));
});
for (const mode of ['practice', 'auto', 'seat', 'pod']) T('Gluttonous Troll ' + mode, () => {
  const { g, os } = scene(mode, 21); cast(g, 'Gluttonous Troll', mode === 'seat' || mode === 'pod');
  const want = mode === 'pod' ? 3 : 1; check(`Gluttonous Troll [${mode}]: ${want} Food(s), one per opponent`, toks(g, 'Food') === want, toks(g, 'Food'));
});
for (const mode of ['practice', 'auto']) T('Plundering Barbarian ' + mode, () => { const { g } = scene(mode, 9); cast(g, 'Plundering Barbarian'); check(`Plundering Barbarian [${mode}]: one Treasure`, toks(g, 'Treasure') === 1); });
T('goldfish simulate', () => { const r = G.simulate(deck, Object.assign({}, O, { games: 30 })); check('goldfish: simulate runs with the cards in the deck', !!r); });
console.log(`r5-10: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
