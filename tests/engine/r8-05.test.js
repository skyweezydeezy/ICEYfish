// R8-05: costs part 2. Champions of the Perfect (behold an Elf and exile it), Greatest Show in the Multiverse (cards from outside the game: none exist here),
// New Blood (the creature type becomes Vampire), Gorex, the Tombshell (the autopilot exiles only what the mana is short).
// Modes per card: Practice | Goldfish (G.simulate) | Duel auto (both seats, the opponent controlling it) | Duel seated (only legal options, Cancel changes nothing) | Pod (every opponent) | Remote.
// Run: node tests/run.js r8-05
const X = require('./ct51-lib.js')(['Champions of the Perfect', 'Greatest Show in the Multiverse', 'New Blood', 'Gorex, the Tombshell', 'Murder', 'Lightning Bolt', 'Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves', 'Elvish Mystic', 'Memnite', 'Vampire Nighthawk', 'Gifted Aetherborn', 'Sol Ring', 'Island', 'Mountain', 'Swamp', 'Plains', 'Forest']);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const names = X.names, on = (g, n) => g.battlefield.some(p => p.card.name === n), cnt = (g, n) => g.battlefield.filter(p => p.card.name === n).length;
const inGy = X.inGy, inEx = X.inEx, inHand = X.inHand;
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); gs[0].opp = gs[1]; return gs; };
const gy = (g, n) => { const i = inst(g, n); g.graveyard.push(i); return i; };
const hand = (g, n) => { const i = inst(g, n); g.hand.push(i); return i; };
const tappedLands = g => g.battlefield.filter(p => p.asLand && p.tapped).length;
const optN = q => !q ? [] : (q.options || []).map(o => (o && (o.name || (o.card && o.card.name) || (o.inst && o.inst.card && o.inst.card.name))) || String(o));
function seated(games, pid, run, answer) { const qs = []; D.seat(games[pid]); let r; try { r = D.resolveSync(games, pid, run, q => { qs.push(q); return answer ? answer(q) : 'auto'; }); } finally { games[pid].ask = null; } return { qs, r, cancelled: !!(r && r.castCancelled) }; }
const castFrom = (zone, iid) => gs => { const g = gs[0], i = g[zone].find(x => x.iid === iid); return G.castCard(g, i); };
const legal = qs => qs.every(q => q.kind === 'resolve' || (q.options || []).length > 0 || q.optional || q.none || q.cancel);
const snap = gs => D.dump(gs);
const O = { turns: 14, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const exiledNames = g => g.exile.map(i => i.card.name);
const sub = (g, p) => [...G.typesOf(g, p).subtypes];
const leave = (g, p) => { const ev = []; G.leavePerm(g, p, ev, 'grave'); G.flushLeaves(g, ev); return ev; };

// ================================================================ Champions of the Perfect: behold an Elf (one you control or one in your hand) and exile it; it returns when Champions leaves
for (const mode of ['practice', 'auto-a', 'auto-b', 'pod']) T('Champions ' + mode + ': behold exiles the cheapest Elf (the one in hand first), it returns when Champions leaves', () => {
  const gs = mode === 'pod' ? pod() : (() => { const t = duel(); return mode === 'auto-b' ? [t.b, t.a] : [t.a, t.b]; })(); const g = mode === 'practice' ? X.bare(5) : gs[0], lab = `Champions [${mode}]`;
  lands(g, 4, 'Forest'); const bf = putOn(g, 'Llanowar Elves'); hand(g, 'Elvish Mystic'); const i = hand(g, 'Champions of the Perfect'); G.castCard(g, i);
  const ch = g.battlefield.find(p => p.card.name === 'Champions of the Perfect');
  check(lab + ': cast; the Elf CARD in hand is exiled, the Elf you control stays', !!ch && inEx(g, 'Elvish Mystic') && g.battlefield.includes(bf) && !inHand(g, 'Elvish Mystic'), names(g) + ' ' + exiledNames(g));
  check(lab + ': four Forests tapped (the cost is {3}{G})', tappedLands(g) === 4, tappedLands(g));
  leave(g, ch); check(lab + ': when Champions leaves, the exiled card returns to its owners hand', inHand(g, 'Elvish Mystic') && !inEx(g, 'Elvish Mystic'), 'hand ' + g.hand.map(x => x.card.name) + ' ex ' + exiledNames(g));
  if (mode === 'pod') for (const seat of [1, 2, 3]) { const h = pod(), s = h[seat]; lands(s, 4, 'Forest'); putOn(s, 'Llanowar Elves'); const j = hand(s, 'Champions of the Perfect'); G.castCard(s, j); check(lab + ` seat ${seat}: Champions enters, the Elf is exiled`, on(s, 'Champions of the Perfect') && inEx(s, 'Llanowar Elves') && !on(s, 'Llanowar Elves'), names(s)); }
});
T('Champions: no Elf to behold: it is not cast (no mana spent); an Elf you control pays when none is in hand', () => {
  const t = duel(); lands(t.a, 4, 'Forest'); const i = hand(t.a, 'Champions of the Perfect'); const r = G.castCard(t.a, i);
  check('no Elf anywhere: Champions stays in hand, nothing tapped', !r && inHand(t.a, 'Champions of the Perfect') && tappedLands(t.a) === 0, names(t.a));
  const u = duel(); lands(u.a, 4, 'Forest'); const e = putOn(u.a, 'Llanowar Elves'); G.castCard(u.a, hand(u.a, 'Champions of the Perfect'));
  check('only a battlefield Elf: it is exiled (leaves the battlefield) and Champions enters', on(u.a, 'Champions of the Perfect') && !u.a.battlefield.includes(e) && inEx(u.a, 'Llanowar Elves'), names(u.a));
  const ch = u.a.battlefield.find(p => p.card.name === 'Champions of the Perfect'); leave(u.a, ch); check('it returns to HAND (not the battlefield)', inHand(u.a, 'Llanowar Elves') && !on(u.a, 'Llanowar Elves'), names(u.a) + ' ' + u.a.hand.map(x => x.card.name));
});
T('Champions: whenever you cast a creature spell, draw a card (the line still works)', () => {
  const t = duel(); lands(t.a, 5, 'Forest'); putOn(t.a, 'Llanowar Elves'); G.castCard(t.a, hand(t.a, 'Champions of the Perfect')); const h = t.a.hand.length; X.cast(t.a, 'Memnite', true);
  check('casting Memnite draws a card', t.a.hand.length === h + 1, h + ' -> ' + t.a.hand.length);
});
T('Champions seated: a sheet lists every Elf (hand and battlefield), Cancel changes nothing, the person\'s pick is exiled', () => {
  const t = duel(); lands(t.a, 4, 'Forest'); putOn(t.a, 'Llanowar Elves'); hand(t.a, 'Elvish Mystic'); const i = hand(t.a, 'Champions of the Perfect'); const before = snap([t.a, t.b]);
  const c = seated([t.a, t.b], 0, castFrom('hand', i.iid), q => q.cancel ? 'cancel' : 'auto'); check('Cancel: nothing changes', c.cancelled && snap([t.a, t.b]) === before, c.qs.map(q => q.kind).join());
  const u = duel(); lands(u.a, 4, 'Forest'); putOn(u.a, 'Llanowar Elves'); hand(u.a, 'Elvish Mystic'); const j = hand(u.a, 'Champions of the Perfect');
  const s = seated([u.a, u.b], 0, castFrom('hand', j.iid), q => q.kind === 'sacrifice' ? Math.max(0, optN(q).indexOf('Llanowar Elves')) : 'auto'); const q = s.qs.find(x => x.kind === 'sacrifice');
  check('the sheet lists both Elves and nothing else', !!q && optN(q).length === 2 && optN(q).includes('Llanowar Elves') && optN(q).includes('Elvish Mystic'), q ? optN(q) : s.qs.map(x => x.kind));
  check('the person\'s pick (the Elf you control) is exiled, the card in hand stays', on(u.a, 'Champions of the Perfect') && inEx(u.a, 'Llanowar Elves') && inHand(u.a, 'Elvish Mystic') && legal(s.qs), names(u.a) + ' ' + exiledNames(u.a));
  const v = duel(); lands(v.a, 4, 'Forest'); putOn(v.a, 'Llanowar Elves'); const k = hand(v.a, 'Champions of the Perfect'); const s2 = seated([v.a, v.b], 0, castFrom('hand', k.iid));
  check('one Elf only: no sheet (nothing to choose), it is exiled', !s2.qs.some(x => x.kind === 'sacrifice') && inEx(v.a, 'Llanowar Elves') && on(v.a, 'Champions of the Perfect'), s2.qs.map(x => x.kind).join());
});
T('Champions Goldfish: the card in a deck does not crash a simulation', () => {
  let ok = true, why = ''; try { for (let s = 1; s <= 4; s++) G.simulate(X.deck, O, s); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 3).join(' | '); } check('G.simulate x4 with Champions/Greatest Show/New Blood/Gorex in the deck: no error', ok, why);
});

// ================================================================ Greatest Show in the Multiverse: five cards from outside the game (this engine has none)
for (const mode of ['practice', 'auto', 'pod']) T('Greatest Show ' + mode + ': cannot be cast (nothing outside the game to exile); forced it enters with no card to choose', () => {
  const gs = mode === 'pod' ? pod() : (() => { const t = duel(); return [t.a, t.b]; })(); const g = mode === 'practice' ? X.bare(5) : gs[0], lab = `Greatest Show [${mode}]`;
  lands(g, 9, 'Island'); const i = hand(g, 'Greatest Show in the Multiverse'); const r = G.castCard(g, i);
  check(lab + ': stays in hand, no mana spent', !r && inHand(g, 'Greatest Show in the Multiverse') && tappedLands(g) === 0, names(g));
  const ev = G.castCard(g, i, true) || []; check(lab + ': a forced cast (the cost is skipped) enters it with no exiled cards; chapter I does nothing and does not crash', on(g, 'Greatest Show in the Multiverse') && g.exile.length === 0, names(g));
});
T('Greatest Show seated: a person gets no question and the card is not cast; Remote has nothing to ask', () => {
  const t = duel(); lands(t.a, 9, 'Island'); const i = hand(t.a, 'Greatest Show in the Multiverse'); const before = snap([t.a, t.b]);
  const s = seated([t.a, t.b], 0, castFrom('hand', i.iid)); check('no sheet; still in hand, nothing tapped or exiled', !s.qs.some(q => q.kind !== 'resolve') && inHand(t.a, 'Greatest Show in the Multiverse') && tappedLands(t.a) === 0 && t.a.exile.length === 0, s.qs.map(q => q.kind).join());
});

// ================================================================ New Blood: tap an untapped Vampire; gain control of target creature; its creature type becomes Vampire
for (const mode of ['practice', 'auto-a', 'auto-b', 'pod']) T('New Blood ' + mode + ': steals the creature and it becomes a Vampire (the old type is gone)', () => {
  const gs = mode === 'pod' ? pod() : (() => { const t = duel(); return mode === 'auto-b' ? [t.b, t.a] : [t.a, t.b]; })(); const g = mode === 'practice' ? X.bare(5) : gs[0], foe = mode === 'practice' ? null : gs[1], lab = `New Blood [${mode}]`;
  lands(g, 4, 'Swamp'); putOn(g, 'Vampire Nighthawk'); const tgt = foe ? putOn(foe, 'Serra Angel') : null; hand(g, 'New Blood'); const i = g.hand[g.hand.length - 1]; G.castCard(g, i);
  if (!foe) { check(lab + ': no opponent: it resolves without error (the Nighthawk is tapped)', g.battlefield.some(p => p.card.name === 'Vampire Nighthawk' && p.tapped), names(g)); return; }
  const st = g.battlefield.find(p => p.card.name === 'Serra Angel');
  check(lab + ': Serra Angel is stolen', !!st && !foe.battlefield.includes(tgt), names(g));
  check(lab + ': its type Angel became Vampire', !!st && sub(g, st).includes('Vampire') && !sub(g, st).includes('Angel'), st ? sub(g, st) : '-');
  check(lab + ': a Vampire was tapped for the cost', g.battlefield.some(p => p.card.name === 'Vampire Nighthawk' && p.tapped), names(g));
  if (mode === 'pod') for (const seat of [1, 2, 3]) { const h = pod(), me = h[0], o = h[seat]; me.opp = o; lands(me, 4, 'Swamp'); putOn(me, 'Vampire Nighthawk'); putOn(o, 'Llanowar Elves'); G.castCard(me, hand(me, 'New Blood')); const e = me.battlefield.find(p => p.card.name === 'Llanowar Elves'); check(lab + ` seat ${seat}: Llanowar Elves taken from that opponent, Elf becomes Vampire (Druid stays)`, !!e && !o.battlefield.some(p => p.card.name === 'Llanowar Elves') && sub(me, e).includes('Vampire') && sub(me, e).includes('Druid') && !sub(me, e).includes('Elf'), e ? sub(me, e) : names(me)); }
});
T('New Blood seated: with two creature types a sheet asks which one becomes Vampire; one type: no sheet; Cancel changes nothing', () => {
  const t = duel(); lands(t.a, 4, 'Swamp'); putOn(t.a, 'Vampire Nighthawk'); putOn(t.a, 'Gifted Aetherborn'); putOn(t.b, 'Llanowar Elves'); const i = hand(t.a, 'New Blood'); const before = snap([t.a, t.b]);
  const c = seated([t.a, t.b], 0, castFrom('hand', i.iid), q => q.cancel ? 'cancel' : 'auto'); check('Cancel: nothing changes', c.cancelled && snap([t.a, t.b]) === before, c.qs.map(q => q.kind).join());
  const u = duel(); lands(u.a, 4, 'Swamp'); putOn(u.a, 'Vampire Nighthawk'); putOn(u.b, 'Llanowar Elves'); const j = hand(u.a, 'New Blood');
  const s = seated([u.a, u.b], 0, castFrom('hand', j.iid), q => q.kind === 'mode' ? Math.max(0, optN(q).indexOf('Druid')) : 'auto'); const mq = s.qs.find(q => q.kind === 'mode');
  const st = u.a.battlefield.find(p => p.card.name === 'Llanowar Elves');
  check('the sheet lists Elf and Druid (not Vampire)', !!mq && optN(mq).join() === 'Elf,Druid' || (!!mq && optN(mq).length === 2), mq ? optN(mq) : s.qs.map(q => q.kind));
  check('the person\'s pick: Druid becomes Vampire, Elf stays', !!st && sub(u.a, st).includes('Vampire') && sub(u.a, st).includes('Elf') && !sub(u.a, st).includes('Druid') && legal(s.qs), st ? sub(u.a, st) : '-');
  const v = duel(); lands(v.a, 4, 'Swamp'); putOn(v.a, 'Vampire Nighthawk'); putOn(v.b, 'Serra Angel'); const k = hand(v.a, 'New Blood'); const s2 = seated([v.a, v.b], 0, castFrom('hand', k.iid));
  check('one type (Angel): no type sheet, it becomes Vampire', !s2.qs.some(q => q.kind === 'mode') && v.a.battlefield.some(p => p.card.name === 'Serra Angel' && sub(v.a, p).includes('Vampire')), s2.qs.map(q => q.kind).join());
});
T('New Blood: a Vampire anthem-type filter sees the stolen creature as a Vampire (matchesPerm)', () => {
  const t = duel(); lands(t.a, 4, 'Swamp'); putOn(t.a, 'Vampire Nighthawk'); putOn(t.b, 'Llanowar Elves'); G.castCard(t.a, hand(t.a, 'New Blood')); const e = t.a.battlefield.find(p => p.card.name === 'Llanowar Elves');
  check('matchesPerm(vampire) true, matchesPerm(elf) false', !!e && G.matchesPerm(t.a, e, 'vampire') && !G.matchesPerm(t.a, e, 'elf'), '');
});

// ================================================================ Gorex, the Tombshell: the autopilot exiles only as many as the mana is short
T('Gorex auto: over lands 0-10 and graveyards 0-6 the autopilot exiles exactly the shortfall (rounded up, {2} each) and casts only when it can pay', () => {
  let bad = 0, first = '';
  for (let land = 0; land <= 10; land++) for (let n = 0; n <= 6; n++) {
    const t = duel(); lands(t.a, land, 'Swamp'); for (let k = 0; k < n; k++) gy(t.a, 'Memnite'); const gi = hand(t.a, 'Gorex, the Tombshell'); G.castCard(t.a, gi);
    const cast = on(t.a, 'Gorex, the Tombshell'), ex = t.a.exile.length, need = Math.max(0, Math.ceil((8 - land) / 2)), feasible = land >= 2 && need <= n && 8 - 2 * need <= land, want = feasible ? need : 0;
    if (cast !== feasible || (cast && ex !== want)) { bad++; first = first || `lands ${land} gy ${n} cast ${cast} exiled ${ex} want ${want}`; }
  }
  check('no mismatch in 77 boards', bad === 0, first);
});
T('Gorex the opponent controlling it (seat B) and in a pod (every seat): the same shortfall rule', () => {
  const t = duel(); lands(t.b, 7, 'Swamp'); for (let k = 0; k < 4; k++) gy(t.b, 'Memnite'); G.castCard(t.b, hand(t.b, 'Gorex, the Tombshell'));
  check('seat B: 7 Swamps, one Memnite exiled (cost 8, short 1 -> 1 card)', on(t.b, 'Gorex, the Tombshell') && t.b.exile.length === 1, t.b.exile.length);
  for (const seat of [0, 1, 2, 3]) { const gs = pod(), s = gs[seat]; lands(s, 6, 'Swamp'); for (let k = 0; k < 4; k++) gy(s, 'Memnite'); G.castCard(s, hand(s, 'Gorex, the Tombshell')); check(`Pod seat ${seat}: 6 Swamps, exactly 1 exiled (cost 6)`, on(s, 'Gorex, the Tombshell') && s.exile.length === 1, s.exile.length); }
});

async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pk = answer(q); give(q.seat, { sig: q.sig, pick: pk }); return pk; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  const mkDuel = f => () => { const t = duel(); f(t); return { gs: [t.a, t.b] }; };
  const runA = (zone, n) => gs => { const g = gs[0], i = g[zone].find(x => x.card.name === n); G.castCard(g, i); };
  const ans = (o) => q => o[q.kind] !== undefined ? (typeof o[q.kind] === 'function' ? o[q.kind](q) : o[q.kind]) : 'auto';
  const cases = [
    ['Champions of the Perfect (the behold sheet)', mkDuel(t => { lands(t.a, 4, 'Forest'); putOn(t.a, 'Llanowar Elves'); hand(t.a, 'Elvish Mystic'); hand(t.a, 'Champions of the Perfect'); }), runA('hand', 'Champions of the Perfect'), g => g[0].battlefield.some(p => p.card.name === 'Champions of the Perfect') && g[0].exile.some(i => i.card.name === 'Llanowar Elves') && g[0].hand.some(i => i.card.name === 'Elvish Mystic'), ans({ sacrifice: q => Math.max(0, optN(q).indexOf('Llanowar Elves')) })],
    ['New Blood (the creature-type sheet)', mkDuel(t => { lands(t.a, 4, 'Swamp'); putOn(t.a, 'Vampire Nighthawk'); putOn(t.b, 'Llanowar Elves'); hand(t.a, 'New Blood'); }), runA('hand', 'New Blood'), g => g[0].battlefield.some(p => p.card.name === 'Llanowar Elves' && sub(g[0], p).includes('Vampire') && sub(g[0], p).includes('Elf') && !sub(g[0], p).includes('Druid')), ans({ mode: q => Math.max(0, optN(q).indexOf('Druid')) })],
    ['Greatest Show in the Multiverse (no question: it cannot be cast)', mkDuel(t => { lands(t.a, 9, 'Island'); hand(t.a, 'Greatest Show in the Multiverse'); }), runA('hand', 'Greatest Show in the Multiverse'), g => g[0].hand.some(i => i.card.name === 'Greatest Show in the Multiverse') && !g[0].battlefield.some(p => p.card.name === 'Greatest Show in the Multiverse'), ans({})],
  ];
  for (const [n, build, run, ok, answer] of cases) {
    try { const r = await remote(build, run, answer), g = r.devs[0].gs;
      check(n + ' Remote: both devices identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result is as expected on both devices', ok(g) && ok(r.devs[1].gs) && r.log.filter(l => !/:(counter|resolve)$/.test(l)).every(l => l.startsWith('0:')), g.map(g1 => names(g1)).join(' // ') + ' ' + r.log.join(' '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
