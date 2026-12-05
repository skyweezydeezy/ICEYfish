// R14-04 (round 14): copy + stack part 11. Run: node tests/run.js r14-04   (VERBOSE=1 prints every check's label)
//   Clone Legion (the player is chosen as it is cast: a lock; a token copy of each of their creatures), Garth One-Eye (engine R14-04: a choice among six names at resolution, the copy is cast with castCard),
//   Mimic Vat (imprint at the trigger, any player's dying creature; the hasty token copy), Storm King's Thunder + Increasing Vengeance (copies of a targeted spell: each copy picks its target as it is made),
//   Feldon of the Third Path (the autopilot's OWN use goes through the stack, so a foe autopilot can copy it with Return the Favor).
//   Modes: Practice | Goldfish | Duel auto (both seats) | Duel seated | Pod (+ a seated person) | Remote.   Return the Favor's seated default stays 'pass' (asserted in the Feldon checks).
//   Target timing: Clone Legion's player = CAST (Cancel at the player sheet backs the cast out); Garth One-Eye = no target (name + cast chosen at resolution, declining the cast uses the name up);
//   Mimic Vat imprint = TRIGGER (a 'Don't imprint' answer); Storm King's Thunder / Increasing Vengeance: the copied spell's target is picked as each copy is made (rules: new targets as the copy is created), no Cancel for a copy.
const CL = 'Clone Legion', GA = 'Garth One-Eye', MV = 'Mimic Vat', SK = "Storm King's Thunder", IV = 'Increasing Vengeance', FE = 'Feldon of the Third Path', RF = 'Return the Favor', SA = 'Serra Angel', WE = 'Wurmcoil Engine', BO = 'Lightning Bolt';
const X = require('./ct51-lib.js')([CL, GA, MV, SK, IV, FE, RF, SA, WE, BO, 'Memnite', 'Llanowar Elves', 'Mogg Fanatic', 'Mountain', 'Island', 'Swamp', 'Plains', 'Forest', 'Disenchant', 'Regrowth', 'Shivan Dragon', 'Sol Ring', 'Harmonize']);
const { G, D, check, putOn, lands, T, inst } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const nm = o => o && ((o.card && o.card.name) || (o.c && o.c.card && o.c.card.name) || o.name || (o.pid != null ? 'player' + o.pid : ''));
const act = (g, fn) => { let r; G.acting(g, () => { r = fn(); return r.ev || r; }); return r; };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.life = 40; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duelAt = a => { const t = X.duel(); const gs = [t.a, t.b]; gs.forEach((g, i) => { g.activeTurn = i === a; }); return gs; };
const nb = (g, n, tok) => g.battlefield.filter(p => p.card.name === n && (tok == null || !!p.token === tok)).length;
const kinds = qs => qs.map(x => (x.d || x).kind + ((x.d || x).what ? ':' + (x.d || x).what : '')).join();
const dumpEq = (a, b) => D.dump(a) === D.dump(b);
const optNames = (qs, kind) => { const q = qs.find(x => x.d.kind === kind); return q ? (q.d.options || []).map(nm).sort().join() : null; };
const goldfish = c => T(c + ' [goldfish]', () => {          // G.simulate (single player, no opponent) with six copies of the card among basics: no throw, no hang
  const d2 = G.buildDeck(['Island', 'Swamp', 'Mountain', 'Plains', 'Memnite', SA, 'Llanowar Elves'].map(n => Object.assign({}, X.by(n), { qty: 6 })).concat([Object.assign({}, X.by(c), { qty: 6 })]), []);
  let err = null, done = 0; try { for (let sd = 1; sd <= 3; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 12 }), 1400 + sd); done++; } } catch (e) { err = e; }
  check(`${c} [goldfish]: 3 seeded goldfish games with 6 copies of it in the deck finish, no throw or hang`, !err && done === 3, err ? String(err.stack || err).slice(0, 200) : done);
});
[CL, GA, MV, SK, IV, FE].forEach(goldfish);

// ---------------------------------------------------------------- Remote (Play a friend): the same harness as r13-03; pids = the seats that answer through the wire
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
const remoteCheck = async (card, what, build, run, answer, pids, ok, seatKind) => {
  const n = `${card} ${what}`;
  try {
    const r = await remote(build, run, answer, pids);
    check(`${n} Remote: both devices identical, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
    check(`${n} Remote: the result is as expected on both devices and the question reached the seat (${seatKind} in the per-device log)`, ok(r.devs[0].gs) && ok(r.devs[1].gs) && r.log.some(l => l.startsWith(seatKind)), r.log.join(' '));
  } catch (e) { check(n + ' Remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
};
const wires = [];          // Remote scenes, run at the end (async)

// ================================================================ Clone Legion
// scene: the caster has nine Islands and Memnite (cheap); the target player has a Wurmcoil Engine (big): the autopilot copies THEIRS
const clScene = (gs, a, v) => { const A = gs[a]; lands(A, 9, 'Island'); putOn(A, 'Memnite'); putOn(gs[v], WE); return A; };
T(`${CL} Practice / Goldfish: no opponent, the player is yourself, every creature of yours is copied`, () => {
  for (const [lab, seed] of [['Practice', 5], ['Goldfish', 6]]) { const g = X.bare(seed); lands(g, 9, 'Island'); putOn(g, SA); putOn(g, 'Memnite'); X.cast(g, CL, true);
    check(`${CL} [goldfish] ${lab}: a token copy of each creature (Serra Angel, Memnite), mine are the only ones`, nb(g, SA, true) === 1 && nb(g, 'Memnite', true) === 1, X.names(g)); }
});
T(`${CL} Duel auto (both seats): the autopilot names the player whose creatures are worth most`, () => {
  for (const a of [0, 1]) { const gs = duelAt(a), g = clScene(gs, a, 1 - a); X.cast(g, CL, true);
    check(`${CL} Duel auto seat ${a}: a token Wurmcoil Engine for me, the foe's Engine untouched (their creatures were worth more than my Memnite)`, nb(gs[a], WE, true) === 1 && nb(gs[1 - a], WE, false) === 1 && nb(gs[1 - a], WE, true) === 0, gs.map(X.names).join(' // ')); }
  const gs = duelAt(0), A = gs[0]; lands(A, 9, 'Island'); putOn(A, WE); putOn(gs[1], 'Memnite'); X.cast(A, CL, true);
  check(`${CL} Duel auto control: my Wurmcoil Engine is worth more than their Memnite, so I copy my OWN`, nb(A, WE, true) === 1 && nb(gs[1], 'Memnite', true) === 0, gs.map(X.names).join(' // '));
});
T(`${CL} Duel seated: the 'player' sheet lists only legal players, the default equals the autopilot's game, Cancel backs the cast out`, () => {
  const mk = () => { const gs = duelAt(0); clScene(gs, 0, 1); return gs; };
  const a = mk(), b = mk(); X.cast(a[0], CL, true); const qs = X.seated(b[0], null, () => X.cast(b[0], CL, true));
  check(`${CL} Duel seated: taking every default plays exactly the autopilot's game, and the player sheet was asked`, dumpEq(a, b) && qs.some(x => x.d.kind === 'player'), kinds(qs));
  const c = mk(), q2 = X.seated(c[0], d => (d.kind === 'player' ? d.options.find(o => o === c[0]) : undefined), () => X.cast(c[0], CL, true));
  check(`${CL} Duel seated: the sheet offers exactly me and my opponent; naming MYSELF copies my Memnite, not their Engine`, q2.filter(x => x.d.kind === 'player').every(x => x.d.options.length === 2) && nb(c[0], 'Memnite', true) === 1 && nb(c[0], WE, true) === 0, kinds(q2) + ' ' + X.names(c[0]));
  const d = mk(), i = inst(d[0], CL); d[0].hand.push(i); D.seat(d[0]); const before = D.dump(d);
  const r = D.resolveSync(d, 0, gs => act(gs[0], () => ({ ev: G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)) || [] })), q => (q.kind === 'player' ? 'cancel' : 'auto'));
  check(`${CL} Duel seated: Cancel at the player sheet backs the cast out (CANCEL result, nothing paid, the card still in hand, no token)`, r === D.CANCEL && D.dump(d) === before && d[0].hand.includes(i) && nb(d[0], WE, true) === 0, String(r && r.castCancelled));
});
T(`${CL} Pod: every opponent can be named (seats 1, 2, 3), and a seated person picks`, () => {
  for (const v of [1, 2, 3]) { const gs = pod(); const A = gs[0]; lands(A, 9, 'Island'); putOn(A, 'Memnite'); gs.forEach((o, k) => { if (k) putOn(o, k === v ? WE : 'Mogg Fanatic'); }); X.cast(A, CL, true);
    check(`${CL} Pod: seat ${v} holds the best creature, the autopilot copies THEIR Wurmcoil Engine (not only the nearest opponent's)`, nb(A, WE, true) === 1, gs.map(X.names).join(' // ')); }
  const gs = pod(), A = gs[0]; lands(A, 9, 'Island'); gs.forEach((o, k) => { if (k) putOn(o, ['x', 'Mogg Fanatic', 'Memnite', SA][k]); }); const qs = X.seated(A, d => (d.kind === 'player' ? d.options.find(o => o.pid === 2) : undefined), () => X.cast(A, CL, true));
  check(`${CL} Pod seated: the sheet lists all four players, naming seat 2 copies its Memnite and nothing else`, qs.some(x => x.d.kind === 'player' && x.d.options.length === 4) && nb(A, 'Memnite', true) === 1 && nb(A, SA, true) === 0 && nb(A, 'Mogg Fanatic', true) === 0, kinds(qs) + ' ' + X.names(A));
});
wires.push(async () => { for (const pick of [0, 1]) await remoteCheck(`${CL} (seat 0 names ${pick ? 'the foe' : 'itself'})`, '', () => { const gs = duelAt(0); clScene(gs, 0, 1); return { gs }; }, gs => { X.cast(gs[0], CL, true); },
  q => (q.kind === 'player' ? ((q.options || []).find(o => o.owner === pick) || { k: 'auto' }).k : 'auto'), [0], gs => (pick ? nb(gs[0], WE, true) === 1 : nb(gs[0], 'Memnite', true) === 1 && nb(gs[0], WE, true) === 0), '0:player'); });
// R17-04: seat 1 casts it (a foe can cast it) and names the other legal choice: '1:player' in the per-device log
wires.push(async () => { for (const pick of [0, 1]) await remoteCheck(`${CL} (seat 1 names ${pick ? 'the foe' : 'itself'})`, '', () => { const gs = duelAt(1); clScene(gs, 1, 0); return { gs }; }, gs => { X.cast(gs[1], CL, true); },
  q => (q.kind === 'player' ? ((q.options || []).find(o => o.owner === (pick ? 0 : 1)) || { k: 'auto' }).k : 'auto'), [1], gs => (pick ? nb(gs[1], WE, true) === 1 : nb(gs[1], 'Memnite', true) === 1 && nb(gs[1], WE, true) === 0), '1:player'); });

// ================================================================ Garth One-Eye
// scene: Garth, three Swamps + three Mountains (Terror or Shivan Dragon is payable), the foe has a Serra Angel (a legal Terror target)
const gaScene = (gs, a, v, noFoe) => { const A = gs[a]; lands(A, 3, 'Swamp'); lands(A, 3, 'Mountain'); if (!noFoe) putOn(gs[v], SA); return putOn(A, GA); };
const garthGo = (g, p) => act(g, () => { const m = G.abilityMenu(g, p), i = m.findIndex(x => /choose a card name/i.test(x.label) && x.ok); return { ev: i >= 0 ? (G.useAbility(g, p, i) || []) : [] }; });
T(`${GA} Practice / Goldfish: no opponent, the autopilot names Shivan Dragon (the only copy worth casting) and casts it`, () => {
  for (const [lab, seed] of [['Practice', 5], ['Goldfish', 6]]) { const g = X.bare(seed); lands(g, 6, 'Mountain'); const p = putOn(g, GA); garthGo(g, p);
    check(`${GA} [goldfish] ${lab}: a token Shivan Dragon is on the battlefield, the name is used up, Garth is tapped`, nb(g, 'Shivan Dragon', true) === 1 && (p.garthChosen || []).join() === 'Shivan Dragon' && p.tapped, X.names(g)); }
});
T(`${GA} Duel auto (both seats): the autopilot uses Garth by itself (Terror on the foe's Serra Angel); with nothing worth casting it keeps Garth untapped`, () => {
  for (const a of [0, 1]) { const gs = duelAt(a), p = gaScene(gs, a, 1 - a); act(gs[a], () => { const ev = []; G.useAbilities(gs[a], ev); return { ev }; });
    check(`${GA} Duel auto seat ${a}: Terror was named and cast, the foe's Serra Angel is dead, no copy is left over (graveyard and hand)`, (p.garthChosen || []).join() === 'Terror' && gs[1 - a].battlefield.length === 0 && !gs[a].graveyard.some(i => i.card.name === 'Terror') && !gs[a].hand.some(i => i.card.name === 'Terror'), gs.map(X.names).join(' // ') + ' ' + (p.garthChosen || [])); }
  const gs = duelAt(0), A = gs[0]; lands(A, 1, 'Swamp'); const p = putOn(A, GA); act(A, () => { const ev = []; G.useAbilities(A, ev); return { ev }; });
  check(`${GA} Duel auto control: one land, nothing to cast, so the autopilot does not waste a name`, !p.tapped && !(p.garthChosen || []).length, X.names(A));
});
T(`${GA} Duel seated: the 'mode' sheet lists only the names not yet chosen, the default equals the autopilot, declining the cast uses the name up`, () => {
  const mk = () => { const gs = duelAt(0); const p = gaScene(gs, 0, 1); return { gs, p }; };
  const a = mk(), b = mk(); garthGo(a.gs[0], a.p); const qs = X.seated(b.gs[0], null, () => garthGo(b.gs[0], b.p));
  check(`${GA} Duel seated: taking every default plays exactly the autopilot's game; the name sheet and the cast question were asked`, dumpEq(a.gs, b.gs) && qs.some(x => x.d.kind === 'mode') && qs.some(x => x.d.kind === 'protect'), kinds(qs));
  const c = mk(), q1 = X.seated(c.gs[0], d => (d.kind === 'mode' ? d.options.find(o => o.mode === 'Regrowth') : d.kind === 'protect' ? null : undefined), () => garthGo(c.gs[0], c.p));
  check(`${GA} Duel seated: the sheet offers all six names, naming Regrowth and answering 'no' to the cast: no copy cast (hand and graveyard unchanged), Regrowth is used up`, (q1.find(x => x.d.kind === 'mode').d.options || []).length === 6 && (c.p.garthChosen || []).join() === 'Regrowth' && c.gs[0].hand.length === 0 && c.gs[1].battlefield.length === 1, kinds(q1));
  c.p.tapped = false; const q2 = X.seated(c.gs[0], d => (d.kind === 'mode' ? d.options.find(o => o.mode === 'Terror') : undefined), () => garthGo(c.gs[0], c.p));
  check(`${GA} Duel seated: the second activation offers only the five names left (Regrowth is gone), Terror kills their Angel`, !(q2.find(x => x.d.kind === 'mode').d.options || []).some(o => o.mode === 'Regrowth') && (q2.find(x => x.d.kind === 'mode').d.options || []).length === 5 && c.gs[1].battlefield.length === 0, kinds(q2));
});
T(`${GA} Pod: Terror reaches any opponent (the Angel sits at seat 3), and a seated person is asked for the name`, () => {
  for (const v of [1, 2, 3]) { const gs = pod(), p = gaScene(gs, 0, v); act(gs[0], () => { const ev = []; G.useAbilities(gs[0], ev); return { ev }; });
    check(`${GA} Pod: Garth's Terror killed the only creature, at seat ${v}`, gs[v].battlefield.length === 0 && (p.garthChosen || []).join() === 'Terror', gs.map(X.names).join(' // ')); }
  const gs = pod(), p = gaScene(gs, 0, 3), qs = X.seated(gs[0], d => (d.kind === 'mode' ? d.options.find(o => o.mode === 'Terror') : undefined), () => garthGo(gs[0], p));
  check(`${GA} Pod seated: the name sheet was asked, Terror's target sheet (if any) lists the far seat's Angel, and it dies`, qs.some(x => x.d.kind === 'mode') && gs[3].battlefield.length === 0, kinds(qs));
});
wires.push(async () => { for (const name of ['Terror', 'Shivan Dragon']) await remoteCheck(`${GA} (seat 0 names ${name})`, '', () => { const gs = duelAt(0); gaScene(gs, 0, 1); return { gs }; }, gs => { garthGo(gs[0], gs[0].battlefield.find(q => q.card.name === GA)); },
  q => (q.kind === 'mode' ? ((q.options || []).find(o => String(o.name).startsWith(name)) || { k: 'auto' }).k : 'auto'), [0], gs => (name === 'Terror' ? gs[1].battlefield.length === 0 : nb(gs[0], 'Shivan Dragon', true) === 1 && gs[1].battlefield.length === 1), '0:mode'); });
// R17-04: seat 1 owns Garth and names the other legal option
wires.push(async () => { for (const name of ['Terror', 'Shivan Dragon']) await remoteCheck(`${GA} (seat 1 names ${name})`, '', () => { const gs = duelAt(1); gaScene(gs, 1, 0); return { gs }; }, gs => { garthGo(gs[1], gs[1].battlefield.find(q => q.card.name === GA)); },
  q => (q.kind === 'mode' ? ((q.options || []).find(o => String(o.name).startsWith(name)) || { k: 'auto' }).k : 'auto'), [1], gs => (name === 'Terror' ? gs[0].battlefield.length === 0 : nb(gs[1], 'Shivan Dragon', true) === 1 && gs[0].battlefield.length === 1), '1:mode'); });

// ================================================================ Mimic Vat
// scene: the holder has a Mimic Vat and three Plains for its {3} ability; a creature (Serra Angel) dies, on the holder's side or the foe's (the imprint is "a nontoken creature dies": ANY player's)
const vatScene = (g, a) => { lands(g, 3, 'Plains'); const v = putOn(g, MV); return v; };
const dies = (owner, n) => { const q = putOn(owner, n || SA), ev = []; G.leavePerm(owner, q, ev, 'graveyard'); G.flushLeaves(owner, ev); return q; };
const vatUse = (g, v) => act(g, () => { v.sick = false; v.tapped = false; g.activeTurn = true; g.combatDone = false; const m = G.abilityMenu(g, v), i = m.findIndex(x => /copy of a card exiled/i.test(x.label) && x.ok); return { ev: i >= 0 ? (G.useAbility(g, v, i) || []) : [] }; });
const exiledSA = v => !!(v.vatCard && v.vatCard.i && v.vatCard.i.card.name === SA);
T(`${MV} Practice / Goldfish: my own creature dies, the Vat exiles it, {3},{T} makes a hasty token copy`, () => {
  for (const [lab, seed] of [['Practice', 5], ['Goldfish', 6]]) { const g = X.bare(seed), v = vatScene(g); dies(g); const ex = exiledSA(v) && !X.inGy(g, SA); vatUse(g, v);
    check(`${MV} [goldfish] ${lab}: the dying Serra Angel was exiled with the Vat (not left in the graveyard) and the Vat made a token Serra Angel`, ex && nb(g, SA, true) === 1, X.names(g)); }
});
T(`${MV} Duel auto (both seats): the foe's creature dying is imprinted by MY Vat, and the token is mine`, () => {
  for (const a of [0, 1]) { const gs = duelAt(a), v = vatScene(gs[a]); dies(gs[1 - a]); const ex = exiledSA(v) && !X.inGy(gs[1 - a], SA); vatUse(gs[a], v);
    check(`${MV} Duel auto seat ${a}: the foe's Serra Angel was exiled with my Vat (it left their graveyard), I got the hasty token, they got nothing`, ex && nb(gs[a], SA, true) === 1 && nb(gs[1 - a], SA) === 0, gs.map(X.names).join(' // ')); }
  const gs = duelAt(0), v = vatScene(gs[0]); dies(gs[0], 'Memnite'); dies(gs[0]);
  check(`${MV} Duel auto control: a better creature replaces the imprint (Memnite goes back to the graveyard, Serra Angel stays exiled)`, exiledSA(v) && X.inGy(gs[0], 'Memnite'), gs.map(X.names).join(' // '));
});
T(`${MV} Duel seated: the imprint sheet is optional and offers only the dying card, the default equals the autopilot, declining leaves it in the graveyard`, () => {
  const mk = () => { const gs = duelAt(0), v = vatScene(gs[0]); return { gs, v }; };
  const a = mk(), b = mk(); dies(a.gs[1]); const qs = X.seated(b.gs[0], null, () => dies(b.gs[1]));
  check(`${MV} Duel seated: taking every default plays exactly the autopilot's game (the foe's Angel is imprinted), and an 'imprint' sheet was asked`, dumpEq(a.gs, b.gs) && exiledSA(b.v) && qs.some(x => x.d.kind === 'imprint'), kinds(qs));
  const c = mk(), q1 = X.seated(c.gs[0], d => (d.kind === 'imprint' ? null : undefined), () => dies(c.gs[1]));
  const im = q1.find(x => x.d.kind === 'imprint');
  check(`${MV} Duel seated: the sheet is optional and lists only Serra Angel; declining ('none') leaves it in their graveyard and the Vat empty`, !!im && im.q.optional && (im.d.options || []).map(nm).join() === SA && !c.v.vatCard && X.inGy(c.gs[1], SA), kinds(q1));
});
T(`${MV} Pod: a creature dying at ANY seat is imprintable (seats 1, 2, 3), and a seated person is asked`, () => {
  for (const v of [1, 2, 3]) { const gs = pod(), vat = vatScene(gs[0]); dies(gs[v]);
    check(`${MV} Pod: seat ${v}'s Serra Angel died and my Vat exiled it (gone from their graveyard)`, exiledSA(vat) && !X.inGy(gs[v], SA), gs.map(X.names).join(' // ')); }
  const gs = pod(), vat = vatScene(gs[0]), qs = X.seated(gs[0], d => (d.kind === 'imprint' ? d.options[0] : undefined), () => dies(gs[3]));
  check(`${MV} Pod seated (seat 0, creature died at seat 3): an 'imprint' sheet, answered, exiles it`, qs.some(x => x.d.kind === 'imprint') && exiledSA(vat), kinds(qs));
});
wires.push(async () => { for (const take of [true, false]) await remoteCheck(`${MV} (seat 0 ${take ? 'imprints' : 'declines'})`, '', () => { const gs = duelAt(0); vatScene(gs[0]); return { gs }; }, gs => { dies(gs[1]); },
  q => (q.kind === 'imprint' ? (take ? ((q.options || [])[0] || { k: 'auto' }).k : 'none') : 'auto'), [0], gs => { const v = gs[0].battlefield.find(p => p.card.name === MV); return take ? exiledSA(v) : !v.vatCard && X.inGy(gs[1], SA); }, '0:imprint'); });
// R17-04: seat 1 owns the Vat; a creature dies at seat 0
wires.push(async () => { for (const take of [true, false]) await remoteCheck(`${MV} (seat 1 ${take ? 'imprints' : 'declines'})`, '', () => { const gs = duelAt(1); vatScene(gs[1]); return { gs }; }, gs => { dies(gs[0]); },
  q => (q.kind === 'imprint' ? (take ? ((q.options || [])[0] || { k: 'auto' }).k : 'none') : 'auto'), [1], gs => { const v = gs[1].battlefield.find(p => p.card.name === MV); return take ? exiledSA(v) : !v.vatCard && X.inGy(gs[0], SA); }, '1:imprint'); });

// ================================================================ Storm King's Thunder + Increasing Vengeance (copies of a Lightning Bolt)
const lifeOf = g => (g.opp ? g.opp.life : g.opts.oppLife - g.damage);
const mana = (g, n) => lands(g, n, 'Mountain');
const bolt = (g, qs) => { const i = inst(g, BO); g.hand.push(i); return act(g, () => ({ ev: G.castCard(g, i, true) || [] })); };
const skt = (g, x) => { const i = inst(g, SK); i.extraX = x; g.hand.push(i); return act(g, () => ({ ev: G.castCard(g, i, true) || [] })); };
const ivYard = g => { const i = inst(g, IV); g.graveyard.push(i); return i; };
// SKT with X=2 then a Bolt = three Bolts (9); IV flashed back (cost {3}{R}{R}) in response to a Bolt = the Bolt copied twice (9)
const skScene = (g) => { mana(g, 6); skt(g, 1); };          // extraX 1 = X of 2 (the engine counts the minimum X of 1)
const ivScene = g => { mana(g, 8); ivYard(g); };
T(`${SK} Practice / Goldfish: no opponent, the Bolt and its two copies still resolve (9 damage dealt)`, () => {
  for (const [lab, seed] of [['Practice', 5], ['Goldfish', 6]]) { const g = X.bare(seed); const l0 = lifeOf(g); skScene(g); bolt(g);
    check(`${SK} [goldfish] ${lab}: X=2, the next Bolt resolves three times (9 damage)`, l0 - lifeOf(g) === 9, l0 + '->' + lifeOf(g)); }
});
T(`${IV} Practice / Goldfish: no opponent, flashed back from the graveyard the Bolt is copied twice (9 damage)`, () => {
  for (const [lab, seed] of [['Practice', 5], ['Goldfish', 6]]) { const g = X.bare(seed); const l0 = lifeOf(g); ivScene(g); bolt(g);
    check(`${IV} [goldfish] ${lab}: the Bolt and its two copies resolve (9 damage), the Vengeance is exiled`, l0 - lifeOf(g) === 9 && g.exile.some(i => i.card.name === IV), l0 + '->' + lifeOf(g)); }
});
for (const [N, scene, ok] of [[SK, skScene, g => g.graveyard.some(i => i.card.name === SK)], [IV, ivScene, g => g.exile.some(i => i.card.name === IV)]]) {
  T(`${N} Duel auto (both seats): three Bolts' worth at the foe (9), my own life and board untouched`, () => {
    for (const a of [0, 1]) { const gs = duelAt(a), g = gs[a], o = gs[1 - a]; scene(g); const l0 = o.life; bolt(g);
      check(`${N} Duel auto seat ${a}: the Bolt and its two copies hit the foe for 9 (their ${l0} -> ${o.life}), mine unchanged`, l0 - o.life === 9 && g.life === 40 && ok(g), `${l0}->${o.life} me ${g.life}`); }
  });
  T(`${N} Duel seated: every copy's target sheet lists only legal targets, the defaults equal the autopilot's game`, () => {
    const mk = () => { const gs = duelAt(0); putOn(gs[1], SA); scene(gs[0]); return gs; };
    const a = mk(), b = mk(); bolt(a[0]); const qs = X.seated(b[0], null, () => bolt(b[0]));
    check(`${N} Duel seated: taking every default plays exactly the autopilot's game, and target sheets were asked for the Bolt and its copies`, dumpEq(a, b) && qs.filter(x => x.d.kind === 'target').length >= 3, kinds(qs));
    const c = mk(), q1 = X.seated(c[0], d => (d.kind === 'target' && d.what === 'burn' ? (d.options || []).find(o => nm(o) === SA) : undefined), () => bolt(c[0]));
    const sheets = q1.filter(x => x.d.kind === 'target' && x.d.what === 'burn');
    check(`${N} Duel seated: choosing their Serra Angel for the first sheet: the Angel is dead after two Bolts, only legal options (no card of mine on any sheet)`, c[1].battlefield.length === 0 && sheets.every(x => (x.d.options || []).every(o => !o.card || !c[0].battlefield.includes(o))), kinds(q1));
  });
  T(`${N} Pod: the copies reach every opponent (seats 1, 2, 3), the copy's player sheet lists all three`, () => {
    const gs = pod(); scene(gs[0]); const ls = gs.map(o => o.life); bolt(gs[0]);
    check(`${N} Pod: 9 damage dealt in total across the three opponents, the caster untouched`, gs.slice(1).reduce((t, o, k) => t + (ls[k + 1] - o.life), 0) === 9 && gs[0].life === ls[0], gs.map(o => o.life).join());
    const hs = pod(); scene(hs[0]); const qs = X.seated(hs[0], d => (d.kind === 'player' ? d.options[d.options.length - 1] : undefined), () => bolt(hs[0]));
    const pl = qs.filter(x => x.d.kind === 'player');
    check(`${N} Pod seated: the player sheets list the three opponents (never the caster), choosing the far seat 3 each time puts all 9 damage there`, pl.length >= 1 && pl.every(x => (x.d.options || []).length === 3 && !(x.d.options || []).includes(hs[0])) && hs[3].life === 40 - 9, kinds(qs) + ' ' + hs.map(o => o.life));
  });
  wires.push(async () => { for (const last of [false, true]) await remoteCheck(`${N} (seat 0 aims ${last ? 'at the last option' : 'at the first option'})`, '', () => { const gs = duelAt(0); putOn(gs[1], SA); scene(gs[0]); return { gs }; }, gs => { bolt(gs[0]); },
    q => (q.kind === 'target' || q.kind === 'player' ? ((q.options || [])[last ? q.options.length - 1 : 0] || { k: 'auto' }).k : 'auto'), [0], gs => gs[1].life + gs[1].battlefield.length * 100 < 140 || gs[1].life < 40, '0:target'); });
  // R17-04: seat 1 casts the Bolt at seat 0 (an Angel and 40 life): first or last option
  wires.push(async () => { for (const last of [false, true]) await remoteCheck(`${N} (seat 1 aims ${last ? 'at the last option' : 'at the first option'})`, '', () => { const gs = duelAt(1); putOn(gs[0], SA); scene(gs[1]); return { gs }; }, gs => { bolt(gs[1]); },
    q => (q.kind === 'target' || q.kind === 'player' ? ((q.options || [])[last ? q.options.length - 1 : 0] || { k: 'auto' }).k : 'auto'), [1], gs => (gs[0].life < 40 || gs[0].battlefield.length === 0) && gs[1].life === 40, '1:target'); });
}

// ================================================================ Feldon of the Third Path: the AUTOPILOT's own use goes through the stack (Return the Favor)
const feScene = (gs, a, v, noRF) => { const A = gs[a], V = gs[v]; lands(A, 6, 'Mountain'); lands(V, 3, 'Mountain'); lands(V, 2, 'Island'); if (!noRF) V.hand.push(inst(V, RF)); const p = putOn(A, FE); A.graveyard.push(inst(A, SA)); V.graveyard.push(inst(V, SA)); return p; };
const feGo = (g) => act(g, () => { const ev = []; G.useAbilities(g, ev); return { ev }; });
const feGot = V => V.battlefield.some(q => q.token && q.card.name === SA) && V.graveyard.some(i => i.card.name === SA);
const pickRF = d => (d.kind === 'priority' || d.kind === 'counter') ? (d.options || []).find(o => nm(o) === RF) : undefined;
T(`${FE} Practice / Goldfish: the autopilot uses it with no foe (a token copy of the graveyard creature)`, () => {
  for (const [lab, seed] of [['Practice', 5], ['Goldfish', 6]]) { const g = X.bare(seed); lands(g, 6, 'Mountain'); putOn(g, FE); g.graveyard.push(inst(g, SA)); feGo(g);
    check(`${FE} [goldfish] ${lab}: the autopilot's own use made a token Serra Angel (the card stays in the graveyard)`, feGot(g), X.names(g)); }
});
T(`${FE} Duel auto (both seats): the autopilot's own use is on the stack, so the foe's autopilot copies it with Return the Favor`, () => {
  for (const a of [0, 1]) { const gs = duelAt(a); feScene(gs, a, 1 - a); feGo(gs[a]);
    check(`${FE} Duel auto seat ${a}: seat ${1 - a} cast ${RF} on the autopilot's Feldon use and got its own token (a copy from ITS graveyard), seat ${a} got one too`, X.inGy(gs[1 - a], RF) && feGot(gs[1 - a]) && feGot(gs[a]), gs.map(X.names).join(' // ')); }
  const gs = duelAt(0); feScene(gs, 0, 1, true); feGo(gs[0]);
  check(`${FE} Duel auto control: no ${RF} in hand, the foe gets no token`, !gs[1].battlefield.some(q => q.token) && feGot(gs[0]), gs.map(X.names).join(' // '));
});
T(`${FE} Duel seated: ${RF} is offered on the priority sheet, the default stays pass (r9-01, r10-01), answering copies`, () => {
  const gs = duelAt(0); feScene(gs, 0, 1); const lg = []; X.seated(gs[1], d => { lg.push(d); return pickRF(d); }, () => feGo(gs[0]));
  check(`${FE} Duel seated: ${RF} was offered on the 'priority' sheet for the autopilot's own use and answering gives the person a token`, lg.some(d => d.kind === 'priority' && (d.options || []).some(o => nm(o) === RF)) && feGot(gs[1]) && X.inGy(gs[1], RF), kinds(lg));
  const ds = duelAt(0); feScene(ds, 0, 1); X.seated(ds[1], () => undefined, () => feGo(ds[0]));
  check(`${FE} Duel seated: taking every default (pass) plays no copy and the original resolves`, !X.inGy(ds[1], RF) && !ds[1].battlefield.some(q => q.token) && feGot(ds[0]), ds.map(X.names).join(' // '));
});
T(`${FE} Pod: every opponent's autopilot can copy it (seats 1, 2, 3), and a seated person is asked`, () => {
  for (const v of [1, 2, 3]) { const gs = pod(); feScene(gs, 0, v); feGo(gs[0]);
    check(`${FE} Pod: seat ${v} copied the autopilot's Feldon use with ${RF} and got its token`, X.inGy(gs[v], RF) && feGot(gs[v]), gs.map(X.names).join(' // ')); }
  const gs = pod(); feScene(gs, 0, 3); const lg = []; X.seated(gs[3], d => { lg.push(d); return pickRF(d); }, () => feGo(gs[0]));
  check(`${FE} Pod seated (seat 3): the priority sheet offered ${RF} and its answer gave the token`, lg.some(d => d.kind === 'priority' && (d.options || []).some(o => nm(o) === RF)) && feGot(gs[3]), kinds(lg));
});
wires.push(async () => { for (const cast of [true, false]) await remoteCheck(`${FE} / ${RF} (seat 1 ${cast ? 'casts it' : 'declines'})`, '', () => { const gs = duelAt(0); feScene(gs, 0, 1); return { gs }; }, gs => { feGo(gs[0]); },
  q => (cast && q.kind === 'priority' ? ((q.options || []).find(o => o.name === RF || (o.card && o.card.name === RF)) || { k: 'auto' }).k : 'auto'), [1], gs => (cast ? X.inGy(gs[1], RF) && feGot(gs[1]) : !X.inGy(gs[1], RF) && !gs[1].battlefield.some(q => q.token)), '1:priority'); });

// ---------------------------------------------------------------- run the Remote scenes
(async () => { for (const w of wires) await w(); X.done(); })();
