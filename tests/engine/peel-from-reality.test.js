// BB-8 Peel from Reality (Ravnica): "Return target creature you control and target creature you don't control to their owners' hands." Instant {1}{U}.
// Two targets, both required (CR 601.2c): with no creature you don't control it can't be cast, so the single-player table and the goldfish never cast it.
// Yours: the Blinking Bridge plan's Esika (g._selfBounce), else the creature you would most like to cast again (never the commander unless it is all you have).
// Theirs: the biggest threat of any opponent. A seated person picks each (two 'target' questions). Targets are chosen as it is cast (the cast lock) and checked again on resolution.
// One check per mode: Practice | Goldfish | Duel auto | Duel seated | Pod | Remote.
const X = require('./ct51-lib.js')(['Peel from Reality', 'Esika, God of the Tree // The Prismatic Bridge', 'Murder', 'Unsummon']);
const { G, D, check, putOn, lands, T, duel } = X;
const ES = X.deck.unique.find(c => /^Esika/.test(c.name)); ES.commander = true;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const esikaOn = g => g.battlefield.find(p => p.card === ES), bridgeOn = g => g.battlefield.find(p => p.card.name === 'The Prismatic Bridge'), inHandE = g => g.hand.some(i => i.card === ES);
const putEsika = g => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: ES }, {}, []); p.sick = false; p.enteredTurn = 1; g.cmdrCasts[p.iid] = 1; return p; };
const five = g => ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].forEach(n => putOn(g, n));
const pad = g => { g._bbN = 6; };
const solo = () => { const g = X.bare(); g.activeTurn = true; pad(g); return g; };
const duelSet = () => { const s = duel(); pad(s.a); pad(s.b); s.a.activeTurn = true; s.b.activeTurn = false; return s; };
const txt = ev => (ev || []).map(e => e.text || '').join('|');
const peelIn = g => X.inHand(g, 'Peel from Reality');

T('Peel from Reality is read: one bounce effect with both targets (the line is understood)', () => {
  const a = X.by('Peel from Reality').a;
  check('Peel from Reality [practice]: the line reads ok or neutral; spellFx is one two-target bounce (peel)', a.coverage.every(r => r.status === 'ok' || r.status === 'neutral') && a.spellFx.length === 1 && a.spellFx[0].peel, JSON.stringify(a.spellFx));
});
T('Practice: no creature you don\'t control: the autopilot does not cast it; a forced cast returns nothing', () => {
  const g = solo(); g.opp = null; lands(g, 4, 'Island'); const an = X.angel(g); g.hand.push(X.inst(g, 'Peel from Reality'));
  let ok = true, why = ''; try { G.castPhase(g); } catch (e) { ok = false; why = String(e.stack).split('\n')[0]; }
  check('Peel from Reality [practice]: with no creature you don\'t control it stays in hand and Serra Angel stays on the battlefield', ok && peelIn(g) && g.battlefield.includes(an), why || X.names(g));
  const h = solo(); h.opp = null; const an2 = X.angel(h); const r = X.cast(h, 'Peel from Reality', true);
  check('Peel from Reality [practice]: a forced cast with one target missing returns nothing (Serra Angel stays) and says why', h.battlefield.includes(an2) && /needs a creature you control and one you don't/.test(txt(r.ev)), txt(r.ev).slice(0, 200));
});
T('Goldfish: the Blinking Bridge plan never casts it at the goldfish (no creature to be its second target); Esika and Peel stay', () => {
  const g = solo(); g.opp = null; putEsika(g); five(g); putOn(g, 'Island'); const pr = X.inst(g, 'Peel from Reality'); g.hand.push(pr); g.library = g.library.filter(i => !i.card.a.isPermanent).slice(0, 20);
  let ok = true, why = ''; try { G.playTurn(g); } catch (e) { ok = false; why = String(e.stack).split('\n')[0]; }
  check('Peel from Reality [goldfish]: a goldfish turn of the Bridge plan: Peel is still in hand, Esika still on the battlefield', ok && g.hand.includes(pr) && !!esikaOn(g), why || X.names(g) + ' | hand ' + g.hand.map(i => i.card.name).join());
});
T('Duel auto: both creatures return; the plan uses it on Esika at the end of the opponent\'s turn and against Murder; not without a creature of theirs', () => {
  const s = duelSet(); lands(s.a, 2, 'Island'); const el = X.small(s.a); const an = X.angel(s.a); const w = X.big(s.b); const r = X.cast(s.a, 'Peel from Reality');
  check('Peel from Reality [duel auto]: the opponent\'s Wurmcoil returns to its owner\'s hand and one of yours (Llanowar Elves, the cheapest to cast again) to yours', X.inHand(s.b, 'Wurmcoil Engine') && !s.b.battlefield.includes(w) && X.inHand(s.a, 'Llanowar Elves') && s.a.battlefield.includes(an), txt(r.ev).slice(0, 250));
  const u = duelSet(); u.a.activeTurn = false; u.b.activeTurn = true; putEsika(u.a); five(u.a); putOn(u.a, 'Island'); putOn(u.a, 'Island'); u.a.hand.push(X.inst(u.a, 'Peel from Reality')); X.big(u.b); const ev = G.endTurn(u.b);
  check('Peel from Reality [duel auto]: at the end of the opponent\'s turn Peel returns Esika to hand (not the command zone) and their Wurmcoil', inHandE(u.a) && !u.a.command.length && X.inHand(u.b, 'Wurmcoil Engine') && !peelIn(u.a), txt(ev).slice(0, 250));
  const v = duelSet(); v.a.activeTurn = false; v.b.activeTurn = true; putEsika(v.a); lands(v.a, 2, 'Island'); v.a.hand.push(X.inst(v.a, 'Peel from Reality')); X.angel(v.b); lands(v.b, 3, 'Swamp'); const m = X.cast(v.b, 'Murder');
  check('Peel from Reality [duel auto]: Murder on Esika: Peel answers (Esika and their Serra Angel to hand), Murder does nothing', inHandE(v.a) && !v.a.command.length && X.inHand(v.b, 'Serra Angel'), txt(m.ev).slice(0, 250));
  const k = duelSet(); k.a.activeTurn = false; k.b.activeTurn = true; putEsika(k.a); five(k.a); putOn(k.a, 'Island'); putOn(k.a, 'Island'); k.a.hand.push(X.inst(k.a, 'Peel from Reality')); G.endTurn(k.b);
  check('Peel from Reality [duel auto]: the opponent has no creature: Peel is kept and Esika stays (it can\'t be cast with one target)', !!esikaOn(k.a) && peelIn(k.a), X.names(k.a));
});
T('Duel seated: two target questions (yours, then theirs), each with only legal creatures; every default = the autopilot\'s game', () => {
  const run = person => { const s = duelSet(); lands(s.a, 2, 'Island'); X.small(s.a); X.angel(s.a); X.big(s.b); X.small(s.b); putOn(s.b, 'Forest'); const qs = [];
    if (person) X.seated(s.a, d => { if (d.kind === 'target') qs.push((d.options || []).map(o => o.card.name).sort().join('+')); return undefined; }, () => X.cast(s.a, 'Peel from Reality')); else X.cast(s.a, 'Peel from Reality');
    return { qs, st: X.names(s.a) + ' / ' + X.names(s.b) }; };
  const p = run(true), a = run(false);
  check('Peel from Reality [duel seated]: asked twice: your creatures (Elves, Angel), then theirs (Elves, Wurmcoil), no lands', p.qs.length === 2 && p.qs[0] === 'Llanowar Elves+Serra Angel' && p.qs[1] === 'Llanowar Elves+Wurmcoil Engine', JSON.stringify(p.qs));
  check('Peel from Reality [duel seated]: taking every default plays exactly the autopilot\'s game', p.st === a.st, p.st + ' vs ' + a.st);
  const s = duelSet(); lands(s.a, 2, 'Island'); X.small(s.a); const an = X.angel(s.a); X.big(s.b); const el = X.small(s.b); let n = 0;
  X.seated(s.a, d => d.kind === 'target' ? (n++ === 0 ? an : el) : undefined, () => X.cast(s.a, 'Peel from Reality'));
  check('Peel from Reality [duel seated]: picking your Serra Angel and their Elves returns exactly those two', X.inHand(s.a, 'Serra Angel') && X.inHand(s.b, 'Llanowar Elves') && s.b.battlefield.some(q => q.card.name === 'Wurmcoil Engine') && s.a.battlefield.some(q => q.card.name === 'Llanowar Elves'), X.names(s.a) + ' / ' + X.names(s.b));
});
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 11, ['You', 'B', 'C', 'D'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); pad(g); g.activeTurn = false; }); p.games[0].activeTurn = true; return p.games; };
T('Pod: a creature of any opponent can be the second target (the biggest threat at any seat); a seated person in a pod; Murder from B on D\'s Esika', () => {
  const [a, b, c, d] = pod(); lands(a, 2, 'Island'); X.small(a); X.small(b); X.big(c); X.angel(d); const r = X.cast(a, 'Peel from Reality');
  check('Peel from Reality [pod]: the autopilot returns C\'s Wurmcoil (the biggest threat, not the nearest seat\'s Elves) and its own Elves', X.inHand(c, 'Wurmcoil Engine') && b.battlefield.some(q => q.card.name === 'Llanowar Elves') && X.inHand(a, 'Llanowar Elves'), txt(r.ev).slice(0, 200));
  const [e, f, h, k] = pod(); lands(e, 2, 'Island'); X.small(e); X.small(f); X.big(h); const an = X.angel(k); let opts = null, n = 0;
  X.seated(e, dd => { if (dd.kind === 'target') { if (n === 1) opts = (dd.options || []).map(o => o.card.name).sort(); return n++ === 1 ? an : undefined; } return undefined; }, () => X.cast(e, 'Peel from Reality'));
  check('Peel from Reality [pod]: a seated person is offered B\'s, C\'s and D\'s creatures and returns D\'s Serra Angel', opts && opts.join() === 'Llanowar Elves,Serra Angel,Wurmcoil Engine' && X.inHand(k, 'Serra Angel'), JSON.stringify(opts));
  const [p0, p1, p2, p3] = pod(); putEsika(p3); lands(p3, 2, 'Island'); p3.hand.push(X.inst(p3, 'Peel from Reality')); X.angel(p1); lands(p1, 3, 'Swamp'); p0.activeTurn = false; p1.activeTurn = true; X.cast(p1, 'Murder');
  check('Peel from Reality [pod]: Murder from B on D\'s Esika: D\'s Peel answers (Esika to D\'s hand, a creature of an opponent to its owner\'s hand)', inHandE(p3) && !p3.command.length && !peelIn(p3) && X.inHand(p1, 'Serra Angel'), X.names(p3) + ' / ' + X.names(p1));
});
const remoteDev = setup => { const P = G.newPod([X.deck, X.deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); D.turn.begin(P.games[0]);
  P.games.forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); pad(g); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); });
  setup(P.games[0], P.games[1]); return P; };
const remoteRun = (setup, run, seat) => { const A = remoteDev(setup), B = remoteDev(setup), sent = [], asked = [];
  D.resolveSync(A.games, seat, gs => run(gs[0], gs[1]), q => { asked.push(q.seat + ':' + q.kind); const p = q.def && q.def.length ? q.def[0] : 'auto'; sent.push(p); return p; });
  D.resolveSync(B.games, seat, gs => run(gs[0], gs[1]), () => sent.shift());
  return { same: D.dump(A.games) === D.dump(B.games), asked, A: A.games }; };
T('Remote: the caster\'s device gets both target questions (two legal choices each); both devices identical; seat 0 and seat 1', () => {
  const setup = (g, o) => { lands(g, 2, 'Island'); lands(o, 2, 'Island'); X.small(g); X.angel(g); X.small(o); X.big(o); };
  const r0 = remoteRun(setup, g => X.cast(g, 'Peel from Reality'), 0);
  check('Peel from Reality [remote] s0: 0:target asked twice on seat 0\'s device, both devices identical', r0.asked.filter(x => x === '0:target').length === 2 && r0.same, r0.asked.join(' '));
  const r1 = remoteRun(setup, (g, o) => X.cast(o, 'Peel from Reality'), 1);
  check('Peel from Reality [remote] s1: 1:target asked twice on seat 1\'s device, both devices identical', r1.asked.filter(x => x === '1:target').length === 2 && r1.same, r1.asked.join(' '));
});
X.done();
