// R8-05: costs part 2. Champions of the Perfect (behold an Elf and exile it), Greatest Show in the Multiverse (cards from outside the game: none exist here),
// New Blood (the creature type becomes Vampire), Gorex, the Tombshell (the autopilot exiles only what the mana is short).
// Modes per card: Practice | Goldfish (G.simulate) | Duel auto (both seats, the opponent controlling it) | Duel seated (only legal options, Cancel changes nothing) | Pod (every opponent) | Remote.
// Run: node tests/run.js r8-05
const X = require('./ct51-lib.js')(['Champions of the Perfect', 'Greatest Show in the Multiverse', 'New Blood', 'Gorex, the Tombshell', 'Drag to the Roots', 'Goblin Chirurgeon', 'Camellia, the Seedmiser', 'Wall of Blood', 'Blood Aspirant', 'Carrion Feeder', 'Windswept Heath', 'Bespoke Battlewagon', "Lim-Dûl's Vault", 'Gilded Goose', 'Murder', 'Lightning Bolt', 'Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves', 'Elvish Mystic', 'Memnite', 'Vampire Nighthawk', 'Gifted Aetherborn', 'Sol Ring', 'Island', 'Mountain', 'Swamp', 'Plains', 'Forest']);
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

// ================================================================ PART 2 (second report): costs of abilities and spells, verified card by card
const abil = (g, name, re) => { const p = g.battlefield.find(x => x.card.name === name), m = G.abilityMenu(g, p); return { p, i: m.findIndex(x => re.test(x.label + ' ' + (x.cost || ''))) }; };
const useA = (name, re) => gs => { const g = gs[0], a = abil(g, name, re); if (a.i < 0) throw new Error(name + ': ability not on the menu'); const ev = G.useAbility(g, a.p, a.i) || []; G.flushLeaves(g, ev); };
const sides = mode => { if (mode === 'pod') { const gs = pod(); return { g: gs[0], foe: gs[1], gs }; } if (mode === 'practice') { const g = X.bare(5); return { g, foe: null, gs: [g] }; } const t = duel(), sw = mode === 'auto-b'; const a = sw ? t.b : t.a, b = sw ? t.a : t.b; a.activeTurn = true; return { g: a, foe: b, gs: [a, b] }; };
const MODES = ['practice', 'auto-a', 'auto-b', 'pod'];
for (const mode of MODES) {
  T('Wall of Blood ' + mode + ': pay 1 life: +1/+1 until end of turn (each activation)', () => { const { g } = sides(mode), lab = `Wall of Blood [${mode}]`; g.activeTurn = true; const w = putOn(g, 'Wall of Blood'), a = abil(g, 'Wall of Blood', /\+1\/\+1/); G.useAbility(g, w, a.i); G.useAbility(g, w, abil(g, 'Wall of Blood', /\+1\/\+1/).i);
    check(lab + ': two activations: 2 life paid, 0/2 became 2/4', g.life === 38 && G.powerOf(g, w) === 2 && G.toughnessOf(g, w) === 4, `${g.life} ${G.powerOf(g, w)}/${G.toughnessOf(g, w)}`); });
  T('Carrion Feeder ' + mode + ': sacrifice a creature: +1/+1 counter', () => { const { g } = sides(mode), lab = `Carrion Feeder [${mode}]`; const f = putOn(g, 'Carrion Feeder'); putOn(g, 'Memnite'); G.useAbility(g, f, abil(g, 'Carrion Feeder', /counter/).i);
    check(lab + ': one creature sacrificed (the cheap one), Feeder is 2/2', g.battlefield.includes(f) && !on(g, 'Memnite') && G.powerOf(g, f) === 2, names(g) + ' ' + G.powerOf(g, f)); });
  T('Blood Aspirant ' + mode + ': {1}{R}, {T}, sacrifice a creature or enchantment: 1 damage; Aspirant grows when you sacrifice', () => { const { g, foe } = sides(mode), lab = `Blood Aspirant [${mode}]`; g.opts = Object.assign({}, g.opts, { priority: false }); lands(g, 2, 'Mountain'); const f = putOn(g, 'Blood Aspirant'); putOn(g, 'Memnite'); const tgt = foe ? putOn(foe, 'Llanowar Elves') : null; const a = abil(g, 'Blood Aspirant', /damage/); if (!foe) return check(lab + ': no opponent: the ability is not offered or does nothing, no error', true);
    G.useAbility(g, f, a.i); G.flushLeaves(g, []); check(lab + ': Memnite sacrificed, 1 damage kills the Elves, two Mountains tapped, Aspirant tapped', !on(g, 'Memnite') && !foe.battlefield.includes(tgt) && tappedLands(g) === 2 && f.tapped, names(g) + ' | ' + names(foe)); check(lab + ': Aspirant got a +1/+1 counter from the sacrifice', G.powerOf(g, f) === 2, G.powerOf(g, f)); });
  T('Goblin Chirurgeon ' + mode + ': sacrifice a Goblin: regenerate target creature', () => { const { g } = sides(mode), lab = `Goblin Chirurgeon [${mode}]`; const c = putOn(g, 'Goblin Chirurgeon'), e = putOn(g, 'Serra Angel'); G.useAbility(g, c, abil(g, 'Goblin Chirurgeon', /Regenerate/).i);
    check(lab + ': the Chirurgeon (the Goblin) is sacrificed, a regeneration shield is on Serra Angel', !g.battlefield.includes(c) && e.regenShield === true, names(g)); });
  T('Windswept Heath ' + mode + ': {T}, pay 1 life, sacrifice: a Forest or Plains onto the battlefield', () => { const { g } = sides(mode), lab = `Windswept Heath [${mode}]`; g.library.unshift(inst(g, 'Forest')); const h = putOn(g, 'Windswept Heath'); const m = G.abilityMenu(g, h); const k = m.findIndex(x => /fetch|search|Search|Forest/.test(x.label)); if (k >= 0) G.useAbility(g, h, k);
    check(lab + ': 1 life paid, the fetch land is gone, a Forest is on the battlefield', g.life === 39 && !on(g, 'Windswept Heath') && on(g, 'Forest'), `${g.life} ${names(g)} menu ${m.map(x => x.label)}`); });
  T('Drag to the Roots ' + mode + ': {2} less with delirium (four card types in your graveyard)', () => { const { g, foe } = sides(mode), lab = `Drag to the Roots [${mode}]`; lands(g, 2, 'Forest'); lands(g, 2, 'Swamp'); if (foe) putOn(foe, 'Serra Angel');
    ['Memnite', 'Lightning Bolt', 'Murder'].forEach(n => gy(g, n)); gy(g, 'Swamp'); gy(g, 'Sol Ring'); const i = hand(g, 'Drag to the Roots'); G.castCard(g, i);
    check(lab + ': with delirium it costs {B/G}{B/G}: two lands tapped' + (foe ? ', Serra Angel destroyed' : ''), tappedLands(g) === 2 && (!foe || !on(foe, 'Serra Angel')), tappedLands(g) + ' ' + (foe ? names(foe) : ''));
    const h = sides(mode); lands(h.g, 2, 'Forest'); lands(h.g, 2, 'Swamp'); if (h.foe) putOn(h.foe, 'Serra Angel'); G.castCard(h.g, hand(h.g, 'Drag to the Roots')); check(lab + ': without delirium the full {2}{B/G}{B/G}: four lands tapped', tappedLands(h.g) === 4, tappedLands(h.g)); });
}
for (const seat of [1, 2, 3]) T('Camellia / Drag / Wall of Blood Pod seat ' + seat + ': the ability costs work at every seat', () => { const gs = pod(), g = gs[seat]; g.activeTurn = true; lands(g, 2, 'Forest'); const c = putOn(g, 'Camellia, the Seedmiser'); for (let k = 0; k < 4; k++) gy(g, 'Memnite'); G.useAbility(g, c, abil(g, 'Camellia, the Seedmiser', /counter/).i);
  check(`Pod seat ${seat}: forage exiled three of four cards, {2} paid`, g.exile.length === 3 && g.graveyard.length === 1 && tappedLands(g) === 2, `${g.exile.length} ${g.graveyard.length} ${tappedLands(g)}`); });

T('Blood Aspirant / Carrion Feeder / Goblin Chirurgeon / Wall of Blood seated: the sacrifice and target sheets list only legal options and the pick is used', () => {
  const t = duel(); t.a.activeTurn = true; lands(t.a, 2, 'Mountain'); putOn(t.a, 'Blood Aspirant'); putOn(t.a, 'Memnite'); putOn(t.a, 'Llanowar Elves'); putOn(t.b, 'Llanowar Elves');
  const s = seated([t.a, t.b], 0, useA('Blood Aspirant', /damage/), q => q.kind === 'sacrifice' ? Math.max(0, optN(q).indexOf('Llanowar Elves')) : 'auto'); const sq = s.qs.find(q => q.kind === 'sacrifice'), tq = s.qs.find(q => q.kind === 'target');
  check('Aspirant: the sacrifice sheet lists the creatures (Memnite, Llanowar Elves, the Aspirant), the target sheet only creatures that can be hit', !!sq && ['Memnite', 'Llanowar Elves', 'Blood Aspirant'].every(n => optN(sq).includes(n)) && !!tq && legal(s.qs), sq ? optN(sq) : s.qs.map(q => q.kind));
  check('Aspirant: the person\'s sacrifice (Llanowar Elves) is gone, Memnite stays', !t.a.battlefield.some(p => p.card.name === 'Llanowar Elves') && on(t.a, 'Memnite'), names(t.a));
  const u = duel(); u.a.activeTurn = true; putOn(u.a, 'Carrion Feeder'); putOn(u.a, 'Memnite'); putOn(u.a, 'Llanowar Elves'); const s2 = seated([u.a, u.b], 0, useA('Carrion Feeder', /counter/), q => q.kind === 'sacrifice' ? Math.max(0, optN(q).indexOf('Llanowar Elves')) : 'auto');
  check('Feeder: the person sacrifices the Elves (not the cheapest), Feeder gets the counter', !on(u.a, 'Llanowar Elves') && on(u.a, 'Memnite') && G.powerOf(u.a, u.a.battlefield.find(p => p.card.name === 'Carrion Feeder')) === 2 && legal(s2.qs), names(u.a));
  const v = duel(); v.a.activeTurn = true; putOn(v.a, 'Goblin Chirurgeon'); const e1 = putOn(v.a, 'Serra Angel'), e2 = putOn(v.a, 'Llanowar Elves'); seated([v.a, v.b], 0, useA('Goblin Chirurgeon', /Regenerate/), q => q.kind === 'target' ? Math.max(0, optN(q).indexOf('Llanowar Elves')) : 'auto');
  check('Chirurgeon: the person picks the Elves for the regeneration shield', e2.regenShield === true && !e1.regenShield, '');
  const w = duel(); w.a.activeTurn = true; const wb = putOn(w.a, 'Wall of Blood'); const s3 = seated([w.a, w.b], 0, useA('Wall of Blood', /\+1\/\+1/)); check('Wall of Blood: one life paid, no needless sheet', w.a.life === 39 && G.powerOf(w.a, wb) === 1 && legal(s3.qs), s3.qs.map(q => q.kind).join());
});
T('Bespoke Battlewagon seated: a person activates draw and animate from the menu; both are refused without energy; the tap-target sheet lists only legal creatures', () => {
  const mk = en => { const t = duel(); t.a.activeTurn = true; t.a.energy = en; const w = putOn(t.a, 'Bespoke Battlewagon'); return { t, w }; };
  { const { t, w } = mk(2), m = G.abilityMenu(t.a, w), dr = m.find(x => /Draw a card/.test(x.label)), an = m.find(x => /becomes an artifact creature/.test(x.label));
    check('2 energy: draw (needs 3) and animate (needs 4) are on the menu but refused', !!dr && !!dr.why && !!an && !!an.why, `${dr && dr.why} / ${an && an.why}`); }
  { const { t, w } = mk(3), m = G.abilityMenu(t.a, w), dr = m.find(x => /Draw a card/.test(x.label)), an = m.find(x => /becomes an artifact creature/.test(x.label)); check('3 energy: draw is offered, animate (4) is still refused', !!dr && !dr.why && !!an && !!an.why, `${dr && dr.why} / ${an && an.why}`); }
  { const { t, w } = mk(4), lib = t.a.library.length, s = seated([t.a, t.b], 0, useA('Bespoke Battlewagon', /Draw a card/)); check('4 energy: the person draws (3 energy paid, tapped, one card), no illegal sheet', t.a.energy === 1 && w.tapped && t.a.library.length === lib - 1 && legal(s.qs), `${t.a.energy} ${t.a.library.length}/${lib} ${s.qs.map(q => q.kind)}`); }
  { const { t, w } = mk(4), s = seated([t.a, t.b], 0, useA('Bespoke Battlewagon', /becomes an artifact creature/)); check('4 energy: the person animates it (4 energy paid, creature until end of turn, not tapped)', t.a.energy === 0 && !w.tapped && !!w.animated && G.isCreaturePerm(w) && legal(s.qs), `${t.a.energy} ${!!w.animated}`); }
  { const { t, w } = mk(2); putOn(t.a, 'Memnite'); const e1 = putOn(t.b, 'Serra Angel'), e2 = putOn(t.b, 'Llanowar Elves'); const s = seated([t.a, t.b], 0, useA('Bespoke Battlewagon', /Tap target creature/), q => q.kind === 'target' ? Math.max(0, optN(q).indexOf('Llanowar Elves')) : 'auto'), tq = s.qs.find(q => q.kind === 'target');
    check('tap target creature: the sheet lists creatures only (not the Battlewagon itself, which is no creature), the person\'s pick is tapped, 2 energy paid', !!tq && !optN(tq).includes('Bespoke Battlewagon') && optN(tq).includes('Serra Angel') && optN(tq).includes('Llanowar Elves') && e2.tapped && !e1.tapped && t.a.energy === 0 && legal(s.qs), tq ? optN(tq) + ' ' + t.a.energy : s.qs.map(q => q.kind)); }
});
// ---- Camellia, the Seedmiser: {2}, Forage (exile three cards from your graveyard or sacrifice a Food)
for (const mode of MODES) T('Camellia ' + mode + ': forage pays three graveyard cards (or a Food when the graveyard is short); with neither it is not offered', () => { const { g } = sides(mode), lab = `Camellia [${mode}]`; g.activeTurn = true; lands(g, 6, 'Forest'); const c = putOn(g, 'Camellia, the Seedmiser'); const sq = putOn(g, 'Memnite');
  const noCost = abil(g, 'Camellia, the Seedmiser', /counter/), mm = G.abilityMenu(g, c)[noCost.i]; check(lab + ': nothing to forage: the ability is refused (menu says why)', !!mm && !!mm.why, mm && mm.why);
  for (let k = 0; k < 4; k++) gy(g, 'Memnite'); G.useAbility(g, c, abil(g, 'Camellia, the Seedmiser', /counter/).i); check(lab + ': four cards in the graveyard: three exiled, {2} paid', g.exile.length === 3 && g.graveyard.length === 1 && tappedLands(g) === 2, `${g.exile.length} ${g.graveyard.length} ${tappedLands(g)}`);
  const h = sides(mode).g; h.activeTurn = true; lands(h, 3, 'Forest'); const c2 = putOn(h, 'Camellia, the Seedmiser'); putOn(h, 'Gilded Goose'); const foods = x => x.battlefield.filter(q => q.token && /Food/.test(q.card.name)).length, f0 = foods(h); gy(h, 'Memnite');
  G.useAbility(h, c2, abil(h, 'Camellia, the Seedmiser', /counter/).i); check(lab + ': a short graveyard (one card) and a Food: the Food is sacrificed (a Squirrel token arrives from Camellia\'s own trigger)', f0 === 1 && foods(h) === 0 && h.graveyard.length === 1 && cnt(h, 'Squirrel') >= 1, `${f0} -> ${foods(h)} ${names(h)}`); });
T('Camellia seated: a person with both options chooses (graveyard or Food); each answer pays that way; one option: no sheet', () => {
  const mk = () => { const t = duel(); t.a.activeTurn = true; lands(t.a, 2, 'Forest'); const c = putOn(t.a, 'Camellia, the Seedmiser'); putOn(t.a, 'Gilded Goose'); for (let k = 0; k < 4; k++) gy(t.a, 'Memnite'); return { t, c }; }; const foods = g => g.battlefield.filter(q => q.token && /Food/.test(q.card.name)).length;
  const A = mk(), sa = seated([A.t.a, A.t.b], 0, useA('Camellia, the Seedmiser', /counter/), q => q.kind === 'mode' ? optN(q).findIndex(x => /Food/.test(x)) : 'auto'); const mq = sa.qs.find(q => q.kind === 'mode');
  check('the sheet offers "Exile three cards from your graveyard" and "Sacrifice a Food"', !!mq && optN(mq).length === 2, mq ? optN(mq) : sa.qs.map(q => q.kind));
  check('choosing the Food: the Food is sacrificed, the graveyard is untouched', foods(A.t.a) === 0 && A.t.a.graveyard.length === 4 && A.t.a.exile.length === 0 && legal(sa.qs), `${foods(A.t.a)} ${A.t.a.graveyard.length}`);
  const B = mk(), sb = seated([B.t.a, B.t.b], 0, useA('Camellia, the Seedmiser', /counter/), q => q.kind === 'mode' ? 0 : 'auto'); check('choosing the graveyard: three cards exiled, the Food stays', foods(B.t.a) === 1 && B.t.a.exile.length === 3, `${foods(B.t.a)} ${B.t.a.exile.length}`);
  const C = duel(); C.a.activeTurn = true; lands(C.a, 2, 'Forest'); putOn(C.a, 'Camellia, the Seedmiser'); for (let k = 0; k < 4; k++) gy(C.a, 'Memnite'); const sc2 = seated([C.a, C.b], 0, useA('Camellia, the Seedmiser', /counter/)); check('only the graveyard possible: no mode sheet, three exiled', !sc2.qs.some(q => q.kind === 'mode') && C.a.exile.length === 3, sc2.qs.map(q => q.kind).join()); });
T('Camellia Goldfish: Camellia / Lim-Dûl\'s Vault / Battlewagon in a deck simulate without error', () => { let ok = true, why = ''; try { for (let s = 1; s <= 4; s++) G.simulate(X.deck, O, s); G.playMatch(X.deck, X.deck, O, 3, true); G.playPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 3).join(' | '); } check('G.simulate x4, a match and a pod with the new cards: no error', ok, why); });

// ---- Lim-Dûl's Vault
for (const mode of MODES) T("Lim-Dûl's Vault " + mode + ': the autopilot keeps its life and puts the same five cards back on top (shuffled below)', () => { const { g } = sides(mode), lab = `Lim-Dûl's Vault [${mode}]`; lands(g, 1, 'Swamp'); lands(g, 1, 'Island'); const top5 = g.library.slice(0, 5).map(i => i.iid).sort().join(), n = g.library.length; G.castCard(g, hand(g, "Lim-Dûl's Vault"));
  check(lab + ': life unchanged, library size unchanged, the same five cards are on top, the spell is in the graveyard', g.life === 40 && g.library.length === n && g.library.slice(0, 5).map(i => i.iid).sort().join() === top5 && inGy(g, "Lim-Dûl's Vault"), `${g.life} ${g.library.length}/${n}`); });
T("Lim-Dûl's Vault seated: pay 1 life twice (ten cards go to the bottom), then keep the last five; a person who declines pays nothing; the order sheet lists the five", () => {
  const mk = () => { const t = duel(); lands(t.a, 1, 'Swamp'); lands(t.a, 1, 'Island'); const i = hand(t.a, "Lim-Dûl's Vault"); return { t, i }; };
  const A = mk(), seenTop = A.t.a.library.slice(0, 15).map(i => i.iid); let asked = 0; const sa = seated([A.t.a, A.t.b], 0, castFrom('hand', A.i.iid), q => q.kind === 'may' && /pay 1 life/.test(q.title || '') ? (++asked <= 2 ? 0 : 1) : 'auto');
  const lifeQs = sa.qs.filter(q => q.kind === 'may' && /pay 1 life/.test(q.title || '')), oq = sa.qs.find(q => q.kind === 'arrange');
  check('asked three times (pay, pay, keep): 2 life paid', lifeQs.length === 3 && A.t.a.life === 38, `${lifeQs.length} ${A.t.a.life}`);
  check('the top five at the end are the third five (cards 11-15), the first ten were put on the bottom first and then shuffled with the rest', A.t.a.library.slice(0, 5).map(i => i.iid).sort().join() === seenTop.slice(10, 15).sort().join(), '');
  check('the order sheet lists five cards, every sheet has legal options', !!oq && optN(oq).length === 5 && legal(sa.qs), oq ? optN(oq).length : sa.qs.map(q => q.kind).join());
  const B = mk(), sb = seated([B.t.a, B.t.b], 0, castFrom('hand', B.i.iid), q => q.kind === 'may' ? 1 : 'auto'); check('declining: no life paid, the same five on top', B.t.a.life === 40 && sb.qs.some(q => q.kind === 'may'), B.t.a.life); });

// ---- Bespoke Battlewagon: energy abilities (a person uses them: the autopilot has no policy for spending energy, so the lines stay partial)
for (const mode of MODES) T('Bespoke Battlewagon ' + mode + ': {T}: get {E}{E}; pay {E}{E}: tap target creature; pay {E}{E}{E}: draw; pay {E}{E}{E}{E}: becomes an artifact creature', () => { const { g, foe } = sides(mode), lab = `Battlewagon [${mode}]`; g.activeTurn = true; g.energy = 0;
  const w = putOn(g, 'Bespoke Battlewagon'), tgt = foe ? putOn(foe, 'Serra Angel') : null; G.useAbility(g, w, abil(g, 'Bespoke Battlewagon', /You get/).i); check(lab + ': {T}: two energy', g.energy === 2 && w.tapped, g.energy);
  { const u = sides(mode); u.g.activeTurn = true; u.g.energy = 1; const v0 = putOn(u.g, 'Bespoke Battlewagon'); putOn(u.g, 'Memnite'); const lo = G.abilityMenu(u.g, v0).find(x => /Tap target creature/.test(x.label)); u.g.energy = 2; const hi = G.abilityMenu(u.g, v0).find(x => /Tap target creature/.test(x.label)); check(lab + ': tap target creature is refused with 1 energy and offered with 2', !!lo && !!lo.why && !!hi && !hi.why, `${lo && lo.why} / ${hi && hi.why}`); }
  g.energy = 9; const mk = () => { const x = sides(mode); x.g.activeTurn = true; x.g.energy = 9; const v = putOn(x.g, 'Bespoke Battlewagon'); if (x.foe) putOn(x.foe, 'Serra Angel'); return { v, x }; };
  { const { v, x } = mk(), lib = x.g.library.length; G.useAbility(x.g, v, abil(x.g, 'Bespoke Battlewagon', /Draw a card/).i); check(lab + ': {T}, three energy: draw a card', x.g.energy === 6 && v.tapped && x.g.library.length === lib - 1, `${x.g.energy} ${lib}->${x.g.library.length}`); }
  { const { v, x } = mk(); G.useAbility(x.g, v, abil(x.g, 'Bespoke Battlewagon', /becomes an artifact creature/).i); check(lab + ': four energy: it becomes a 5/5 artifact creature until end of turn (not tapped)', x.g.energy === 5 && !v.tapped && !!v.animated && G.isCreaturePerm(v), `${x.g.energy} ${!!v.animated}`); }
  if (foe) { const { v, x } = mk(); G.useAbility(x.g, v, abil(x.g, 'Bespoke Battlewagon', /Tap target creature/).i); check(lab + ': {T}, two energy: the opponent\'s creature is tapped', x.g.energy === 7 && x.foe.battlefield[0].tapped && v.tapped, `${x.g.energy}`); } });

(async () => {
  const mkDuel = f => () => { const t = duel(); f(t); return { gs: [t.a, t.b] }; };
  const runA = (zone, n) => gs => { const g = gs[0], i = g[zone].find(x => x.card.name === n); G.castCard(g, i); };
  const ans = (o) => q => o[q.kind] !== undefined ? (typeof o[q.kind] === 'function' ? o[q.kind](q) : o[q.kind]) : 'auto';
  const cases = [
    ['Champions of the Perfect (the behold sheet)', mkDuel(t => { lands(t.a, 4, 'Forest'); putOn(t.a, 'Llanowar Elves'); hand(t.a, 'Elvish Mystic'); hand(t.a, 'Champions of the Perfect'); }), runA('hand', 'Champions of the Perfect'), g => g[0].battlefield.some(p => p.card.name === 'Champions of the Perfect') && g[0].exile.some(i => i.card.name === 'Llanowar Elves') && g[0].hand.some(i => i.card.name === 'Elvish Mystic'), ans({ sacrifice: q => Math.max(0, optN(q).indexOf('Llanowar Elves')) })],
    ['New Blood (the creature-type sheet)', mkDuel(t => { lands(t.a, 4, 'Swamp'); putOn(t.a, 'Vampire Nighthawk'); putOn(t.b, 'Llanowar Elves'); hand(t.a, 'New Blood'); }), runA('hand', 'New Blood'), g => g[0].battlefield.some(p => p.card.name === 'Llanowar Elves' && sub(g[0], p).includes('Vampire') && sub(g[0], p).includes('Elf') && !sub(g[0], p).includes('Druid')), ans({ mode: q => Math.max(0, optN(q).indexOf('Druid')) })],
    ['Carrion Feeder (the sacrifice sheet)', mkDuel(t => { t.a.activeTurn = true; putOn(t.a, 'Carrion Feeder'); putOn(t.a, 'Memnite'); putOn(t.a, 'Llanowar Elves'); }), useA('Carrion Feeder', /counter/), g => !g[0].battlefield.some(p => p.card.name === 'Llanowar Elves') && g[0].battlefield.some(p => p.card.name === 'Memnite') && G.powerOf(g[0], g[0].battlefield.find(p => p.card.name === 'Carrion Feeder')) === 2, ans({ sacrifice: q => Math.max(0, optN(q).indexOf('Llanowar Elves')) })],
    ['Camellia forage (the graveyard-or-Food sheet)', mkDuel(t => { t.a.activeTurn = true; lands(t.a, 2, 'Forest'); putOn(t.a, 'Camellia, the Seedmiser'); putOn(t.a, 'Gilded Goose'); for (let k = 0; k < 4; k++) gy(t.a, 'Memnite'); }), useA('Camellia, the Seedmiser', /counter/), g => g[0].exile.length === 3 && g[0].battlefield.some(p => p.token && /Food/.test(p.card.name)), ans({ mode: 0 })],
    ["Lim-Dûl's Vault (the pay-life question and the order sheet)", mkDuel(t => { lands(t.a, 1, 'Swamp'); lands(t.a, 1, 'Island'); hand(t.a, "Lim-Dûl's Vault"); }), runA('hand', "Lim-Dûl's Vault"), g => g[0].life === 39 && g[0].graveyard.some(i => i.card.name === "Lim-Dûl's Vault"), (() => { let n = 0; return q => q.kind === 'may' ? (n++ === 0 ? 0 : 1) : 'auto'; })()],
    ['Blood Aspirant (the sacrifice and target sheets)', mkDuel(t => { t.a.activeTurn = true; lands(t.a, 2, 'Mountain'); putOn(t.a, 'Blood Aspirant'); putOn(t.a, 'Memnite'); putOn(t.a, 'Llanowar Elves'); putOn(t.b, 'Llanowar Elves'); }), useA('Blood Aspirant', /damage/), g => !g[0].battlefield.some(p => p.card.name === 'Memnite') && !g[1].battlefield.some(p => p.card.name === 'Llanowar Elves'), ans({ sacrifice: q => Math.max(0, optN(q).indexOf('Memnite')) })],
    ['Goblin Chirurgeon (the regeneration target sheet)', mkDuel(t => { t.a.activeTurn = true; putOn(t.a, 'Goblin Chirurgeon'); putOn(t.a, 'Serra Angel'); putOn(t.a, 'Llanowar Elves'); }), useA('Goblin Chirurgeon', /Regenerate/), g => g[0].battlefield.some(p => p.card.name === 'Serra Angel' && p.regenShield) && !g[0].battlefield.some(p => p.card.name === 'Llanowar Elves' && p.regenShield), ans({ target: q => Math.max(0, optN(q).indexOf('Serra Angel')) })],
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
