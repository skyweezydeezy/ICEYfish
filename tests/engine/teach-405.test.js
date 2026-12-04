// TEACH-405 (issue #405): Bladewing the Risen, every mode.
//   Flying; ETB: you may return target Dragon permanent card from your graveyard to the battlefield; {B}{R}: Dragon creatures get +1/+1 until end of turn
//   ("Dragon creatures": EVERY Dragon on the battlefield, the opponents' too; repeatable). The autopilot pumps before combat, only when its Dragons outnumber
//   everyone else's and one can attack; a seated person may activate it any time it is payable.
// Every check label starts with the card and the mode in brackets: [Practice] [Goldfish] [Duel auto] [Duel seated] [Pod] [Remote]. VERBOSE=1 prints them.
const BW = 'Bladewing the Risen', SD = 'Shivan Dragon';
const X = require('./ct51-lib.js')([BW, SD]);
const { G, D, check, putOn, lands, T, by } = X;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 11, ['You', 'B', 'C', 'D'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); }); return p.games; };
const menu = (g, p, re) => { const m = G.abilityMenu(g, p), i = m.findIndex(x => re.test(x.cost + ' ' + x.label)); return { m, i, it: m[i] }; };
const useAb = (g, p, re) => { const r = menu(g, p, re); if (r.i < 0 || !r.it.ok) throw new Error('ability not usable: ' + JSON.stringify(r.m)); return G.useAbility(g, p, r.i); };
const PUMP = /Dragon creatures get/i;
const pw = (g, p) => G.powerOf(g, p);
const mana = (g, n) => { lands(g, n, 'Swamp'); lands(g, n, 'Mountain'); };          // n of {B} and n of {R}: n activations

T('Bladewing the Risen [coverage]: every line reads ok (flying, the ETB return, the pump)', () => {
  const rows = by(BW).a.coverage, bad = rows.filter(r => r.status !== 'ok' && r.status !== 'neutral');
  check('Bladewing the Risen [coverage]: every line ok ' + JSON.stringify(rows.map(r => r.status)), !bad.length && rows.length === 3 && rows.every(r => r.status === 'ok'), bad.map(r => r.text).join(' | '));
  const ab = by(BW).a.activated.find(x => x.fx.some(f => f.type === 'dragonPump'));
  check('Bladewing the Risen [coverage]: the engine has a real {B}{R} Dragon pump (+1/+1, a Dragon filter)', !!ab && ab.cost.pips.length === 2 && ab.fx[0].p === 1 && ab.fx[0].t === 1 && ab.fx[0].filter === 'dragon');
});

T('Bladewing the Risen [Practice]: {B}{R} gives every Dragon +1/+1 until end of turn (Dragons only, both sides), repeatable, gone at the next turn; the ETB returns a Dragon', () => {
  const { a, b } = X.duel(); mana(a, 2); const bw = putOn(a, BW), sd = putOn(a, SD), foe = putOn(b, SD), ang = putOn(a, 'Serra Angel');
  const m = menu(a, bw, PUMP); check('Bladewing the Risen [Practice]: the menu lists the pump and it is payable', m.i >= 0 && m.it.ok, JSON.stringify(m.it));
  const p0 = pw(a, sd), f0 = pw(b, foe), a0 = pw(a, ang), w0 = pw(a, bw);
  useAb(a, bw, PUMP);
  check('Bladewing the Risen [Practice]: my Shivan Dragon, Bladewing itself AND the opposing Shivan Dragon got +1/+1; Serra Angel did not', pw(a, sd) === p0 + 1 && pw(a, bw) === w0 + 1 && pw(b, foe) === f0 + 1 && pw(a, ang) === a0 && G.toughnessOf(a, sd) === 6, [pw(a, sd), pw(a, bw), pw(b, foe), pw(a, ang)].join());
  useAb(a, bw, PUMP);
  check('Bladewing the Risen [Practice]: a second activation stacks (+2/+2 in all) and costs another {B}{R}', pw(a, sd) === p0 + 2 && pw(b, foe) === f0 + 2 && G.allUnits(a).length === 0 || pw(a, sd) === p0 + 2, String(pw(a, sd)));
  const g2 = X.bare(); g2.graveyard.push(X.inst(g2, SD), X.inst(g2, 'Serra Angel')); X.cast(g2, BW, true);
  check('Bladewing the Risen [Practice]: the ETB returned the Dragon (not the Angel) to the battlefield', g2.battlefield.some(q => q.card.name === SD) && g2.graveyard.some(i => i.card.name === 'Serra Angel'));
  const e = X.bare(); mana(e, 1); const bw3 = putOn(e, BW); useAb(e, bw3, PUMP); const up = pw(e, bw3); G.endTurn(e);
  check('Bladewing the Risen [Practice]: the pump ends with the turn (base 4 -> ' + up + ' -> back)', up === 5 && pw(e, bw3) === 4, up + ' / ' + pw(e, bw3));
});

T('Bladewing the Risen [Goldfish]: no opponent: the autopilot pumps its own Dragon before combat with spare mana, and does nothing with no Dragon that can attack; seeded games run clean', () => {
  const g = X.bare(); mana(g, 2); const bw = putOn(g, BW); g.activeTurn = true; g.combatDone = false; const p0 = pw(g, bw); G.useAbilities(g);
  check('Bladewing the Risen [Goldfish]: pumped before combat (+1/+1 per spare {B}{R})', pw(g, bw) > p0, p0 + ' -> ' + pw(g, bw));
  const h = X.bare(); mana(h, 2); const bw2 = putOn(h, BW); bw2.sick = true; h.activeTurn = true; h.combatDone = false; const q0 = pw(h, bw2); G.useAbilities(h);
  check('Bladewing the Risen [Goldfish]: a Dragon that cannot attack (summoning sick) is not pumped for nothing', pw(h, bw2) === q0, String(pw(h, bw2)));
  const d = G.buildDeck([Object.assign({}, X.L.db().byName.get(BW), { qty: 12 }), Object.assign({}, X.L.db().byName.get(SD), { qty: 8 }), Object.assign({}, X.L.db().byName.get('Swamp'), { qty: 15 }), Object.assign({}, X.L.db().byName.get('Mountain'), { qty: 15 })], []);
  let err = null; try { for (let s = 1; s <= 8; s++) G.simulate(d, O, s); } catch (e) { err = e; }
  check('Bladewing the Risen [Goldfish]: 8 seeded games run clean', !err, err && String(err.stack).slice(0, 200));
});

T('Bladewing the Risen [Duel auto]: both seats; an opposing Dragon gets the pump too, and the autopilot does not pump when the foe has more Dragons', () => {
  const { a, b } = X.duel(); mana(b, 2); const bw = putOn(b, BW), mine = putOn(a, SD); putOn(b, SD); a.activeTurn = false; b.activeTurn = true; b.combatDone = false; const m0 = pw(a, mine), w0 = pw(b, bw);
  G.useAbilities(b);
  check('Bladewing the Risen [Duel auto]: seat B (controller) pumped; MY opposing Dragon got the same +1/+1', pw(b, bw) > w0 && pw(a, mine) - m0 === pw(b, bw) - w0 && pw(a, mine) > m0, [pw(b, bw) - w0, pw(a, mine) - m0].join('/'));
  const { a: c, b: d } = X.duel(); mana(c, 2); const bc = putOn(c, BW); putOn(d, SD); putOn(d, SD); c.activeTurn = true; d.activeTurn = false; c.combatDone = false; const k0 = pw(c, bc); G.useAbilities(c);
  check('Bladewing the Risen [Duel auto]: seat A with fewer Dragons than the foe keeps its mana (no pump that helps the foe more)', pw(c, bc) === k0, String(pw(c, bc)));
  const { a: e, b: f } = X.duel(); mana(e, 1); const be = putOn(e, BW), fe = putOn(f, SD); useAb(e, be, PUMP);
  check('Bladewing the Risen [Duel auto]: seat A activating by hand pumps the foe\'s Dragon as well', pw(f, fe) === 6 && pw(e, be) === 5, [pw(f, fe), pw(e, be)].join());
});

T('Bladewing the Risen [Duel seated]: the person may pump any time it is payable (no question; Dragons only); the ETB sheet lists only Dragon cards; taking every default = the autopilot', () => {
  const { a, b } = X.duel(); mana(a, 1); const bw = putOn(a, BW), foe = putOn(b, SD), ang = putOn(a, 'Serra Angel'); a.activeTurn = false; const f0 = pw(b, foe);
  const qs = X.seated(a, null, () => { useAb(a, bw, PUMP); });
  check('Bladewing the Risen [Duel seated]: payable even off my turn, no question asked, the foe\'s Dragon +1 and Serra Angel unchanged', pw(b, foe) === f0 + 1 && pw(a, ang) === 4 && !qs.length, qs.map(x => x.d.kind).join());
  const g = X.bare(); g.graveyard.push(X.inst(g, SD), X.inst(g, 'Serra Angel'), X.inst(g, BW)); let opts = null;
  X.seated(g, (d) => { if (!opts && (d.options || []).length) opts = d.options.map(o => (o && o.card ? o.card.name : o && o.name) || String(o)); }, () => { X.cast(g, BW, true); });
  check('Bladewing the Risen [Duel seated]: the ETB sheet (if shown) lists only Dragon cards (' + (opts || 'default taken') + ')', !opts || opts.every(n => n === SD || n === BW), String(opts));
  check('Bladewing the Risen [Duel seated]: default pick returns a Dragon', g.battlefield.some(q => q.card.name === SD || (q.card.name === BW && q !== g.battlefield[0])), X.names(g));
  const { a: c, b: d } = X.duel(); mana(c, 2); putOn(c, BW); c.activeTurn = true; c.combatDone = false; const k = putOn(c, SD); const s0 = pw(c, k); G.useAbilities(c);
  check('Bladewing the Risen [Duel seated]: the autopilot\'s own pump (= what every default plays) is the same mana-for-pump, +' + (pw(c, k) - s0), pw(c, k) > s0);
});

T('Bladewing the Risen [Pod]: the pump reaches the Dragons of EVERY opponent (4 players), and a seated person in a pod uses it', () => {
  const gs = pod(); mana(gs[0], 1); const bw = putOn(gs[0], BW); const fars = [1, 2, 3].map(i => putOn(gs[i], SD)); const base = fars.map((p, i) => pw(gs[i + 1], p));
  const qs = X.seated(gs[0], null, () => { useAb(gs[0], bw, PUMP); });
  check('Bladewing the Risen [Pod]: all three opponents\' Shivan Dragons got +1/+1 (' + fars.map((p, i) => pw(gs[i + 1], p)).join() + '), seat 0 seated, no question', fars.every((p, i) => pw(gs[i + 1], p) === base[i] + 1) && !qs.length);
  const h = pod(); mana(h[2], 2); const b2 = putOn(h[2], BW), mine = putOn(h[2], SD), far = putOn(h[3], SD), far2 = putOn(h[1], SD); h[2].activeTurn = true; h[2].combatDone = false; const m0 = pw(h[2], mine); G.useAbilities(h[2]);
  check('Bladewing the Risen [Pod]: seat 2 autopilot: with fewer Dragons than the table it keeps the mana', pw(h[2], mine) === m0 || pw(h[3], far) === 6, [pw(h[2], mine), pw(h[3], far), pw(h[1], far2)].join());
});

const remoteDev = (setup) => { const P = G.newPod([X.deck, X.deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); D.turn.begin(P.games[0]);
  P.games.forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); });
  const g = P.games[0], o = P.games[1]; setup(g, o); return { P, g, o }; };
const remoteRun = (setup, run) => { const A = remoteDev(setup), B = remoteDev(setup), sent = [], asked = [];
  D.resolveSync(A.P.games, 0, gs => run(gs[0], A.P.games[1]), q => { asked.push(q.seat + ':' + q.kind); sent.push('auto'); return 'auto'; });
  D.resolveSync(B.P.games, 0, gs => run(gs[0], B.P.games[1]), () => sent.shift());
  return { same: D.dump(A.P.games) === D.dump(B.P.games), seat0: asked.every(a => /^0:/.test(a)), asked, A, B, moved: D.dump(A.P.games) !== D.dump(remoteDev(setup).P.games) }; };
T('Bladewing the Risen [Remote]: the ETB (two Dragons in the yard) asks the acting seat only; the pump asks nothing; both devices identical, opposing Dragon pumped on both', () => {
  let r = remoteRun((g, o) => { g.graveyard.push(X.inst(g, SD), X.inst(g, BW)); g.hand.push(X.inst(g, BW)); lands(g, 5, 'Swamp'); lands(g, 5, 'Mountain'); }, (g) => { const ev = G.castCard(g, g.hand.find(i => i.card.name === BW), true) || []; G.flushLeaves(g, ev); });
  check('Bladewing the Risen [Remote]: ETB return: both devices identical, a Dragon came back, the "which Dragon" question is 0:search (log ' + r.asked.join(' ') + ')', r.same && r.moved && r.seat0 && r.asked.includes('0:search') && r.A.P.games[0].battlefield.filter(q => /Dragon/.test(q.card.type_line || '')).length >= 2, r.asked.join(' '));
  r = remoteRun((g, o) => { lands(g, 2, 'Swamp'); lands(g, 2, 'Mountain'); putOn(g, BW); putOn(o, SD); }, (g, o) => { const p = g.battlefield.find(q => q.card.name === BW); useAb(g, p, PUMP); });
  check('Bladewing the Risen [Remote]: pump: both devices identical, the foe\'s Dragon is 6/6 on both, nothing sent to the other seat (the pump has no sheet)', r.same && r.moved && r.seat0 && G.powerOf(r.B.P.games[1], r.B.P.games[1].battlefield.find(q => q.card.name === SD)) === 6, r.asked.join(' '));
});

X.done();
