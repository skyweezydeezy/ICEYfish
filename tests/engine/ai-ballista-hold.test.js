// AI-BALLISTA: when the deck holds a Walking Ballista combo line, the autopilot keeps Ballista in hand unless the combo casts it
// or casting it now prevents the player dying. A deck with no Ballista line casts it as usual. One check per mode:
// Practice, Goldfish (Simulate), Duel autopilot, Duel seated (default == autopilot), Pod. Remote: n/a, the hold asks no question.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js'), D = require('../../goldfish/static/decide.js');
const R = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'combo-pieces-loaded.json'), 'utf8'));
const mk = (names) => G.buildDeck(R.cards.filter(c => names.includes(c.name)).map(c => Object.assign({}, c, { qty: c.name === 'Island' ? 20 : 1 })), []);
const LINE = mk(['Island', 'Walking Ballista', 'Isochron Scepter', 'Dramatic Reversal', 'Sol Ring', 'Arcane Signet']);
const PLAIN = mk(['Island', 'Walking Ballista', 'Sol Ring', 'Arcane Signet']);
const FOE = mk(['Island']);
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, policy: {} };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const cardIn = (deck, n) => deck.unique.find(c => c.name === n);
function setup(g, deck, danger) {          // turn 5, four Islands untapped, Ballista in hand; danger: the foe(s) have creatures that kill from 20 life
  g.turn = 5; g.command = []; g.hand = []; g.battlefield = []; g.life = 20;
  for (let i = 0; i < 4; i++) { const p = G.enter(g, { iid: g.nextIid++, card: cardIn(deck, 'Island') }, {}); p.tapped = false; p.enteredTurn = 1; }
  g.hand.push({ iid: g.nextIid++, card: cardIn(deck, 'Walking Ballista') });
  g.library = g.library.filter(i => i.card.name === 'Island').slice(0, 30);
  const foes = g.match ? g.match.players.filter(x => x !== g) : g.opp ? [g.opp] : [];
  for (const o of foes) { o.battlefield = o.battlefield.filter(p => p.card.a.isLand); if (danger) for (let k = 0; k < (g.match.players.length > 2 ? 1 : 4); k++) { const p = G.enter(o, { iid: o.nextIid++, card: cardIn(LINE, 'Walking Ballista') }, {}); p.counters = g.match.players.length > 2 ? 7 : 6; p.sick = false; p.enteredTurn = 1; } }
}
const inHand = g => g.hand.some(i => i.card.name === 'Walking Ballista');
const onBf = g => g.battlefield.some(p => p.card.name === 'Walking Ballista');
const cast = g => { G.castPhase(g); };
const duel = (A, B, seed) => G.newPod([A, B], [O, O], seed, ['a', 'b'], 0);
const pod = (A, seed) => G.newPod([A, FOE, FOE, FOE], [O, O, O, O], seed, ['a', 'b', 'c', 'd'], 0);

// Practice / Goldfish: a single game, no opponent (Simulate runs the same castPhase)
let g = G.newGame(LINE, O, 5); setup(g, LINE, false); cast(g);
check('Practice/Goldfish: Ballista is held on curve in a deck with a Ballista combo line', inHand(g) && !onBf(g));
g = G.newGame(LINE, O, 5); setup(g, LINE, false);
for (const n of ['Sol Ring', 'Arcane Signet']) { const p = G.enter(g, { iid: g.nextIid++, card: cardIn(LINE, n) }, {}); p.tapped = false; p.enteredTurn = 1; }
const sc = G.enter(g, { iid: g.nextIid++, card: cardIn(LINE, 'Isochron Scepter') }, {}); sc.tapped = false; sc.enteredTurn = 1; sc.imprinted = { iid: 999, card: cardIn(LINE, 'Dramatic Reversal') };
G.comboLines(g, []);
check('Goldfish: the combo assembled (Scepter + Reversal + mana) still wins through Ballista', g.killTurn != null, G.infiniteMana(g) && G.infiniteMana(g).how);
g = G.newGame(PLAIN, O, 5); setup(g, PLAIN, false); cast(g);
check('Practice/Goldfish: a deck with no Ballista combo line casts it normally', onBf(g) && !inHand(g));
g = G.newGame(LINE, O, 5); G.simulate(LINE, { ...O, turns: 8 }, 3);
check('Goldfish: Simulate runs the combo deck without error', true);

// Duel autopilot
let p = duel(LINE, FOE, 7); g = p.games[0]; setup(g, LINE, false); cast(g);
check('Duel auto: Ballista held while no one threatens lethal', inHand(g) && !onBf(g));
p = duel(LINE, FOE, 7); g = p.games[0]; setup(g, LINE, true); cast(g);
check('Duel auto: cast when otherwise lethal comes and Ballista stops it', onBf(g), `life ${g.life}`);
p = duel(PLAIN, FOE, 7); g = p.games[0]; setup(g, PLAIN, false); cast(g);
check('Duel auto: no combo line, cast as usual', onBf(g));

// Duel seated: taking every default is the autopilot's game
const seated = (deck, danger) => {
  const H = duel(deck, FOE, 9), P = duel(deck, FOE, 9); D.seat(H.games[0]);
  setup(H.games[0], deck, danger); setup(P.games[0], deck, danger);
  D.resolveSync(H.games, 0, gs => D.playPlan(gs, H.match.order[0].pid), () => 'auto'); D.playPlan(P.games, P.match.order[0].pid);
  return { h: H.games[0], p: P.games[0], same: D.dump(H.games) === D.dump(P.games) };
};
let s = seated(LINE, false);
check('Duel seated: default holds Ballista exactly as the autopilot does', s.same && s.h.hand.some(i => i.card.name === 'Walking Ballista') === s.p.hand.some(i => i.card.name === 'Walking Ballista') && !onBf(s.h));
s = seated(LINE, true);
check('Duel seated: default casts it when it prevents death, same as the autopilot', s.same && onBf(s.h) === onBf(s.p));
s = seated(PLAIN, false);
check('Duel seated: no combo line, default casts it as the autopilot does', s.same && onBf(s.h));

// Pod (4 players): the threat is every opponent's creatures together
p = pod(LINE, 4); g = p.games[0]; setup(g, LINE, false); cast(g);
check('Pod: Ballista held with no lethal threat', inHand(g) && !onBf(g));
p = pod(LINE, 4); g = p.games[0]; setup(g, LINE, true); cast(g);
check('Pod: cast when the table would otherwise kill the player', onBf(g));
p = pod(PLAIN, 4); g = p.games[0]; setup(g, PLAIN, false); cast(g);
check('Pod: no combo line, cast as usual', onBf(g));

console.log(`\n${pass} passed, ${fail} failed`); if (fail) process.exit(1);
