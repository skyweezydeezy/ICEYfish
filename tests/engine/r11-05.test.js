// R11-05 (round 11): stack part 8.  Run: node tests/run.js r11-05   (VERBOSE=1 prints every check's label)
//   A. Wumpus Aberration: "When you cast ~, if {C} wasn't spent to cast it, target opponent may put a creature card from their hand onto the battlefield" (new: cond noColorless, fx wumpusCheat)
//   B. a Pod BYSTANDER (not the seat the ability aims at) copies a foe's ability with Return the Favor when r901Favor values it (r703Worth no longer gates the copy); divideDamage abilities are copyable (Fury)
//   C. seated-response scenes: Stifle (Chupacabra trigger), Deflecting Swat, Wyll's Reversal, Hydroelectric Specimen (a Murder aimed at B's Wurmcoil Engine)
// Modes, per card: Practice | Goldfish | Duel auto | Duel seated | Pod | Pod seated | Remote.
const WA = 'Wumpus Aberration', RF = 'Return the Favor', CH = 'Ravenous Chupacabra', FU = 'Fury', WE = 'Wurmcoil Engine', SA = 'Serra Angel', HS = 'Hydroelectric Specimen // Hydroelectric Laboratory';
const X = require('./ct51-lib.js')([WA, RF, CH, FU, WE, SA, HS, "Wyll's Reversal", 'Stifle', 'Deflecting Swat', 'Murder', 'Wastes', 'Memnite', 'Island', 'Swamp', 'Forest', 'Mountain']);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const nm = o => o && ((o.card && o.card.name) || (o.c && o.c.card && o.c.card.name) || o.name);
const act = (g, fn) => { let r; G.acting(g, () => { r = fn(); return r.ev || r; }); return r; };
const cx = (g, n, force) => { const i = inst(g, n); g.hand.push(i); return { i, ev: G.castCard(g, i, force) || [] }; };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.life = 40; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const sceneD = () => { const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; return t; };
const bf = (g, n) => g.battlefield.some(p => p.card.name === n);
const pickPrio = n => d => (d.kind === 'priority' || (d.kind === 'counter' && n !== 'Stifle')) ? (d.options || []).find(o => nm(o) === n) : undefined;

// ---------------------------------------------------------------- A. Wumpus Aberration
const wScene = (land, who) => { const s = sceneD(); lands(s.a, 1, 'Forest'); lands(s.a, 5, land); s.b.hand.push(inst(s.b, who || WE)); return s; };
T('A Practice / Goldfish: no opponent: Wumpus Aberration casts without a hang; the foe-less trigger only logs', () => {
  const g = X.bare(5); lands(g, 1, 'Forest'); lands(g, 5, 'Swamp'); const r = act(g, () => cx(g, WA));
  check('Wumpus Aberration Practice: resolves on the battlefield with no opponent, no crash', bf(g, WA), X.names(g));
  const g2 = X.bare(6); lands(g2, 1, 'Forest'); lands(g2, 5, 'Swamp'); const r2 = act(g2, () => cx(g2, WA));
  check('Wumpus Aberration Goldfish: a second seeded goldfish table resolves the same, no foe card appears', bf(g2, WA) && r2.ev.some(e => /Wumpus Aberration: the opponent may put/.test(e.text || '')), r2.ev.map(e => e.text).filter(Boolean).slice(0, 4).join('|'));
});
T('A Duel auto (both seats): without {C} the foe cheats its creature in; paying with Wastes it does not', () => {
  const s = wScene('Swamp'); const r = act(s.a, () => cx(s.a, WA));
  check('Wumpus Aberration Duel auto seat 0: no {C} spent: B puts Wurmcoil Engine onto the battlefield', bf(s.b, WE) && r.ev.some(e => /puts Wurmcoil Engine onto the battlefield from their hand/.test(e.text || '')), X.names(s.b));
  const w = wScene('Wastes'); act(w.a, () => cx(w.a, WA));
  check('Wumpus Aberration Duel auto seat 0: {C} spent (Wastes): the trigger does not happen', !bf(w.b, WE) && X.inHand(w.b, WE), X.names(w.b));
  const t = sceneD(); t.a.activeTurn = false; t.b.activeTurn = true; lands(t.b, 1, 'Forest'); lands(t.b, 5, 'Swamp'); t.a.hand.push(inst(t.a, WE)); act(t.b, () => cx(t.b, WA));
  check('Wumpus Aberration Duel auto seat 1 casts: A puts Wurmcoil Engine onto the battlefield', bf(t.a, WE), X.names(t.a));
});
T('A Duel seated: the foe is asked (a creature from hand, Put none); taking the default puts it in, declining does not', () => {
  const s = wScene('Swamp'), lg = []; X.seated(s.b, d => { lg.push(d); }, () => act(s.a, () => cx(s.a, WA)));
  check('Wumpus Aberration Duel seated: the putBf sheet lists only creature cards, the default puts Wurmcoil Engine in', lg.some(d => d.kind === 'discard' && d.putBf && (d.options || []).map(nm).join() === WE) && bf(s.b, WE), lg.map(d => d.kind).join());
  const n = wScene('Swamp'); X.seated(n.b, d => (d.kind === 'discard' && d.putBf ? null : undefined), () => act(n.a, () => cx(n.a, WA)));
  check('Wumpus Aberration Duel seated: declining ("Put none") keeps the card in hand', !bf(n.b, WE) && X.inHand(n.b, WE), X.names(n.b));
});
T('A Pod: the caster aims at the foe it helps least; a seated foe is asked', () => {
  const gs = pod(); lands(gs[0], 1, 'Forest'); lands(gs[0], 5, 'Swamp'); gs[1].hand.push(inst(gs[1], WE)); gs[2].hand.push(inst(gs[2], 'Memnite')); gs[3].hand.push(inst(gs[3], 'Memnite')); act(gs[0], () => cx(gs[0], WA));
  check('Wumpus Aberration Pod: a foe with a creature card gets it onto the battlefield (the weakest hand wins the target)', gs.slice(1).some(g => g.battlefield.some(p => p.card.name === 'Memnite')) && !bf(gs[1], WE), gs.map(X.names).join(' // '));
  const p = pod(); lands(p[0], 1, 'Forest'); lands(p[0], 5, 'Swamp'); p[3].hand.push(inst(p[3], WE)); const lg = [];
  X.seated(p[3], d => { lg.push(d); }, () => act(p[0], () => cx(p[0], WA)));
  check('Wumpus Aberration Pod seated (seat 3, the only foe with a creature): the sheet comes, default puts it in', lg.some(d => d.kind === 'discard' && d.putBf) && bf(p[3], WE), lg.map(d => d.kind).join());
});

// ---------------------------------------------------------------- B. a bystander copies an ability aimed at another seat
const chScene = gs => { const g = gs[0]; lands(g, 8, 'Island'); lands(g, 2, 'Swamp'); X.big(g); X.angel(gs[1]); lands(gs[2], 3, 'Mountain'); gs[2].hand.push(inst(gs[2], RF)); };
T('B Return the Favor Pod: seat 2 (not the seat aimed at: seat 1 has the Angel) copies the Chupacabra trigger and takes seat 0\'s Wurmcoil Engine', () => {
  const gs = pod(); chScene(gs); act(gs[0], () => cx(gs[0], CH));
  check('Return the Favor Pod bystander: seat 2 cast it (in its graveyard) and seat 0 lost the Wurmcoil Engine to the copy', X.inGy(gs[2], RF) && !bf(gs[0], WE) && !bf(gs[1], SA), gs.map(X.names).join(' // '));
  const q = pod(); chScene(q); q[2].hand.length = 0; act(q[0], () => cx(q[0], CH));
  check('Return the Favor Pod: no card in hand, nothing is copied (control)', bf(q[0], WE), X.names(q[0]));
});
T('B Return the Favor Pod seated: a seated bystander is offered it on the priority sheet and gets the new-target sheet', () => {
  const p = pod(); chScene(p); p[3].hand.push(inst(p[3], RF)); lands(p[3], 3, 'Mountain'); p[2].hand.length = 0; const lg = [];
  X.seated(p[3], d => { lg.push(d); if (d.kind === 'priority') return (d.options || []).find(o => nm(o) === RF); if (d.kind === 'target' && d.what === 'removal') return d.options.find(o => nm(o) === CH); }, () => act(p[0], () => cx(p[0], CH)));
  check('Return the Favor Pod seated (seat 3): priority sheet offered it, the removal target sheet came, the Chupacabra died to the copy', lg.some(d => d.kind === 'priority' && (d.options || []).some(o => nm(o) === RF)) && lg.some(d => d.kind === 'target' && d.what === 'removal') && !bf(p[0], CH) && X.inGy(p[3], RF), lg.map(d => d.kind + ':' + (d.what || '')).join());
});
const fScene = () => { const s = sceneD(); lands(s.a, 5, 'Mountain'); lands(s.b, 3, 'Island'); lands(s.b, 2, 'Mountain'); X.angel(s.b); X.small(s.b); for (let i = 0; i < 3; i++) putOn(s.a, 'Memnite'); s.b.hand.push(inst(s.b, RF)); return s; };
T('B Fury (divided damage ability) Duel auto: B copies the ETB with Return the Favor and aims the copy at A\'s side', () => {
  const s = fScene(); const r = act(s.a, () => cx(s.a, FU));
  check('Fury Duel auto seat 0: B cast Return the Favor, the copy resolved for B, Serra Angel died to the original and A lost a creature to the copy', X.inGy(s.b, RF) && r.ev.some(e => /a copy of the Fury ability resolves for you/.test(e.text || '')) && !bf(s.b, SA) && !bf(s.a, FU), X.names(s.a) + ' // ' + X.names(s.b));
  const t = sceneD(); t.a.activeTurn = false; t.b.activeTurn = true; lands(t.b, 5, 'Mountain'); lands(t.a, 3, 'Island'); lands(t.a, 2, 'Mountain'); X.angel(t.a); X.small(t.a); for (let i = 0; i < 3; i++) putOn(t.b, 'Memnite'); t.a.hand.push(inst(t.a, RF)); act(t.b, () => cx(t.b, FU));
  check('Fury Duel auto seat 1 casts: A answers with Return the Favor, the roles swap', X.inGy(t.a, RF) && !bf(t.a, SA) && !bf(t.b, FU), X.names(t.a) + ' // ' + X.names(t.b));
  const n = fScene(); n.b.hand.length = 0; act(n.a, () => cx(n.a, FU));
  check('Fury Practice / Goldfish control: no foe answer, the Fury trigger resolves as before (Angel dies, Fury stays)', !bf(n.b, SA) && bf(n.a, FU), X.names(n.a));
});
T('B Fury Duel seated: the person picks Return the Favor on the priority sheet and a divide target sheet comes for the copy', () => {
  const s = fScene(), lg = []; X.seated(s.b, d => { lg.push(d); if (d.kind === 'priority') return (d.options || []).find(o => nm(o) === RF); }, () => act(s.a, () => cx(s.a, FU)));
  check('Fury Duel seated: the priority sheet offered Return the Favor, a divide target sheet came, the card is spent', lg.some(d => d.kind === 'priority' && (d.options || []).some(o => nm(o) === RF)) && lg.some(d => d.kind === 'target' && d.what === 'divide') && X.inGy(s.b, RF), lg.map(d => d.kind + ':' + (d.what || '')).join());
});
T('B Fury Pod: an autopilot bystander (seat 2) copies the Fury ability; a seated seat 3 gets the sheets', () => {
  const gs = pod(); lands(gs[0], 5, 'Mountain'); X.angel(gs[1]); for (let i = 0; i < 3; i++) putOn(gs[0], 'Memnite'); lands(gs[2], 3, 'Island'); lands(gs[2], 2, 'Mountain'); gs[2].hand.push(inst(gs[2], RF)); act(gs[0], () => cx(gs[0], FU));
  check('Fury Pod: seat 2 copied the ability (Return the Favor in its graveyard) and the copy took the Serra Angel of seat 1', X.inGy(gs[2], RF) && !bf(gs[1], SA), gs.map(X.names).join(' // '));
  const p = pod(); lands(p[0], 5, 'Mountain'); X.angel(p[1]); for (let i = 0; i < 3; i++) putOn(p[0], 'Memnite'); lands(p[3], 3, 'Island'); lands(p[3], 2, 'Mountain'); p[3].hand.push(inst(p[3], RF)); const lg = [];
  X.seated(p[3], d => { lg.push(d); if (d.kind === 'priority') return (d.options || []).find(o => nm(o) === RF); }, () => act(p[0], () => cx(p[0], FU)));
  check('Fury Pod seated (seat 3): the priority sheet offered it and the divide sheet came', lg.some(d => d.kind === 'priority' && (d.options || []).some(o => nm(o) === RF)) && lg.some(d => d.kind === 'target' && d.what === 'divide') && X.inGy(p[3], RF), lg.map(d => d.kind + ':' + (d.what || '')).join());
});

// ---------------------------------------------------------------- C. seated-response scenes
const blue = g => { lands(g, 4, 'Island'); lands(g, 2, 'Swamp'); lands(g, 2, 'Forest'); lands(g, 2, 'Mountain'); };
const mScene = (hand, o) => { const s = sceneD(); lands(s.a, 2, 'Mountain'); blue(s.b); s.we = putOn(s.b, WE); for (const n of hand) s.b.hand.push(inst(s.b, n)); if (o && o.angel) s.ang = putOn(s.a, SA); return s; };
const murder = s => act(s.a, () => cx(s.a, 'Murder', true));
const sScene = () => { const s = sceneD(); lands(s.a, 8, 'Island'); lands(s.a, 2, 'Swamp'); lands(s.b, 3, 'Island'); X.angel(s.b); s.b.hand.push(inst(s.b, 'Stifle')); return s; };
T('C Stifle: Duel auto counters the Chupacabra trigger; Duel seated is offered it on the priority sheet; a far Pod seat counters', () => {
  const s = sScene(); const r = act(s.a, () => cx(s.a, CH));
  check('Stifle Duel auto: the trigger is countered (B\'s Serra Angel lives), Stifle spent', bf(s.b, SA) && X.inGy(s.b, 'Stifle') && /ability is countered/.test(r.ev.map(e => e.text || '').join('|')), X.names(s.b));
  const q = sScene(), lg = []; X.seated(q.b, d => { lg.push(d); return pickPrio('Stifle')(d); }, () => act(q.a, () => cx(q.a, CH)));
  check('Stifle Duel seated: the priority sheet offered Stifle (counter sheet); picked, the Angel lives', lg.some(d => (d.kind === 'priority' || d.kind === 'counter') && (d.options || []).some(o => nm(o) === 'Stifle')) && bf(q.b, SA), lg.map(d => d.kind + ':' + (d.options || []).map(nm).join('+')).join());
  const gs = pod(); lands(gs[0], 8, 'Island'); lands(gs[0], 2, 'Swamp'); X.angel(gs[2]); lands(gs[2], 3, 'Island'); gs[2].hand.push(inst(gs[2], 'Stifle')); act(gs[0], () => cx(gs[0], CH));
  check('Stifle Pod: seat 2 (the Angel\'s controller) Stifles the trigger from the far seat', bf(gs[2], SA) && X.inGy(gs[2], 'Stifle'), gs.map(X.names).join(' // '));
  const p = pod(); lands(p[0], 8, 'Island'); lands(p[0], 2, 'Swamp'); X.angel(p[3]); lands(p[3], 3, 'Island'); p[3].hand.push(inst(p[3], 'Stifle')); const lp = [];
  X.seated(p[3], d => { lp.push(d); return pickPrio('Stifle')(d); }, () => act(p[0], () => cx(p[0], CH)));
  check('Stifle Pod seated (seat 3): offered on the sheet, Angel lives', lp.some(d => (d.kind === 'priority' || d.kind === 'counter') && (d.options || []).some(o => nm(o) === 'Stifle')) && bf(p[3], SA), lp.map(d => d.kind).join());
  const g1 = X.bare(5); lands(g1, 8, 'Island'); lands(g1, 2, 'Swamp'); X.angel(g1); act(g1, () => cx(g1, CH));
  check('Stifle Practice / Goldfish: no foe, the trigger resolves as before (own Angel stays: no foe creature)', bf(g1, SA) && bf(g1, CH), X.names(g1));
});
for (const [name, ang] of [['Deflecting Swat', true], ["Wyll's Reversal", true], [HS, false]]) {
  T(`C ${name} Duel auto: Murder aimed at B's Wurmcoil Engine is moved; Duel seated: offered on the sheet`, () => {
    const s = mScene([name], { angel: ang }), r = murder(s); const t = r.ev.map(e => e.text || '').join(' | ');
    check(`${name} Duel auto: B's Wurmcoil Engine lives (Murder was redirected)`, bf(s.b, WE) && /now targets|Murder/.test(t), t.slice(0, 160));
    const q = mScene([name], { angel: ang }), lg = []; X.seated(q.b, d => { lg.push(d); if (d.kind === 'target' && d.what === 'redirect') return (d.options || []).find(o => o.card && o.card.name === SA) || undefined; return pickPrio(name)(d); }, () => murder(q));
    check(`${name} Duel seated: the sheet offered it, the person's answer is applied (Wurmcoil Engine lives)`, lg.some(d => (d.kind === 'priority' || d.kind === 'counter') && (d.options || []).some(o => nm(o) === name)) && bf(q.b, WE), lg.map(d => d.kind + ':' + (d.what || '')).join());
    const gs = pod(); lands(gs[0], 2, 'Mountain'); gs[2].battlefield.push(...[]); const we = putOn(gs[2], WE); blue(gs[2]); X.angel(gs[0]); gs[2].hand.push(inst(gs[2], name)); act(gs[0], () => cx(gs[0], 'Murder', true));
    check(`${name} Pod: a far seat (2) answers Murder aimed at its Wurmcoil Engine`, gs[2].battlefield.includes(we), gs.map(X.names).join(' // '));
    const p = pod(); lands(p[0], 2, 'Mountain'); const we3 = putOn(p[3], WE); blue(p[3]); X.angel(p[0]); p[3].hand.push(inst(p[3], name)); const lp = [];
    X.seated(p[3], d => { lp.push(d); if (d.kind === 'target' && d.what === 'redirect') return (d.options || []).find(o => o.card && o.card.name === SA) || undefined; return pickPrio(name)(d); }, () => act(p[0], () => cx(p[0], 'Murder', true)));
    check(`${name} Pod seated (seat 3): offered on the sheet, Wurmcoil Engine lives`, lp.some(d => (d.kind === 'priority' || d.kind === 'counter') && (d.options || []).some(o => nm(o) === name)) && p[3].battlefield.includes(we3), lp.map(d => d.kind + ':' + (d.what || '')).join());
    const g1 = X.bare(5); lands(g1, 2, 'Mountain'); const r1 = act(g1, () => cx(g1, name, true));
    check(`${name} Practice / Goldfish: cast with nothing on the stack, no crash`, r1.ev.length >= 0, '');
  });
}

// ---------------------------------------------------------------- Remote (Play a friend)
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const pickN = n => q => (q.kind === 'priority' || q.kind === 'counter') ? ((q.options || []).find(o => o.name === n || (o.card && o.card.name === n)) || { k: 'auto' }).k : 'auto';
(async () => {
  const cases = [];
  cases.push([WA + ' (seat 1 is asked which creature to put in)', () => { const s = wScene('Swamp'); return { gs: [s.a, s.b] }; }, gs => { act(gs[0], () => cx(gs[0], WA)); }, g => bf(g[1], WE), () => 'auto', /^1:discard/, [1]]);
  cases.push([FU + ' / ' + RF + ' (seat 1 copies the ability)', () => { const s = fScene(); return { gs: [s.a, s.b] }; }, gs => { act(gs[0], () => cx(gs[0], FU)); }, g => X.inGy(g[1], RF) && !bf(g[1], SA), q => q.kind === 'priority' ? pickN(RF)(q) : 'auto', /^1:target/, [1]]);
  cases.push(['Stifle (seat 1 is offered it on the Chupacabra trigger)', () => { const s = sScene(); return { gs: [s.a, s.b] }; }, gs => { act(gs[0], () => cx(gs[0], CH)); }, g => bf(g[1], SA) && X.inGy(g[1], 'Stifle'), q => q.kind === 'priority' ? pickN('Stifle')(q) : 'auto', /^1:priority/, [1]]);
  cases.push([RF + ' Pod bystander (seat 1 holds it; the Chupacabra trigger aims at seat 2)', () => { const gs = pod(); lands(gs[0], 8, 'Island'); lands(gs[0], 2, 'Swamp'); X.big(gs[0]); X.angel(gs[2]); lands(gs[1], 3, 'Mountain'); gs[1].hand.push(inst(gs[1], RF)); return { gs }; }, gs => { act(gs[0], () => cx(gs[0], CH)); }, g => X.inGy(g[1], RF) && !bf(g[2], SA) && !bf(g[0], WE), q => q.kind === 'priority' ? pickN(RF)(q) : 'auto', /^1:target/, [1]]);
  for (const name of ['Deflecting Swat', "Wyll's Reversal", HS]) cases.push([name + ' (seat 1 answers Murder)', () => { const s = mScene([name], { angel: name !== HS }); return { gs: [s.a, s.b] }; }, gs => { murder({ a: gs[0] }); }, g => g[1].battlefield.some(p => p.card.name === WE), q => (q.kind === 'priority' || q.kind === 'counter') ? pickN(name)(q) : 'auto', /^1:(priority|counter)/, [1]]);
  for (const [n, build, run, ok, ans, re, pids] of cases) {
    try {
      const r = await remote(build, run, ans, pids), g = r.devs[0].gs;
      check(n + ' Remote: both devices identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result is as expected on both devices and the question reached seat 1 (' + re.source + ' in the per-device log)', ok(g) && ok(r.devs[1].gs) && r.log.some(l => re.test(l)), r.log.join(' ') + ' ' + g.map(X.names).join(' // '));
    } catch (e) { check(n + ' Remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
