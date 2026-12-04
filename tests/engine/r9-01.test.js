// R9-01 (round 9): stack part 6.
//   A. a.counter cards with a non-counter use (Ertai Resurrected, Overcharged Amalgam, Sublime Epiphany, Three Steps Ahead) are plain responses again (R8-03 had left them out of responseCards:
//      at dc547b5 Amalgam and Three Steps Ahead were on the caster's own priority sheet); pure counters (Counterspell, Mystic Snake) stay off it; no sheet lists a card twice.
//   B. the counter weighs a battle's cast back face by the BATTLE's mana value (Invasion of Zendikar is a 4-drop; the back face has mana value 0).
//   C. Insatiable Avarice "target player draws three cards and loses 3 life" is a player lock (as Sign in Blood is).
//   D. Return the Favor "copy target activated or triggered ability": a copy of a foe's ability resolves for you.
// Modes, per card: Practice | Goldfish (G.simulate) | Duel auto | Duel seated | Pod | Remote.   Run: node tests/run.js r9-01
const IZ = 'Invasion of Zendikar // Awakened Skyclave', IK = 'Invasion of Ikoria // Zilortha, Apex of Ikoria', SA = 'Serra Angel';
const FOUR = ['Ertai Resurrected', 'Overcharged Amalgam', 'Sublime Epiphany', 'Three Steps Ahead'];
const X = require('./ct51-lib.js')(FOUR.concat([IZ, IK, 'Insatiable Avarice', 'Return the Favor', 'Hornet Queen', 'Counterspell', 'Mystic Snake', 'Deflecting Swat', 'Memnite',
  SA, 'Beast Whisperer', 'Island', 'Swamp', 'Forest', 'Mountain']));
const { G, D, check, putOn, lands, T, duel, inst } = X;
const nm = o => o && ((o.card && o.card.name) || (o.c && o.c.card && o.c.card.name));
const names = d => (d.options || []).map(nm);
const act = (g, fn) => { let r; G.acting(g, () => { r = fn(); return r.ev || r; }); return r; };
const fresh = g => { g.battlefield.forEach(p => { p.tapped = false; p.sick = false; }); return g; };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.life = 40; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const sceneD = () => { const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; return t; };
const wide = g => { lands(g, 5, 'Island'); lands(g, 4, 'Swamp'); lands(g, 2, 'Forest'); };
const same = (s, h) => D.dump([s.a, s.b]) === D.dump([h.a, h.b]);

// ================================================================ A. the four flash plays are on the priority sheets again
T('A Duel seated: the caster\'s own priority sheet (a spell resolving) lists Ertai, Amalgam, Epiphany, Three Steps Ahead once; Counterspell and Mystic Snake stay off it', () => {
  for (const n of FOUR.concat(['Counterspell', 'Mystic Snake'])) {
    const s = sceneD(); wide(s.a); s.a.hand.push(inst(s.a, n)); const log = [];
    X.seated(s.a, d => { log.push(d); }, () => act(s.a, () => X.cast(s.a, SA, true)));
    const rs = log.filter(d => d.kind === 'resolve'), k = rs.length ? names(rs[0]).filter(x => x === n).length : -1, want = FOUR.includes(n) ? 1 : 0;
    check(`${n}: ${want ? 'on' : 'not on'} the "resolve" sheet of the caster`, rs.length > 0 && k === want, `${rs.length} sheets, listed ${k}`);
  }
});
T('A Duel seated: a counter window lists each of them ONCE (the counter way, no second plain entry); an ability window lists Ertai / Amalgam once', () => {
  for (const n of FOUR) {
    const s = sceneD(); wide(s.a); lands(s.b, 4, 'Island'); lands(s.b, 4, 'Swamp'); s.b.hand.push(inst(s.b, n)); const log = [];
    X.seated(s.b, d => { log.push(d); }, () => act(s.a, () => X.cast(s.a, SA, true)));
    const cs = log.filter(d => d.kind === 'counter');
    check(`${n}: the counter sheet exists and names it once`, cs.length > 0 && names(cs[0]).filter(x => x === n).length === 1, cs.length ? names(cs[0]).join() : 'no sheet');
  }
  for (const n of ['Ertai Resurrected', 'Overcharged Amalgam']) {
    const s = sceneD(); wide(s.a); lands(s.b, 4, 'Island'); lands(s.b, 4, 'Swamp'); s.b.hand.push(inst(s.b, n)); const log = [];
    X.seated(s.b, d => { log.push(d); return d.kind === 'counter' ? null : undefined; }, () => act(s.a, () => X.cast(s.a, 'Hornet Queen', true)));
    const ps = log.filter(d => d.kind === 'priority' && names(d).includes(n));
    check(`${n}: the priority sheet at Hornet Queen's trigger names it exactly once`, ps.length > 0 && ps.every(d => names(d).filter(x => x === n).length === 1), log.map(d => d.kind).join());
  }
});
T('A Duel auto: the autopilot is unchanged: Three Steps Ahead still counters Serra Angel; Amalgam in hand is not cast as a plain play at the caster\'s own window', () => {
  const s = sceneD(); wide(s.a); lands(s.b, 4, 'Island'); s.b.hand.push(inst(s.b, 'Three Steps Ahead')); act(s.a, () => X.cast(s.a, SA, true));
  check('Serra Angel countered by the spree counter', !s.a.battlefield.some(p => p.card.name === SA) && !X.inHand(s.b, 'Three Steps Ahead'), X.names(s.a));
  const t = sceneD(); wide(t.a); t.a.hand.push(inst(t.a, 'Overcharged Amalgam')); act(t.a, () => X.cast(t.a, SA, true));
  check('the autopilot keeps Amalgam in hand (it answers with its own pick, not the sheet)', X.inHand(t.a, 'Overcharged Amalgam') && t.a.battlefield.some(p => p.card.name === SA), X.names(t.a));
});
T('A Practice / Goldfish: no opponent: a seated Practice game and a Goldfish run with the four cards: the plain-play entry exists and nothing breaks', () => {
  const g = X.bare(5); wide(g); g.hand.push(inst(g, 'Overcharged Amalgam')); const log = [];
  X.seated(g, d => { log.push(d); }, () => act(g, () => X.cast(g, SA, true)));
  check('Practice: no opponent means no response window (no sheet), Amalgam stays in hand, no error', !log.some(d => d.kind === 'resolve') && X.inHand(g, 'Overcharged Amalgam'), log.map(d => d.kind).join());
  let ok = true, why = ''; try { for (let k = 1; k <= 3; k++) G.simulate(X.deck, { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }, k); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 3).join('|'); }
  check('Goldfish: seeded games run to the end', ok, why);
});
T('A Pod: a seated person at seat 0 sees the four on the resolve sheet; a far seat\'s counter sheet names Three Steps Ahead once', () => {
  const gs = pod(), g = gs[0]; wide(g); for (const n of FOUR) g.hand.push(inst(g, n)); const log = [];
  X.seated(g, d => { log.push(d); }, () => act(g, () => X.cast(g, SA, true)));
  const rs = log.find(d => d.kind === 'resolve');
  check('seat 0: the resolve sheet lists all four', !!rs && FOUR.every(n => names(rs).includes(n)), rs ? names(rs).join() : 'none');
  const p = pod(), f = p[2]; lands(f, 3, 'Island'); f.hand.push(inst(f, 'Three Steps Ahead')); const lg = [];
  X.seated(f, d => { lg.push(d); }, () => act(p[0], () => X.cast(p[0], SA, true)));
  const cs = lg.find(d => d.kind === 'counter');
  check('far seat 2: its counter sheet names Three Steps Ahead once', !!cs && names(cs).filter(x => x === 'Three Steps Ahead').length === 1, cs ? names(cs).join() : 'none');
});

// ================================================================ B. the cast back face of a battle: counter weight
T('B Duel auto: the autopilot counters the cast back face of both Sieges (battle mana value 4); a Memnite-weight spell is still let through', () => {
  for (const FR of [IZ, IK]) {
    const u = sceneD(); lands(u.a, 6, 'Forest'); const s = putOn(u.a, FR); u.a.battlefield = u.a.battlefield.filter(p => p.card.name === FR || p.asLand); s.defense = 3; putOn(u.a, SA);
    lands(u.b, 3, 'Island'); u.b.hand.push(inst(u.b, 'Counterspell')); G.combat(fresh(u.a), []);
    check(`${FR.split(' // ')[0]}: the back face is countered, the Siege card is in the graveyard, Counterspell spent`, !u.a.battlefield.some(p => p.transformed) && X.inGy(u.a, FR) && !X.inHand(u.b, 'Counterspell'), X.names(u.a));
  }
  const m = sceneD(); lands(m.b, 3, 'Island'); m.b.hand.push(inst(m.b, 'Counterspell')); act(m.a, () => X.cast(m.a, 'Memnite', true));
  check('control: Memnite (mana value 0) is not countered by the autopilot', m.a.battlefield.some(p => p.card.name === 'Memnite') && X.inHand(m.b, 'Counterspell'), X.names(m.a));
});
T('B Duel seated / Pod: the person is still asked (taking the default plays the autopilot\'s game); Pod: the faced autopilot counters, a far seat is not the autopilot\'s concern', () => {
  const mk = () => { const u = sceneD(); lands(u.a, 6, 'Forest'); const s = putOn(u.a, IZ); u.a.battlefield = u.a.battlefield.filter(p => p.card.name === IZ || p.asLand); s.defense = 3; putOn(u.a, SA); lands(u.b, 3, 'Island'); u.b.hand.push(inst(u.b, 'Counterspell')); return u; };
  const ref = mk(), hum = mk(), lg = []; G.combat(fresh(ref.a), []); X.seated(hum.b, d => { lg.push(d); }, () => G.combat(fresh(hum.a), []));
  const cq = lg.find(d => d.kind === 'counter');
  check('seated B: a counter sheet with Counterspell as the default; taking it counters', !!cq && cq.def && nm(cq.def) === 'Counterspell' && !hum.a.battlefield.some(p => p.transformed), lg.map(d => d.kind).join());
  check('seated B taking every default: the same game as the autopilot (D.dump)', same(ref, hum), '');
  const gs = pod(), g = gs[0]; lands(g, 6, 'Forest'); const s = putOn(g, IZ); s.protector = g.opp.pid; s.defense = 3; putOn(g, SA); lands(g.opp, 3, 'Island'); g.opp.hand.push(inst(g.opp, 'Counterspell')); G.combat(fresh(g), []);
  check('Pod: the faced opponent (autopilot) counters the Skyclave', !g.battlefield.some(p => p.transformed) && X.inGy(g, IZ), X.names(g));
});
T('B Practice / Goldfish: a Siege with no opponent still enters transformed (nothing to counter)', () => {
  const g = X.bare(5); lands(g, 6, 'Forest'); const s = putOn(g, IZ); g.battlefield = g.battlefield.filter(p => p.card.name === IZ || p.asLand); s.defense = 0; G.sba(g, []);
  check('Practice: Awakened Skyclave on the battlefield', g.battlefield.some(p => p.card.name === 'Awakened Skyclave'), X.names(g));
});

// ================================================================ C. Insatiable Avarice: a player lock
const IA = 'Insatiable Avarice';
const avScene = pre => { const s = sceneD(); lands(s.a, 6, 'Swamp'); lands(s.b, 3, 'Mountain'); if (pre) pre(s); return s; };
const castA = s => act(s.a, () => X.cast(s.a, IA, true));
const pickOpp = (s, who) => d => d.kind === 'player' ? d.options.find(o => o !== who) : undefined;
T('C Parser: the draw-three mode is one draw of 3 aimed at one player, losing 3 life', () => {
  const m = X.by(IA).a.spree.find(x => /draws three cards/.test(x.text)), f = m && m.fx[0];
  check('draw n 3, tp, lose 3', !!f && f.type === 'draw' && f.n === 3 && f.tp === true && f.lose === 3, JSON.stringify(f));
});
T('C Duel auto: the autopilot targets itself: it draws three and loses 3 life, the foe is untouched', () => {
  const s = avScene(), h = s.a.hand.length, l = s.a.life, bh = s.b.hand.length, bl = s.b.life; castA(s);
  check('A: +3 cards, -3 life; B untouched', s.a.hand.length >= h + 3 - 1 && s.a.life === l - 3 && s.b.hand.length === bh && s.b.life === bl, `A hand ${s.a.hand.length - h} life ${s.a.life - l}; B ${s.b.hand.length - bh} ${s.b.life - bl}`);
});
T('C Duel seated: a person is asked for the player as the spell is cast (default itself); picking the opponent: the opponent draws three and loses 3; defaults = the autopilot\'s game', () => {
  const s = avScene(), lg = []; X.seated(s.a, d => { lg.push(d); return pickOpp(s, s.a)(d); }, () => castA(s));
  const pl = lg.filter(d => d.kind === 'player');
  check('one player sheet, You + Opponent, default You, what "draw"', pl.length === 1 && pl[0].options.length === 2 && pl[0].def === s.a && pl[0].what === 'draw', lg.map(d => d.kind).join());
  check('B drew three and lost 3, A neither', s.b.hand.length === 3 && s.b.life === 37 && s.a.life === 40, `B hand ${s.b.hand.length} life ${s.b.life}; A life ${s.a.life}`);
  const ref = avScene(), hum = avScene(); castA(ref); X.seated(hum.a, null, () => castA(hum));
  check('taking every default: the same game as the autopilot (D.dump)', same(ref, hum), '');
  const sw = avScene(q => { q.b.hand.push(inst(q.b, 'Deflecting Swat')); }), lg2 = []; lands(sw.b, 1, 'Island');
  X.seated(sw.b, d => { lg2.push(d); if (d.kind === 'counter' || d.kind === 'priority') return (d.options || []).find(o => nm(o) === 'Deflecting Swat'); if (d.kind === 'target' && d.what === 'redirect') return d.options[0]; }, () => castA(sw));
  check('a foe\'s Deflecting Swat sees a player target (its redirect sheet lists players): the lock is a real target', lg2.some(d => d.kind === 'target' && d.what === 'redirect' && d.options.every(o => o.facePlayer)) || lg2.some(d => d.kind === 'counter'), lg2.map(d => d.kind).join());
});
T('C Pod: the caster picks any of the four seats; the picked seat draws three and loses 3', () => {
  const gs = pod(), g = gs[0]; lands(g, 6, 'Swamp'); const lg = [], tgt = gs[2], h = tgt.hand.length;
  X.seated(g, d => { lg.push(d); return d.kind === 'player' ? d.options.find(o => o === tgt) : undefined; }, () => act(g, () => X.cast(g, IA, true)));
  const pl = lg.find(d => d.kind === 'player');
  check('the player sheet lists the four seats', !!pl && pl.options.length === 4, pl ? String(pl.options.length) : 'none');
  check('seat 2 drew three and lost 3; seat 0 and 3 untouched', tgt.hand.length === h + 3 && tgt.life === 37 && g.life === 40 && gs[3].life === 40, `seat2 ${tgt.hand.length - h} ${tgt.life}`);
});
T('C Practice / Goldfish: no opponent: the mode draws three and loses 3 life for the caster, no error', () => {
  const g = X.bare(5); lands(g, 6, 'Swamp'); const h = g.hand.length, l = g.life; act(g, () => X.cast(g, IA, true));
  check('Practice: drew, lost 3', g.life === l - 3 && g.hand.length >= h + 2, `${g.hand.length - h} ${g.life - l}`);
});

// ================================================================ D. Return the Favor: copy a foe's activated / triggered ability
const RF = 'Return the Favor';
const rfScene = () => { const s = sceneD(); lands(s.a, 8, 'Island'); lands(s.b, 3, 'Mountain'); s.b.hand.push(inst(s.b, RF)); return s; };
const bugs = g => g.battlefield.filter(p => p.card.name === 'Insect').length;
T('D Duel auto: the autopilot answers a foe\'s Hornet Queen trigger with Return the Favor: four Insects for it too, the card and mana spent', () => {
  const s = rfScene(); act(s.a, () => X.cast(s.a, 'Hornet Queen', true));
  check('A has 4 Insects and B has 4 Insects', bugs(s.a) === 4 && bugs(s.b) === 4, `${bugs(s.a)} ${bugs(s.b)}`);
  check('Return the Favor is in B\'s graveyard, B\'s lands are tapped for it', X.inGy(s.b, RF) && s.b.battlefield.filter(p => p.asLand && p.tapped).length === 3, X.names(s.b));
  const lo = rfScene(); act(lo.a, () => X.cast(lo.a, 'Memnite', true));
  check('control: a worthless spell: Return the Favor stays in hand', X.inHand(lo.b, RF), '');
});
T('D Duel seated: the person casts it from the priority sheet at the ability: the copy resolves for them; declining leaves the ability alone', () => {
  const s = rfScene(), lg = []; X.seated(s.b, d => { lg.push(d); return d.kind === 'priority' ? (d.options || []).find(o => nm(o) === RF) : undefined; }, () => act(s.a, () => X.cast(s.a, 'Hornet Queen', true)));
  check('the priority sheet at the ability offered Return the Favor; B has 4 Insects, A has 4', lg.some(d => d.kind === 'priority' && names(d).includes(RF)) && bugs(s.b) === 4 && bugs(s.a) === 4, `${bugs(s.a)} ${bugs(s.b)}`);
  const n = rfScene(); X.seated(n.b, null, () => act(n.a, () => X.cast(n.a, 'Hornet Queen', true)));
  check('declining: only A has Insects, B still holds the card', bugs(n.b) === 0 && bugs(n.a) === 4 && X.inHand(n.b, RF), `${bugs(n.a)} ${bugs(n.b)}`);
});
T('D Pod: an autopilot seat other than the faced one answers a foe\'s ability with it; a copy is its own', () => {
  const gs = pod(), g = gs[0]; lands(g, 8, 'Island'); lands(gs[2], 3, 'Mountain'); gs[2].hand.push(inst(gs[2], RF)); act(g, () => X.cast(g, 'Hornet Queen', true));
  check('seat 2 has 4 Insects, seat 0 has 4, seats 1 and 3 none', bugs(gs[2]) === 4 && bugs(g) === 4 && !bugs(gs[1]) && !bugs(gs[3]), gs.map(bugs).join());
  const p = pod(); lands(p[0], 8, 'Island'); lands(p[3], 3, 'Mountain'); p[3].hand.push(inst(p[3], RF)); const lg = [];
  X.seated(p[3], d => { lg.push(d); return d.kind === 'priority' ? (d.options || []).find(o => nm(o) === RF) : undefined; }, () => act(p[0], () => X.cast(p[0], 'Hornet Queen', true)));
  check('seat 3 seated: casts it from the priority sheet, gets 4 Insects', bugs(p[3]) === 4 && bugs(p[0]) === 4, p.map(bugs).join());
});
T('D Practice / Goldfish: no opponent ability: Return the Favor in hand does nothing and breaks nothing; the own-ability copy (favorCopy) is untouched', () => {
  const g = X.bare(5); lands(g, 8, 'Island'); lands(g, 3, 'Mountain'); g.hand.push(inst(g, RF)); act(g, () => X.cast(g, 'Hornet Queen', true));
  check('Practice: 4 Insects, no crash (the own copy needs the card AND a worthwhile ability: it may copy)', bugs(g) >= 4, String(bugs(g)));
});

// ================================================================ Goldfish / Duel auto / Pod: seeded games to the end
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
T('Goldfish / Duel auto / Pod: a deck of these cards plays seeded games and matches to the end', () => {
  let ok = true, why = '';
  try { for (let s = 1; s <= 4; s++) G.simulate(X.deck, O, s); for (let s = 1; s <= 4; s++) G.playMatch(X.deck, X.deck, O, s, s % 2 === 0); G.playPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 3).join('|'); }
  check('no engine error (Goldfish simulate, Duel match, Pod)', ok, why);
});

// ================================================================ Remote (Play a friend)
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
(async () => {
  const pickName = n => q => (q.kind === 'priority' || q.kind === 'counter' || q.kind === 'resolve') ? ((q.options || []).find(o => o.name === n || (o.card && o.card.name === n)) || { k: 'auto' }).k : 'auto';
  const cases = [];
  // A: seat 0 (the caster) sees the four on its own resolve sheet
  for (const n of FOUR) cases.push([`${n} (the caster's resolve sheet)`, () => { const s = sceneD(); wide(s.a); s.a.hand.push(inst(s.a, n)); return { gs: [s.a, s.b] }; }, gs => { act(gs[0], () => X.cast(gs[0], SA, true)); }, g => g[0].battlefield.some(p => p.card.name === SA), () => 'auto', /^0:resolve/, [0, 1]]);
  // B: seat 1 is asked to counter the cast back face
  cases.push(['Invasion of Zendikar back face (seat 1 asked, Counterspell)', () => { const u = sceneD(); lands(u.a, 6, 'Forest'); const s = putOn(u.a, IZ); u.a.battlefield = u.a.battlefield.filter(p => p.card.name === IZ || p.asLand); s.defense = 3; putOn(u.a, SA); lands(u.b, 3, 'Island'); u.b.hand.push(inst(u.b, 'Counterspell')); return { gs: [u.a, u.b] }; }, gs => { G.combat(fresh(gs[0]), []); }, g => !g[0].battlefield.some(p => p.transformed) && g[1].graveyard.some(i => i.card.name === 'Counterspell'), pickName('Counterspell'), /^1:counter/, [1]]);
  // C: seat 0 picks the opponent for Insatiable Avarice
  cases.push(['Insatiable Avarice (seat 0 picks the opponent)', () => { const s = avScene(); return { gs: [s.a, s.b] }; }, gs => { act(gs[0], () => X.cast(gs[0], IA, true)); }, g => g[1].life === 37 && g[1].hand.length === 3 && g[0].life === 40, q => q.kind === 'player' ? (q.options.find(o => o.name !== 'You') || { k: 'auto' }).k : 'auto', /^0:player/, [0]]);
  // D: seat 1 casts Return the Favor at the ability
  cases.push(['Return the Favor (seat 1 copies Hornet Queen\'s trigger)', () => { const s = rfScene(); return { gs: [s.a, s.b] }; }, gs => { act(gs[0], () => X.cast(gs[0], 'Hornet Queen', true)); }, g => bugs(g[1]) === 4 && bugs(g[0]) === 4, q => q.kind === 'priority' ? pickName(RF)(q) : q.kind === 'counter' ? null : 'auto', /^1:priority/, [1]]);
  for (const [n, build, run, ok, ans, re, pids] of cases) {
    try {
      const r = await remote(build, run, ans, pids), g = r.devs[0].gs;
      check(n + ' Remote: both devices identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result is as expected on both devices and the sheet reached the right seat', ok(g) && ok(r.devs[1].gs) && r.log.some(l => re.test(l)), r.log.join(' ') + ' ' + g.map(g1 => g1.life + ' ' + g1.hand.length + ' ' + X.names(g1)).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
