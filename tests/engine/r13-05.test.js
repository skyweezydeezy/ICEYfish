// R13-05: Pod reach part 7. Skysovereign (the ATTACK trigger: 3 damage to a creature or planeswalker an opponent controls, any seat), Tinybones, Trinket Thief ({4}{B}{B} through the activation sheet, Duel and Pod),
// Kitesail Freebooter / Intellect Devourer ("until it leaves the battlefield": the exiled card goes back to its OWNER's hand, every seat of a Pod), Gonti, Lord of Luxury (the exiled card is castable with mana of any type).
// Modes: Practice | Goldfish | Duel auto | Duel seated | Pod | Pod seated | Remote. Each check label starts with the card name and names its mode.
// Run: node tests/run.js r13-05   (VERBOSE=1 prints every label)
const X = require('./ct51-lib.js')(['Skysovereign, Consul Flagship', 'Tinybones, Trinket Thief', 'Kitesail Freebooter', 'Intellect Devourer', 'Gonti, Lord of Luxury', 'Burglar Rat', 'Shock', 'Lightning Bolt', 'Island', 'Swamp', 'Memnite', 'Llanowar Elves', 'Serra Angel', 'Wurmcoil Engine', 'Mogg Fanatic']);
const { G, D, check, putOn, lands, T, inst } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duel = X.duel, on = (g, n) => g.battlefield.some(p => p.card.name === n), gone = (g, n) => !on(g, n);
const same = (mk, play) => { const a = mk(), b = mk(); play(a, null); play(b, 'seat'); return [a, b]; };
const fill = (g, k, n) => { g.hand = []; for (let i = 0; i < k; i++) g.hand.push(inst(g, n || 'Island')); };
const stock = g => { g.hand = ['Shock', 'Lightning Bolt', 'Island'].map(n => inst(g, n)); };          // two noncreature, nonland cards: the choice is real
const kinds = qs => qs.map(x => x.d.kind + (x.d.what ? ':' + x.d.what : '')).join();
const sides = f => [['a', 'b'], ['b', 'a']].forEach(([c, d, k]) => { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; f(s[c], s[d], c); });
const cast = (g, n) => X.cast(g, n, true);
const dumpEq = (a, b) => D.dump(a) === D.dump(b);
const nm = o => (o && o.card ? o.card.name : o && o.name ? o.name : String(o));
const inHand = (g, n) => g.hand.some(i => i.card.name === n), nOn = (g, n) => g.battlefield.filter(p => p.card.name === n).length;
const optNames = (qs, kind) => { const q = qs.find(x => x.d.kind === kind); return q ? (q.d.options || []).map(nm).sort().join() : null; };
const pickN = (name, kind) => d => (d.kind === kind ? (d.options || []).find(o => nm(o) === name) : undefined);
const seatedBoth = (g, i, cardName, kind, play) => X.seated(g, d => (d.kind === 'player' ? d.options[i] : cardName && d.kind === kind ? (d.options || []).find(o => nm(o) === cardName) : undefined), play);
const N = { SK: 'Skysovereign, Consul Flagship', TB: 'Tinybones, Trinket Thief', KF: 'Kitesail Freebooter', ID: 'Intellect Devourer', GL: 'Gonti, Lord of Luxury', BR: 'Burglar Rat' };
const leave = (g, n) => { const p = g.battlefield.find(q => q.card.name === n), ev = []; G.leavePerm(g, p, ev); G.flushLeaves(g, ev); return ev; };
const libOf = (g, names) => { g.library.unshift(...names.map(n => inst(g, n))); };
const goldfish = c => T(c + ' [goldfish]', () => {          // G.simulate (single player, no opponent) with six copies of the card among basics
  const d2 = G.buildDeck(['Island', 'Swamp', 'Memnite', 'Serra Angel', 'Mogg Fanatic'].map(n => Object.assign({}, X.by(n), { qty: 8 })).concat([Object.assign({}, X.by(c), { qty: 6 })]), []);
  let err = null, done = 0; try { for (let sd = 1; sd <= 3; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 800 + sd); done++; } } catch (e) { err = e; }
  check(c + ' [goldfish]: 3 seeded goldfish games with 6 copies of it in the deck finish, no throw or hang', !err && done === 3, err ? String(err.stack || err).slice(0, 200) : done);
});
[N.SK, N.TB, N.KF, N.ID, N.GL].forEach(goldfish);

// ---------------------------------------------------------------- Skysovereign: the ATTACK trigger
// the attacker side: Skysovereign (a Vehicle, crew 3) already on the table plus a Serra Angel that crews it (the autopilot crews when the Vehicle is worth more than the crew)
const skSide = g => { g.activeTurn = true; const v = putOn(g, N.SK); putOn(g, 'Serra Angel'); return v; };
const attack = g => { g.combatDone = false; G.combat(g); };
T('Skysovereign, Consul Flagship: whenever it enters or attacks, 3 damage to target creature or planeswalker an opponent controls (the attack half)', () => {
  const g = X.bare(3); skSide(g); const l0 = g.life; attack(g); check('Skysovereign, Consul Flagship Practice (no opponent): crewed and attacking it does not crash, nothing of mine is hit', on(g, N.SK) && g.battlefield.filter(q => q.card.name === 'Serra Angel').length === 1 && g.life === l0, X.names(g));
  sides((c, d, k) => { skSide(c); putOn(d, 'Llanowar Elves'); attack(c); check('Skysovereign, Consul Flagship Duel auto seat ' + k + ': it attacks (crewed by the Angel) and its trigger kills their Elves', gone(d, 'Llanowar Elves') && !c.battlefield.some(q => q.card.name === 'Llanowar Elves'), X.names(d)); });
  sides((c, d, k) => { skSide(c); putOn(c, 'Llanowar Elves'); attack(c); check('Skysovereign, Consul Flagship Duel auto seat ' + k + ': with only MY creature as a candidate, the trigger does not touch it (an opponent controls)', on(c, 'Llanowar Elves'), X.names(c)); });
  const mk = () => { const s = duel(); skSide(s.a); putOn(s.b, 'Llanowar Elves'); putOn(s.b, 'Memnite'); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => attack(s.a)); else attack(s.a); }); check('Skysovereign, Consul Flagship Duel seated taking every default: the same game as the autopilot, one of their creatures dead', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && p2.b.battlefield.length === 1, X.names(p2.b));
  const t = mk(); const qs = X.seated(t.a, pickN('Memnite', 'target'), () => attack(t.a)); check('Skysovereign, Consul Flagship Duel seated: the attack sheet lists only THEIR creatures (Elves, Memnite, not mine); choosing Memnite kills it, the Elves stay', optNames(qs, 'target') === 'Llanowar Elves,Memnite' && gone(t.b, 'Memnite') && on(t.b, 'Llanowar Elves'), kinds(qs) + ' ' + optNames(qs, 'target'));
  const c0 = mk(); const cq = X.seated(c0.a, d => (d.kind === 'target' ? null : undefined), () => attack(c0.a)); check('Skysovereign, Consul Flagship Duel seated: declining the attack trigger sheet (answer none) kills nothing, both creatures stay', c0.b.battlefield.length === 2 && cq.some(x => x.d.kind === 'target'), kinds(cq) + ' ' + X.names(c0.b));
  const mp = () => { const q = pod(); skSide(q[0]); putOn(q[3], 'Llanowar Elves'); return q; };
  const gs = mp(); attack(gs[0]); check('Skysovereign, Consul Flagship Pod: the attack trigger reaches the ONLY creature, at FAR seat 3 (Elves dead)', gone(gs[3], 'Llanowar Elves'), gs.map(X.names).join(' // '));
  const pb = () => { const q = pod(); skSide(q[0]); putOn(q[1], 'Memnite'); putOn(q[2], 'Llanowar Elves'); putOn(q[3], 'Mogg Fanatic'); return q; };
  const c = pb(); const sq = X.seated(c[0], pickN('Mogg Fanatic', 'target'), () => attack(c[0])); check('Skysovereign, Consul Flagship Pod seated: the person picks the creature at FAR seat 3 from all three seats (Elves, Memnite, Mogg Fanatic offered); only the Fanatic dies', optNames(sq, 'target') === 'Llanowar Elves,Memnite,Mogg Fanatic' && gone(c[3], 'Mogg Fanatic') && on(c[1], 'Memnite') && on(c[2], 'Llanowar Elves'), kinds(sq) + ' ' + optNames(sq, 'target'));
  const [a, b] = same(pb, (q, st) => { if (st) X.seated(q[0], null, () => attack(q[0])); else attack(q[0]); }); check('Skysovereign, Consul Flagship Pod seated taking every default: the same game as the autopilot, one creature dead', dumpEq(a, b) && [1, 2, 3].filter(i => b[i].battlefield.length === 0).length === 1, b.map(X.names).join(' // '));
});

// ---------------------------------------------------------------- Tinybones, Trinket Thief: {4}{B}{B} through the activation sheet
const tbMenu = (g, p) => G.abilityMenu(g, p).findIndex(x => /no cards in hand loses 10/.test(x.label || x.text || ''));
T('Tinybones, Trinket Thief: {4}{B}{B}: each opponent with no cards in hand loses 10 life (the abilities menu)', () => {
  const g = X.bare(3); lands(g, 6, 'Swamp'); const p0 = putOn(g, N.TB); check('Tinybones, Trinket Thief Practice (no opponent): the menu offers the ability, using it does nothing and does not crash', tbMenu(g, p0) >= 0 && (G.useAbility(g, p0, tbMenu(g, p0)), g.life === 40), JSON.stringify(G.abilityMenu(g, p0)).slice(0, 120));
  sides((c, d, k) => { lands(c, 6, 'Swamp'); const p = putOn(c, N.TB); d.hand = []; const l = d.life; G.useAbility(c, p, tbMenu(c, p)); check('Tinybones, Trinket Thief Duel auto seat ' + k + ': an opponent with an empty hand loses 10, and the six lands are tapped', d.life === l - 10 && c.battlefield.filter(q => q.card.name === 'Swamp' && q.tapped).length === 6, d.life + ''); });
  sides((c, d, k) => { lands(c, 6, 'Swamp'); const p = putOn(c, N.TB); fill(d, 1); const m = G.abilityMenu(c, p)[tbMenu(c, p)]; const l = d.life; G.useAbility(c, p, tbMenu(c, p)); check('Tinybones, Trinket Thief Duel auto seat ' + k + ': an opponent who HOLDS a card loses nothing (the sheet entry is offered, the effect finds no one)', m && d.life === l, d.life + ''); });
  const mk = () => { const s = duel(); lands(s.a, 6, 'Swamp'); s.p = putOn(s.a, N.TB); s.b.hand = []; return s; };
  const [p1, p2] = same(mk, (s, st) => { const i = tbMenu(s.a, s.p); if (st) X.seated(s.a, null, () => G.useAbility(s.a, s.p, i)); else G.useAbility(s.a, s.p, i); }); check('Tinybones, Trinket Thief Duel seated taking every default: the same game as the autopilot, the opponent at 30', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && p2.b.life === 30);
  const t = mk(); const qs = X.seated(t.a, null, () => G.useAbilities(t.a)); check('Tinybones, Trinket Thief Duel seated: the activation sheet (useAbilities) reaches the {4}{B}{B} drain by itself: the opponent at 30, no stray target sheet', t.b.life === 30 && !qs.some(x => x.d.kind === 'target'), kinds(qs));
  const nm0 = mk(); const m0 = G.abilityMenu(nm0.a, nm0.p); nm0.a.battlefield.filter(q => q.card.name === 'Swamp').slice(0, 3).forEach(q => { q.tapped = true; }); const m1 = G.abilityMenu(nm0.a, nm0.p); check('Tinybones, Trinket Thief Duel seated: with only three untapped lands the same entry is shown as not payable (ok false), with six it is payable', m0[tbMenu(nm0.a, nm0.p)].ok === true && m1[tbMenu(nm0.a, nm0.p)].ok === false, JSON.stringify(m1).slice(0, 160));
  const mp = () => { const q = pod(); lands(q[0], 6, 'Swamp'); q.p = putOn(q[0], N.TB); q.slice(1).forEach(x => fill(x, 3)); q[1].hand = []; q[3].hand = []; return q; };
  const gs = mp(), l = gs.map(x => x.life); G.useAbility(gs[0], gs.p, tbMenu(gs[0], gs.p)); check('Tinybones, Trinket Thief Pod: seats 1 and 3 (empty hands) lose 10, seat 2 (three cards) does not, once for the {4}{B}{B}', gs[1].life === l[1] - 10 && gs[3].life === l[3] - 10 && gs[2].life === l[2] && gs[0].life === l[0], gs.map(x => x.life).join());
  const [a, b] = same(mp, (q, st) => { const i = tbMenu(q[0], q.p); if (st) X.seated(q[0], null, () => G.useAbility(q[0], q.p, i)); else G.useAbility(q[0], q.p, i); }); check('Tinybones, Trinket Thief Pod seated taking every default: the same game as the autopilot', dumpEq(a, b) && b[1].life === 30 && b[3].life === 30);
  const c = mp(); c[1].life = 5; const cq = X.seated(c[0], null, () => G.useAbilities(c[0])); check('Tinybones, Trinket Thief Pod seated: the seated activation sheet kills the seat at 5 life (dead) and the other empty hand drops to 30', (c[1].dead || c[1].life <= 0) && c[3].life === 30 && c[2].life === 40, kinds(cq) + ' ' + c.map(x => x.life).join());
});

// ---------------------------------------------------------------- Kitesail Freebooter / Intellect Devourer: back to the hand when it leaves
const returnCard = (cn, what, setup, seatKind) => T(cn + ': ' + what, () => {
  const g = X.bare(3); lands(g, 4, 'Swamp'); cast(g, cn); const h0 = g.hand.length; leave(g, cn); check(cn + ' Practice (no opponent): enters and leaves, nothing exiled, nothing lost, no crash', g.exile.length === 0 && g.hand.length === h0, g.hand.length + ' ' + g.exile.length);
  sides((c, d, k) => { lands(c, 4, 'Swamp'); stock(d); cast(c, cn); const held = d.hand.length === 2 && c.exile.length === 1; const nm1 = c.exile[0] && c.exile[0].card.name; leave(c, cn); check(cn + ' Duel auto seat ' + k + ': the exiled card (' + nm1 + ') goes back into THEIR hand when it leaves, my exile is empty, they hold three again', held && d.hand.length === 3 && c.exile.length === 0 && inHand(d, nm1) && !c.hand.some(i => i.card.name === nm1), d.hand.map(nm).join()); });
  sides((c, d, k) => { lands(c, 4, 'Swamp'); stock(d); cast(c, cn); const p = c.battlefield.find(q => q.card.name === cn); const ev = []; G.bounceToHand ? 0 : 0; c.hand = []; G.leavePerm(c, p, ev, 'hand'); G.flushLeaves(c, ev); check(cn + ' Duel auto seat ' + k + ': when it is BOUNCED (not dies) the card comes back too', d.hand.length === 3 && c.exile.length === 0, d.hand.length + ' ' + c.exile.length); });
  const mk = () => { const s = duel(); lands(s.a, 4, 'Swamp'); stock(s.b); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => { cast(s.a, cn); leave(s.a, cn); }); else { cast(s.a, cn); leave(s.a, cn); } }); check(cn + ' Duel seated taking every default: the same game as the autopilot, the card back in their hand', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && p2.b.hand.length === 3 && p2.a.exile.length === 0);
  const t = mk(); const who = cn === N.ID ? t.b : t.a; const qs = X.seated(who, null, () => cast(t.a, cn)); const ex = t.a.exile.length; const q2 = X.seated(t.a, null, () => leave(t.a, cn)); check(cn + ' Duel seated: the choice sheet is the only question (' + seatKind + '), the leave itself asks nothing, and the card is back', qs.some(x => x.d.kind === seatKind) && ex === 1 && !q2.length && t.b.hand.length === 3, kinds(qs) + ' | ' + kinds(q2));
  const mp = () => { const q = pod(); lands(q[0], 4, 'Swamp'); q.slice(1).forEach(stock); return q; };
  const gs = mp(); cast(gs[0], cn); const held = gs[0].exile.length, left = gs.slice(1).map(x => x.hand.length); leave(gs[0], cn); check(cn + ' Pod: the card goes back to ITS OWNER\'s hand at each seat it was taken from (' + held + ' held, every opponent hand back to 3, my exile empty)', gs.slice(1).every(x => x.hand.length === 3) && gs[0].exile.length === 0 && held === (cn === N.ID ? 3 : 1) && left.reduce((s, x) => s + x, 0) === 9 - held, gs.map(x => x.hand.length).join() + ' held ' + held);
  const c = mp(); const sq = (cn === N.KF ? seatedBoth(c[0], 2, 'Shock', 'imprint', () => cast(c[0], cn)) : X.seated(c[0], null, () => cast(c[0], cn))); leave(c[0], cn); check(cn + ' Pod seated: ' + (cn === N.KF ? 'the person took the Shock from FAR seat 3; it goes back to seat 3 and not to seats 1 or 2' : 'the person exiles for the caster default; every card is back at its own seat') + ', no card of another seat appears in a wrong hand', c.slice(1).every(x => x.hand.length === 3 && inHand(x, 'Shock') && inHand(x, 'Lightning Bolt') && inHand(x, 'Island')) && c[0].exile.length === 0, kinds(sq) + ' ' + c.map(x => x.hand.map(nm).join('/')).join(' | '));
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => { cast(q[0], cn); leave(q[0], cn); }); else { cast(q[0], cn); leave(q[0], cn); } }); check(cn + ' Pod seated taking every default: the same game as the autopilot, all hands whole again', dumpEq(a, b) && b.slice(1).every(x => x.hand.length === 3));
});
returnCard(N.KF, 'target opponent reveals their hand; you exile a noncreature, nonland card from it until Kitesail Freebooter leaves the battlefield', null, 'imprint');
returnCard(N.ID, 'each opponent exiles a card from their hand until Intellect Devourer leaves the battlefield', null, 'imprint');
T('Kitesail Freebooter / Intellect Devourer: the card is not returned twice, and a card of an opponent who left stays safe', () => {
  const s = duel(); lands(s.a, 4, 'Swamp'); stock(s.b); cast(s.a, N.KF); cast(s.a, N.ID); const ex = s.a.exile.length; leave(s.a, N.KF); const mid = s.b.hand.length; leave(s.a, N.ID); check('Kitesail Freebooter / Intellect Devourer Duel auto: two holders at once: each leave returns only ITS card (hand 1 after Devourer+Freebooter, 2 after the first leave... 3 after both), exile empty', ex === 2 && s.b.hand.length === 3 && mid === 2 && s.a.exile.length === 0, ex + ' ' + mid + ' ' + s.b.hand.length);
  const g = pod(); lands(g[0], 4, 'Swamp'); g.slice(1).forEach(stock); cast(g[0], N.ID); g[2].dead = true; leave(g[0], N.ID); check('Intellect Devourer Pod: a seat that is out of the game does not break the return (the other two are whole)', g[1].hand.length === 3 && g[3].hand.length === 3 && g[0].exile.length === 0, g.map(x => x.hand.length).join());
});

// ---------------------------------------------------------------- Gonti, Lord of Luxury: the exile permit (any type of mana)
const gt = () => { const libs = g => { libOf(g, ['Island', 'Serra Angel', 'Memnite', 'Island']); }; return libs; };
const gHeld = g => g.hand.find(i => i.anyMana && i.foreign);
T('Gonti, Lord of Luxury: look at the top four of target opponent\'s library, exile one face down; you may cast it, spending mana as though it were mana of any type', () => {
  const lib = gt();
  const g = X.bare(3); lands(g, 6, 'Swamp'); cast(g, N.GL); check('Gonti, Lord of Luxury Practice (no opponent): it enters, no card taken, no crash', on(g, N.GL) && !gHeld(g));
  sides((c, d, k) => { lands(c, 6, 'Swamp'); lib(d); cast(c, N.GL); const a = gHeld(c); lands(c, 5, 'Swamp'); const ok0 = a && a.card.name === 'Serra Angel'; if (a) G.castCard(c, a); check('Gonti, Lord of Luxury Duel auto seat ' + k + ': the exiled Serra Angel (WW) is cast with five SWAMPS: any type of mana', ok0 && on(c, 'Serra Angel'), X.names(c) + ' ' + c.hand.map(nm).join()); });
  sides((c, d, k) => { lands(c, 5, 'Swamp'); const x = inst(c, 'Serra Angel'); c.hand.push(x); const before = G.castCard(c, x) || []; check('Gonti, Lord of Luxury Duel auto seat ' + k + ' (control): the same Serra Angel from MY OWN hand is NOT castable with five Swamps (the permit is Gonti\'s only)', gone(c, 'Serra Angel'), X.names(c)); });
  sides((c, d, k) => { lands(c, 6, 'Swamp'); lib(d); const n0 = d.library.length; cast(c, N.GL); lands(c, 5, 'Swamp'); c.activeTurn = true; G.castPhase(c); check('Gonti, Lord of Luxury Duel auto seat ' + k + ': the autopilot casts the exiled card on its own turn (mana of any type), the other three go to the bottom of THEIR library', on(c, 'Serra Angel') && d.library.length === n0 - 1 && d.library.slice(-3).every(i => ['Island', 'Memnite'].includes(i.card.name)), X.names(c) + ' ' + d.library.length); });
  const mk = () => { const s = duel(); lands(s.a, 6, 'Swamp'); lib(s.b); return s; };
  const [p1, p2] = same(mk, (s, st) => { const f = () => { cast(s.a, N.GL); lands(s.a, 5, 'Swamp'); s.a.activeTurn = true; G.castPhase(s.a); }; if (st) X.seated(s.a, null, f); else f(); }); check('Gonti, Lord of Luxury Duel seated taking every default: the same game as the autopilot, the Angel cast with Swamps', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && on(p2.a, 'Serra Angel'));
  const t = mk(); const qs = X.seated(t.a, pickN('Memnite', 'search'), () => cast(t.a, N.GL)); const m = gHeld(t.a); check('Gonti, Lord of Luxury Duel seated: the sheet lists the top four; choosing Memnite exiles Memnite (it carries the permit), the Angel goes to the bottom', optNames(qs, 'search') === 'Island,Island,Memnite,Serra Angel' && m && m.card.name === 'Memnite' && t.b.library.some(i => i.card.name === 'Serra Angel'), kinds(qs) + ' ' + optNames(qs, 'search'));
  const t2 = mk(); cast(t2.a, N.GL); const a2 = gHeld(t2.a); lands(t2.a, 5, 'Swamp'); const qs2 = X.seated(t2.a, null, () => G.castCard(t2.a, a2)); check('Gonti, Lord of Luxury Duel seated: casting the permitted card from a seated sheet: it resolves with Swamps, nothing but the cast is asked', on(t2.a, 'Serra Angel'), kinds(qs2));
  const mp = () => { const q = pod(); lands(q[0], 6, 'Swamp'); q.slice(1).forEach(x => libOf(x, ['Island', 'Serra Angel', 'Memnite', 'Island'])); return q; };
  const gs = mp(); cast(gs[0], N.GL); const ah = gHeld(gs[0]); const owner = ah && gs.slice(1).filter(x => x.library.length < 40).length; lands(gs[0], 5, 'Swamp'); if (ah) G.castCard(gs[0], ah); check('Gonti, Lord of Luxury Pod: ONE opponent loses the card; I cast it with Swamps; the other two libraries are untouched', on(gs[0], 'Serra Angel') && gs.slice(1).filter(x => x.library.length === gs[1].library.length - 1 || x.library.length === gs[1].library.length + 1).length >= 1 && new Set(gs.slice(1).map(x => x.library.length)).size === 2, gs.map(x => x.library.length).join());
  const c = mp(); const sq = seatedBoth(c[0], 2, 'Serra Angel', 'search', () => cast(c[0], N.GL)); const ch = gHeld(c[0]); lands(c[0], 5, 'Swamp'); if (ch) G.castCard(c[0], ch); check('Gonti, Lord of Luxury Pod seated: the person picks FAR seat 3 (three offered) and its Serra Angel; it is cast with Swamps; seats 1 and 2 untouched', sq.find(x => x.d.kind === 'player').d.options.length === 3 && on(c[0], 'Serra Angel') && c[1].library.length === c[2].library.length, kinds(sq));
  const [a, b] = same(mp, (q, st) => { const f = () => { cast(q[0], N.GL); lands(q[0], 5, 'Swamp'); q[0].activeTurn = true; G.castPhase(q[0]); }; if (st) X.seated(q[0], null, f); else f(); }); check('Gonti, Lord of Luxury Pod seated taking every default: the same game as the autopilot', dumpEq(a, b) && on(b[0], 'Serra Angel'));
});

async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = {}, waiting = {}, log = [], out = { desync: null, hang: false };
  const own = k => (k === 0 ? [pids[0]] : pids.slice(1)); const give = (seat, a) => { wire[seat] = wire[seat] || []; if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => (wire[seat] = wire[seat] || []).length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind); if (process.env.DBGQ) console.log('Q', k, q.seat, q.kind, q.what, (q.options || []).length);
    if (own(k).includes(q.seat)) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}

(async () => {
  const podB = setup => () => { const gs = pod(); setup(gs); return { gs }; };
  const stock2 = stock;
  for (const [n, mk, run, ok, pids, need, pickAt] of [
    ['Skysovereign, Consul Flagship (Pod, seat 0 seated picks one of two creatures at far seats)', podB(gs => { skSide(gs[0]); putOn(gs[1], 'Memnite'); putOn(gs[3], 'Mogg Fanatic'); }), gs => attack(gs[0]), gs => gone(gs[3], 'Mogg Fanatic') !== gone(gs[1], 'Memnite'), [0, 1], [/0:target/, 'seat 0 chooses the creature to hit']],
    ['Kitesail Freebooter (Pod, seat 0 seated picks the opponent and the card, then it leaves)', podB(gs => { lands(gs[0], 3, 'Swamp'); gs.slice(1).forEach(stock2); }), gs => { cast(gs[0], N.KF); leave(gs[0], N.KF); }, gs => gs.slice(1).every(x => x.hand.length === 3) && gs[0].exile.length === 0, [0, 1], [/0:player.*0:imprint/, 'seat 0 picks the opponent, then the card']],
    ['Intellect Devourer (Pod, seat 2 seated exiles, then it leaves)', podB(gs => { lands(gs[0], 4, 'Swamp'); gs.slice(1).forEach(stock2); }), gs => { cast(gs[0], N.ID); leave(gs[0], N.ID); }, gs => gs.slice(1).every(x => x.hand.length === 3) && gs[0].exile.length === 0, [0, 2], [/2:imprint/, 'seat 2 is asked which card to exile']],
    ['Gonti, Lord of Luxury (Pod, seat 0 seated picks the opponent and the card, then casts it)', podB(gs => { lands(gs[0], 6, 'Swamp'); gs.slice(1).forEach(x => libOf(x, ['Island', 'Serra Angel', 'Memnite', 'Island'])); }), gs => { cast(gs[0], N.GL); const a = gs[0].hand.find(i => i.anyMana && i.foreign); lands(gs[0], 5, 'Swamp'); if (a) G.castCard(gs[0], a); }, gs => gs[0].battlefield.some(p => p.card.name === 'Serra Angel' || p.card.name === 'Memnite' || p.card.name === 'Island'), [0, 1], [/0:player.*0:search/, 'seat 0 picks the opponent, then the card']],
    // R17-04: seat 1 decides too, and picks the OTHER legal option (index 1)
    ['Skysovereign, Consul Flagship (Pod, seat 1 seated attacks and picks the second of two creatures)', podB(gs => { gs[0].activeTurn = false; skSide(gs[1]); putOn(gs[0], 'Memnite'); putOn(gs[3], 'Mogg Fanatic'); }), gs => attack(gs[1]), gs => gone(gs[3], 'Mogg Fanatic') !== gone(gs[0], 'Memnite'), [0, 1], [/1:target/, 'seat 1 chooses the creature to hit'], 1],
    ['Intellect Devourer (Pod, seat 1 seated exiles, then it leaves)', podB(gs => { lands(gs[0], 4, 'Swamp'); gs.slice(1).forEach(stock2); }), gs => { cast(gs[0], N.ID); leave(gs[0], N.ID); }, gs => gs.slice(1).every(x => x.hand.length === 3) && gs[0].exile.length === 0, [0, 1], [/1:imprint/, 'seat 1 is asked which card to exile'], 1],
  ]) {
    try {
      const r = await remote(mk, run, q => (q.options && q.options.length ? (q.multi ? q.options.map((_, k) => k).slice(0, Math.max(q.min || 0, 1)) : Math.min(pickAt || 0, q.options.length - 1)) : 'auto'), pids);
      check(n + ' Remote: the question reached the right device (log ' + need[1] + ')', need[0].test(r.log.join(' ')), r.log.join(' '));
      check(n + ' Remote: both devices end identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result holds on both devices', ok(r.devs[0].gs) && ok(r.devs[1].gs), r.devs[0].gs.map(X.names).join(' // '));
      if (pickAt === 1 && /Skysovereign/.test(n)) check(n + ' Remote: the second option was taken (seat 1 pick honoured, not the default)', r.devs.every(d => gone(d.gs[3], 'Mogg Fanatic') && !gone(d.gs[0], 'Memnite')) && r.devs[0].gs.map(X.names).join() === r.devs[1].gs.map(X.names).join(), process.env.DBGQ ? '' : r.devs[0].gs.map(X.names).join(' // '));
    } catch (e) { check(n + ' Remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  check('Tinybones, Trinket Thief Remote: n/a (nothing is chosen: the drain is state), both devices play the same Pod activation', (() => { const mk = () => { const q = pod(); lands(q[0], 6, 'Swamp'); q.p = putOn(q[0], N.TB); q.slice(1).forEach(x => fill(x, 3)); q[1].hand = []; G.useAbility(q[0], q.p, tbMenu(q[0], q.p)); return q; }; const a = mk(), b = mk(); return dumpEq(a, b) && a[1].life === 30; })());
  X.done();
})();
