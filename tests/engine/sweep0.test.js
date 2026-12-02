// SWEEP0: "counter unless its controller pays {N}" is the same game for the autopilot and for a seated person on every default.
// The counterspell is cast and paid for first, THEN the tax is asked (Decisive Denial, Mana Tithe, Dovin's Veto-style taxes): the autopilot used to skip the cast
// when its victim had spare mana, a person got the cast-first flow, and the every-default sweep parted at loyalty-program v zimone (seed 12, round 10).
const X = require('./ct51-lib.js')(['Decisive Denial', 'Mana Tithe', 'Rhystic Study', 'Sol Ring', 'Island', 'Plains', 'Forest']);
const { G, D, check, inst, lands, T, duel } = X;
const play = (spell, counter, spare, seated) => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false;
  lands(s.a, 3 + spare, 'Island'); lands(s.b, 4, 'Island'); lands(s.b, 2, 'Plains'); lands(s.b, 2, 'Forest');
  const c = inst(s.b, counter); s.b.hand.push(c); const i = inst(s.a, spell); s.a.hand.push(i);
  let ev;
  if (seated) { D.seat(s.a); ev = D.resolveSync([s.a, s.b], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), () => 'auto') || []; }
  else ev = G.castCard(s.a, s.a.hand.find(x => x.iid === i.iid)) || [];
  return { dump: D.dump([s.a, s.b]), text: ev.map(e => e.text || '').join('|'), bf: s.a.battlefield.some(p => p.card.name === spell), cgy: s.b.graveyard.some(x => x.card.name === counter) };
};
T('a seated person on defaults plays the autopilot\'s game against a "counter unless you pay" spell', () => {
  for (const counter of ['Decisive Denial', 'Mana Tithe']) for (const spare of [0, 3]) {
    const a = play('Rhystic Study', counter, spare, false), p = play('Rhystic Study', counter, spare, true);
    check(`${counter}, victim has ${spare} spare: same game`, a.dump === p.dump && a.text === p.text, (a.text + ' /// ' + p.text).slice(0, 300));
    check(`${counter}, victim has ${spare} spare: the counterspell is cast and paid for (it is in the graveyard) either way`, a.cgy && p.cgy, a.text.slice(0, 200));
  }
});
// the sweep itself on the pair that parted (and two more), seed 12: a person taking every default plays the autopilot's game, compared after every turn
T('every-default sweep: loyalty-program v zimone (seed 12) and two more pairs never diverge', () => {
  const fs = require('fs'), path = require('path'), L = n => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', n + '-loaded.json'), 'utf8'));
  const O = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
  for (const [x, y] of [['loyalty-program', 'zimone'], ['zimone', 'loyalty-program'], ['death-tax', 'frodo']]) {
    const seed = 12, seat = seed % 2, mk = () => G.newPod([x, y].map(n => { const r = L(n); return G.buildDeck(r.cards, r.tokens); }), [O, O], seed, [x, y], 0);
    const H = mk(), P = mk(); D.seat(H.games[seat]); let same = true, at = '';
    for (let r = 0; r < 14 && H.match.winner == null && same; r++) for (let k = 0; k < 2 && same; k++) {
      if (H.match.winner != null) break; const pid = H.match.order[k].pid;
      D.resolveSync(H.games, seat, gs => D.playPlan(gs, pid), () => 'auto'); D.playPlan(P.games, pid);
      if (D.dump(H.games) !== D.dump(P.games)) { same = false; at = `round ${r} pid ${pid}`; }
    }
    check(`${x} v ${y}: no divergence`, same, at);
  }
});
X.done();
