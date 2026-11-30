// Game insights (insights.js): the numbers behind the Practice panel. Exact hypergeometric cases on a tiny fixed library, a combo's odds, the forward
// simulation (known lethal, determinism, no read of the library order, the real game left alone) and a cross-check against the engine's own games.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js'), I = require('../../goldfish/static/insights.js'), C = require('../../goldfish/static/combos.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const near = (a, b, e) => Math.abs(a - b) <= (e || 1e-9);
const fx = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo-loaded.json'), 'utf8'));
const deck = G.buildDeck(fx.cards, fx.tokens);
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const game = (seed, turns, opts) => { const g = G.newGame(deck, Object.assign({}, O, opts || {}), seed); G.mulligan(g); for (let t = 0; t < turns; t++) G.playTurn(g); return g; };

// ---- a tiny library with known odds: 10 cards, 3 lands, 2 combo pieces (A, B), 5 other spells ----
{
  const g = game(11, 2), pool = deck.library.map(i => ({ iid: i.iid, card: i.card }));
  const lands = pool.filter(i => i.card.a.isLand).slice(0, 3);
  const spells = pool.filter(i => !i.card.a.isLand && !i.card.a.isCreature).slice(0, 7);
  g.library = lands.concat(spells); g.hand = []; g.battlefield = []; g.command = []; g.graveyard = []; g.exile = [];
  const [A, B] = [spells[0].card.name, spells[1].card.name];
  const f = I.libraryFacts(g);
  check('library facts: 10 cards, 3 lands, 7 other', f.N === 10 && f.lands === 3 && f.other === 7 && f.creatures === 0, JSON.stringify([f.N, f.lands, f.creatures, f.other]));
  const rev = I.libraryFacts(Object.assign({}, g, { library: g.library.slice().reverse() }));
  check('library facts do not depend on the order of the library', rev.N === f.N && rev.lands === f.lands && JSON.stringify([...rev.byName]) !== undefined && [...f.byName].every(([k, v]) => rev.byName.get(k) === v));
  const ln = I.landsNext(g, f);
  check('next draw is a land: 3/10', near(ln.pDraw, 0.3), ln.pDraw);
  check('2 draws, at least one land: 1 - C(7,2)/C(10,2) = 24/45', near(G.hyperAtLeast(10, 3, 2, 1), 24 / 45), G.hyperAtLeast(10, 3, 2, 1));
  const combo = { cards: [A, B], popularity: 9, does: [], kind: 'w' };
  const rows = I.comboStatus(g, [combo], f), o = I.comboOdds(g, rows, f, [1, 2, 3]);
  check('combo, both pieces in the library: next draw is a piece 2/10', near(o.piece[0], 0.2), o.piece[0]);
  check('combo, both pieces: complete in 2 draws = 1/C(10,2) = 1/45', near(o.complete[1], 1 / 45), o.complete[1]);
  check('combo, both pieces: cannot be complete in 1 draw', near(o.complete[0], 0), o.complete[0]);
  check('combo, both pieces: complete in 3 draws = C(8,1)/C(10,3) = 8/120', near(o.complete[2], 8 / 120), o.complete[2]);
  g.hand = [g.library.splice(3, 1)[0]];          // A moves from the library to the hand
  const f2 = I.libraryFacts(g), o2 = I.comboOdds(g, I.comboStatus(g, [combo], f2), f2, [1, 2]);
  check('combo, A in hand: B is the only piece, 1 of 9 cards: next draw 1/9, in 2 draws 2/9', near(o2.piece[0], 1 / 9) && near(o2.complete[0], 1 / 9) && near(o2.complete[1], 2 / 9), JSON.stringify([o2.piece[0], o2.complete]));
  g.hand = []; g.graveyard = [g.library.splice(3, 1)[0]];          // B is in the graveyard: out of reach by drawing
  const f3 = I.libraryFacts(g), o3 = I.comboOdds(g, I.comboStatus(g, [combo], f3), f3, [1, 2]);
  check('combo, a piece in the graveyard: out of reach, odds 0', o3.live === 0 && near(o3.complete[1], 0), JSON.stringify([o3.live, o3.complete]));
  g.hand = [g.library.splice(0, 1)[0], g.library.splice(0, 1)[0]]; g.hand.forEach(i => i.card.a.isLand || 0);
  const f4 = I.libraryFacts(g); check('seen so far counts what left the library', f4.seen === deck.library.length - f4.N);
}

// ---- the forward simulation ----
const g5 = game(21, 4), key = g => JSON.stringify([g.turn, g.damage, g.life, g.library.map(i => i.iid), g.hand.map(i => i.iid), g.battlefield.map(p => p.iid), g.rnd.state ? g.rnd.state() : 0]);
const before = key(g5);
const a = I.forwardSync(g5, { samples: 24, horizon: 3, seed: 5 }), b = I.forwardSync(g5, { samples: 24, horizon: 3, seed: 5 });
check('the real game is left alone by the forward simulation (library, hand, battlefield, random generator)', key(g5) === before);
check('no sample failed', a.errors === 0 && a.kills.length === 24, a.errors + ' ' + (a.firstError || ''));
check('deterministic for a fixed seed', JSON.stringify(a.kills) === JSON.stringify(b.kills));
const gr = { ...g5 }; gr.library = g5.library.slice().reverse();
const r = I.forwardSync(gr, { samples: 24, horizon: 3, seed: 5 });
check('the order of the real library is never read (reversed library, same seed: identical samples)', JSON.stringify(r.kills) === JSON.stringify(a.kills));
{
  const c1 = game(21, 4), c2 = game(21, 4); I.forwardSync(c1, { samples: 8, horizon: 3, seed: 9 });
  for (let t = 0; t < 3; t++) { G.playTurn(c1); G.playTurn(c2); }
  check('a game that was forwarded plays on exactly like one that was not', key(c1) === key(c2));
}
{
  const kn = game(21, 4); kn.opts = Object.assign({}, kn.opts, { oppLife: kn.damage + 1 });
  const s = I.killSummary(I.forwardSync(kn, { samples: 40, horizon: 2, seed: 3 }).kills, kn.turn, 2);
  check('known lethal (1 life left, a board that attacks): kill by next turn is near certain', s.pNext >= 0.9, s.pNext + ' median ' + s.median);
  const far = game(21, 4); far.opts = Object.assign({}, far.opts, { oppLife: far.damage + 100000 });
  const s2 = I.killSummary(I.forwardSync(far, { samples: 12, horizon: 2, seed: 3 }).kills, far.turn, 2);
  check('100000 life to go: kill by next turn is 0 and the median is "later"', s2.pNext === 0 && s2.median === null && near(s2.none, 1));
}
{
  const s = I.killSummary([5, 5, 6, 7, null, null, 5, 6, 6, 5], 5, 3);
  check('summary: shares by turn, cumulative, median and percentiles from known samples', near(s.byTurn[0].p, 0.4) && near(s.pThis, 0.4) && near(s.pNext, 0.7) && s.median === 6 && s.p10 === 5 && s.p90 === null && near(s.none, 0.2), JSON.stringify([s.pThis, s.pNext, s.median, s.p10, s.p90, s.none]));
  check('deck median from the Simulate result', I.deckMedian({ kill: [0, 0.1, 0.3, 0.3, 0.3] }) === 4 && I.deckMedian({ kill: [0, 0, 0, 0, 1] }) === null);
}
// ---- against the engine's own games: the share dead by turn 6 over many openings, forward from turn 0 vs plain games ----
{
  const T = 6, N1 = 400; let plain = 0;
  for (let i = 0; i < N1; i++) { const g = G.simulate(deck, Object.assign({}, O, { turns: T }), 900 + i); if (g.killTurn != null && g.killTurn <= T) plain++; }
  let fwd = 0, n2 = 0;
  for (let i = 0; i < N1; i++) { const g = G.newGame(deck, Object.assign({}, O, { turns: T }), 5000 + i); G.mulligan(g); const k = I.forwardSync(g, { samples: 1, horizon: T, seed: 77 + i }).kills; k.forEach(x => { n2++; if (x != null && x <= T) fwd++; }); }
  check('forward simulation agrees with plain games (share dead by turn 6, within 0.05)', Math.abs(plain / N1 - fwd / n2) < 0.05, `plain ${(plain / N1).toFixed(3)}, forward ${(fwd / n2).toFixed(3)}`);
}

// ---- review of PR #292 (Codex): the refresh key sees every change to a permanent, and a replayed sample's end step is not run twice ----
{
  const g = game(21, 4); const perm = g.battlefield.find(q => !q.asLand) || g.battlefield[0];
  check('there is a permanent to change', !!perm);
  const k0 = I.keyOf(g);
  perm.counters = (perm.counters || 0) + 1; const k1 = I.keyOf(g);
  check('adding a counter from the card menu changes the key', k1 !== k0);
  perm.sick = !perm.sick; const k2 = I.keyOf(g);
  check('toggling summoning sickness changes the key', k2 !== k1);
  perm.loyalty = (perm.loyalty || 0) + 2; const k3 = I.keyOf(g);
  check('changing loyalty changes the key', k3 !== k2);
  const other = g.battlefield.find(q => q !== perm); perm.attachedTo = other; const k4 = I.keyOf(g);
  check('attaching an equipment/aura changes the key', k4 !== k3);
  check('the same position gives the same key', I.keyOf(g) === k4);
}
{
  const g = game(22, 3); g.turnDone = true;
  let calls = 0; const orig = G.endTurn; G.endTurn = function (x) { calls++; return orig.apply(this, arguments); };
  try {
    g.endedTurn = g.turn; I.finishTurn(g);
    check('a position whose turn playTurn already ended (a replayed Simulate sample) does not run the end step again', calls === 0, calls);
    const h = game(23, 3); h.turnDone = true; calls = 0; I.finishTurn(h);
    check('an autopilot position whose end step is still pending runs it once', calls === 1, calls);
  } finally { G.endTurn = orig; }
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
