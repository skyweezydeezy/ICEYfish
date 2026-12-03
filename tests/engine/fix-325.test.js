// FIX-325: two cards the v325 bundle brought in.
//  Millikin: "{T}, Mill a card: Add {C}." is a real mana source: allUnits sees one {C}, pay() taps it and mills the top card of YOUR library; with an empty library it makes none.
//  Life from the Loam: "Dredge 3": instead of a draw, mill 3 and return it (sim.js draw -> dredgeCard); the oracle event 'Dredge 3' is logged as applied.
// One check per mode: Practice | Goldfish | Duel auto (both seats) | Duel seated (defaults == autopilot) | Pod | Remote.
const X = require('./ct51-lib.js')(['Millikin', 'Life from the Loam', 'Gigantosaurus']);
const { G, check, putOn, T, duel, by, inst } = X;
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true }); x.activeTurn = i === 0; }); return gs; };
const stock = (g, n) => { g.library = []; for (let i = 0; i < n; i++) g.library.push(inst(g, 'Swamp')); };
const units = g => { G.flushLeaves(g, []); G.touch(g); return G.allUnits(g); };

T('Millikin reads ok and is a mana source with the mill cost', () => {
  check('coverage ok', by('Millikin').a.coverage.every(r => r.status === 'ok'));
  check('tapMill flag and {C} produce', by('Millikin').a.tapMill === 1 && by('Millikin').a.produce && by('Millikin').a.produce.colors.has('C'));
});
T('Practice / Goldfish: one {C} with a library, none with an empty library; paying mills one card and taps it', () => {
  const g = X.bare(); stock(g, 3); const m = putOn(g, 'Millikin'); m.sick = false;
  check('one unit of {C}', units(g).filter(u => u.src === m).length === 1 && [...units(g)[0].colors].join() === 'C');
  const r = G.pay(g, { generic: 1, pips: [], x: 0 });
  check('paid {1}: Millikin tapped, one card milled to the graveyard', r != null && m.tapped && g.library.length === 2 && g.graveyard.some(i => i.card.name === 'Swamp'), 'lib ' + g.library.length);
  check('tapped: no unit left', units(g).length === 0);
  const e = X.bare(); e.library = []; const m2 = putOn(e, 'Millikin'); m2.sick = false;
  check('empty library: no mana, pay fails', units(e).length === 0 && G.pay(e, { generic: 1, pips: [], x: 0 }) == null && !m2.tapped);
  const s = X.bare(); stock(s, 1); const m3 = putOn(s, 'Millikin'); m3.sick = false; G.pay(s, { generic: 1, pips: [], x: 0 });
  check('last card milled, then it is unusable', s.library.length === 0 && units(s).length === 0);
  const gs = X.bare(); stock(gs, 10); putOn(gs, 'Millikin'); let err = null; try { gs.hand.push(inst(gs, 'Gigantosaurus')); G.playTurn(gs); } catch (x) { err = x; }
  check('the autopilot plays a turn with it without a crash', !err, err && String(err.stack).slice(0, 200));
});
T('Duel auto: either seat mills its OWN library only', () => {
  const { a, b } = duel(); stock(a, 3); stock(b, 3); const ma = putOn(a, 'Millikin'), mb = putOn(b, 'Millikin');
  G.pay(a, { generic: 1, pips: [], x: 0 }); check('seat A: A mills one, B untouched', a.library.length === 2 && b.library.length === 3 && ma.tapped && !mb.tapped);
  G.pay(b, { generic: 1, pips: [], x: 0 }); check('seat B: B mills one, A untouched', b.library.length === 2 && a.library.length === 2 && mb.tapped);
});
T('Duel seated: paying with Millikin asks nothing extra and ends like the autopilot', () => {
  const mk = () => { const { a } = duel(); stock(a, 4); const m = putOn(a, 'Millikin'); return { a, m }; };
  const s = mk(); const qs = X.seated(s.a, () => undefined, () => { G.pay(s.a, { generic: 1, pips: [], x: 0 }); });
  const au = mk(); G.pay(au.a, { generic: 1, pips: [], x: 0 });
  check('same library, graveyard and tapped state', s.a.library.length === au.a.library.length && s.a.graveyard.length === au.a.graveyard.length && s.m.tapped === au.m.tapped && au.a.library.length === 3, qs.map(x => x.d.kind).join() || 'no questions');
});
T('Pod: only the controller\'s library is milled', () => {
  const gs = pod(); gs.forEach(x => stock(x, 3)); const m = putOn(gs[0], 'Millikin'); G.pay(gs[0], { generic: 1, pips: [], x: 0 });
  check('seat 0 milled one; the three others untouched', gs[0].library.length === 2 && gs.slice(1).every(x => x.library.length === 3) && m.tapped);
});
T('Remote: no question (mill is a cost, nothing is revealed or chosen): n/a', () => { check('paying asks no question', X.seated(X.bare(), () => undefined, () => { const g = X.bare(); }).length === 0); });

// ---- Life from the Loam: dredge 3
const loam = g => { const l = inst(g, 'Life from the Loam'); g.graveyard.push(l); stock(g, 20); return l; };
T('Dredge reads ok and logs an applied oracle event', () => {
  check('dredge 3 parsed', by('Life from the Loam').a.dredge === 3 && by('Life from the Loam').a.coverage.every(r => r.status === 'ok' || r.status === 'neutral'));
});
T('Practice / Goldfish: a draw dredges (mill 3, Loam to hand) when the library is deep; an ordinary draw otherwise', () => {
  const g = X.bare(); g.graveyard.push(inst(g, 'Swamp')); const l = loam(g); const ev = []; const n0 = g.hand.length; G.draw(g, 1, ev);
  check('Loam back in hand instead of a draw, 3 milled', g.hand.includes(l) && g.hand.length === n0 + 1 && g.library.length === 17, 'lib ' + g.library.length);
  check("an applied 'Dredge 3' oracle event", ev.some(e => e && e.type === 'oracle' && e.applied && /^Dredge 3/.test(e.line)));
  const h = X.bare(); const l2 = inst(h, 'Life from the Loam'); h.graveyard.push(l2); stock(h, 2); G.draw(h, 1, []);
  check('library shallower than 3: no dredge, an ordinary draw', !h.hand.includes(l2) && h.library.length === 1);
  let err = null; try { const sd = X.bare(); sd.hand.push(inst(sd, 'Life from the Loam')); for (let i = 0; i < 12; i++) G.playTurn(sd); } catch (x) { err = x; }
  check('a goldfish turn loop with it runs clean', !err, err && String(err.stack).slice(0, 200));
});
T('Duel auto: either seat dredges its own graveyard', () => {
  const { a, b } = duel(); const la = loam(a), lb = loam(b); G.draw(a, 1, []); check('A dredges, B untouched', a.hand.includes(la) && b.graveyard.includes(lb) && b.library.length === 20);
  G.draw(b, 1, []); check('B dredges', b.hand.includes(lb));
});
T('Duel seated: a person is asked (may: dredge or draw); the default answer == the autopilot', () => {
  const mk = () => { const { a } = duel(); a.graveyard.push(inst(a, 'Swamp')); const l = loam(a); return { a, l }; };
  const s = mk(); const qs = X.seated(s.a, () => undefined, () => { G.draw(s.a, 1, []); }); const au = mk(); G.draw(au.a, 1, []);
  check('one question, kind may, with a dredge and a draw option', qs.length === 1 && qs[0].d.kind === 'may' && /Dredge 3/.test(qs[0].d.yes) && /Draw/.test(qs[0].d.no), qs.map(x => x.d.kind + ':' + x.d.yes).join());
  check('taking the default plays the autopilot game (library, hand, graveyard)', s.a.library.length === au.a.library.length && s.a.hand.length === au.a.hand.length && s.a.graveyard.length === au.a.graveyard.length, [s.a.library.length, au.a.library.length].join('/'));
  const n = mk(); X.seated(n.a, d => d.kind === 'may' ? 'no' : undefined, () => { G.draw(n.a, 1, []); });
  check('answering "Draw a card" draws and leaves the Loam in the graveyard', n.a.graveyard.includes(n.l) && n.a.library.length === 19);
});
T('Pod: dredge belongs to the drawing player only', () => {
  const gs = pod(); gs.forEach(x => stock(x, 20)); const l = inst(gs[2], 'Life from the Loam'); gs[2].graveyard.push(l); gs[2].graveyard.push(inst(gs[2], 'Swamp')); G.draw(gs[2], 1, []);
  check('seat 2 dredged; no other graveyard or library changed', gs[2].hand.includes(l) && gs[2].library.length === 17 && [0, 1, 3].every(i => gs[i].library.length === 20 && !gs[i].graveyard.length));
  const sq = pod(); const l2 = inst(sq[1], 'Life from the Loam'); sq[1].graveyard.push(l2); stock(sq[1], 20); const qs = X.seated(sq[1], () => undefined, () => { G.draw(sq[1], 1, []); });
  check('a seated person in a pod is asked once', qs.length === 1 && qs[0].d.kind === 'may');
});
T('Remote: the dredge question goes to the drawing player\'s seat', () => {
  const { a, b } = duel(); const l = loam(b); let seat = null; X.seated(b, (d, q) => { seat = q.seat; }, () => { G.draw(b, 1, []); });
  check('seat = the drawing player (' + b.pid + ')', seat === b.pid, 'seat ' + seat);
});
T('whole games: both cards run clean in a goldfish simulation and linked matches', () => {
  const mk = () => G.buildDeck([['Millikin', 6], ['Life from the Loam', 4], ['Gigantosaurus', 6], ['Swamp', 24], ['Lightning Bolt', 4]].map(([n, q]) => Object.assign({}, X.L.db().byName.get(n), { qty: q })), []);
  const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 }; let err = null;
  try { for (let s = 1; s <= 6; s++) G.simulate(mk(), O, s); } catch (x) { err = x; } check('goldfish simulate (6 seeds)', !err, err && String(err.stack).slice(0, 300));
  err = null; try { for (let s = 1; s <= 4; s++) { const a = G.newGame(mk(), O, s), b = G.newGame(mk(), O, s + 50); G.linkMatch(a, b); for (let r = 0; r < 12 && !(a.match && a.match.winner != null); r++) { G.playTurn(a); if (a.match && a.match.winner != null) break; G.playTurn(b); } } } catch (x) { err = x; }
  check('linked match, autopilot in both seats (4 seeds)', !err, err && String(err.stack).slice(0, 300));
});
X.done();
