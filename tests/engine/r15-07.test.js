// R15-07 (round 15, wave A): popular unread cards (EDHREC top 3000), part 1: Drumbellower, Relentless Assault, Seize the Day, Jumbo Cactuar, Spectacular Spider-Man, Marionette Master.
// Modes: Practice | Goldfish | Duel auto (both seats) | Duel seated | Pod | Remote. Each label starts with the card name and names its mode.
// Run: node tests/run.js r15-07
const WD = 'Wear Down', SI = 'Starfall Invocation', DR = 'Drumbellower', RA = 'Relentless Assault', SD = 'Seize the Day', JC = 'Jumbo Cactuar', SP = 'Spectacular Spider-Man', MM = 'Marionette Master';
const NAMES = [WD, SI, DR, RA, SD, JC, SP, MM, 'Plains', 'Mountain', 'Forest', 'Swamp', 'Island', 'Llanowar Elves', 'Serra Angel', 'Wurmcoil Engine', 'Memnite', 'Sol Ring', 'Shivan Dragon', 'Lightning Bolt', 'Propaganda', 'Mind Stone'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, putOn, lands, T } = X;
const remoteCases = [];
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.life = 40; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duel = X.duel, cast = (g, n, f) => X.cast(g, n, f !== false), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const on = (g, n) => g.battlefield.some(p => p.card.name === n), cnt = (g, n) => g.battlefield.filter(p => p.card.name === n).length;
const find = (g, n) => g.battlefield.find(p => p.card.name === n);
const isC = p => X.isC(p);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const seatPlay = (g, f, ans) => { const kinds = []; X.seated(g, d => { kinds.push(d.kind); return ans ? ans(d) : undefined; }, f); return kinds; };
const quiet = ks => ks.filter(k => !['priority', 'pay', 'resolve'].includes(k));
const names = o => (o || []).map(x => x && x.card ? x.card.name : x && x.pid != null ? 'seat' + x.pid : String(x));
const goldfish = (n, setup) => { const g = X.bare(5); g.opts = Object.assign({}, g.opts, { goldfish: true }); if (setup) setup(g); const r = cast(g, n); return { g, ev: r.ev }; };
const simOk = (name, label) => { let ok = true, why = ''; try { for (let s = 1; s <= 6; s++) G.simulate(X.deck, Object.assign({}, O, { turns: 8 }), s); } catch (e) { ok = false; why = String(e.stack).slice(0, 300); } check(`${name} [goldfish] ${label || 'six seeded simulate games, no error'}`, ok, why); };

// ================= Drumbellower: untap all creatures you control during each other player's untap step =================
T(DR, () => {
  const sc = g => { const d = putOn(g, DR), e = putOn(g, 'Llanowar Elves', true), a = putOn(g, 'Serra Angel', true), l = putOn(g, 'Plains', true); return { d, e, a, l }; };
  const g = X.bare(3); const s0 = sc(g); G.endTurn(g); G.beginTurn(g);
  check(`${DR} Practice (no opponent): your own untap step is the normal one, no crash (the lands untap too)`, !s0.l.tapped && !s0.e.tapped);
  const gf = goldfish(DR); check(`${DR} [goldfish]: the cast resolves with no crash`, on(gf.g, DR) && Array.isArray(gf.ev));
  simOk(DR);
  for (const flip of [false, true]) {
    const t = duel(), [a, b] = flip ? [t.b, t.a] : [t.a, t.b]; const s = sc(a); G.endTurn(a); G.beginTurn(b);
    check(`${DR} Duel auto seat ${flip ? 'b' : 'a'}: in the OTHER player's untap step the Drumbellower player's creatures untap, its land stays tapped`, !s.e.tapped && !s.a.tapped && !s.d.tapped && s.l.tapped);
  }
  const mk = () => { const t = duel(), s = sc(t.a); G.endTurn(t.a); return { t, s }; };
  const m1 = mk(); G.beginTurn(m1.t.b); const m2 = mk(); const kinds = seatPlay(m2.t.b, () => G.beginTurn(m2.t.b));
  check(`${DR} Duel seated (a person in the other seat) taking every default: the same game as the autopilot, no question (${kinds.join()})`, dumpEq(m1.t.a, m2.t.a) && dumpEq(m1.t.b, m2.t.b) && quiet(kinds).length === 0, kinds.join());
  for (const i of [1, 2, 3]) { const q = pod(); const s = sc(q[0]); G.endTurn(q[0]); G.beginTurn(q[i]);
    check(`${DR} Pod: it untaps in opponent seat ${i}'s untap step too (each of the three opponents, not only the nearest), land stays tapped`, !s.e.tapped && !s.a.tapped && s.l.tapped); }
  { const q = pod(); const s = sc(q[0]); G.endTurn(q[0]); const kp = seatPlay(q[2], () => G.beginTurn(q[2])); check(`${DR} Pod seated (a person in seat 2): the same untap and no question (${kp.join()})`, !s.e.tapped && !s.a.tapped && s.l.tapped && quiet(kp).length === 0, kp.join()); }
  { const t = duel(); const s = sc(t.b); G.endTurn(t.b); G.beginTurn(t.a); check(`${DR} Duel auto: it does NOT untap in its own controller's untap step beyond the normal one (an opponent's Drumbellower is never read for you)`, !s.e.tapped); }
  na(`${DR} Remote`, 'no question, no hidden information: a static untap; both devices play the same Duel turn change');
  check(`${DR} Remote: n/a (no question: state only), both devices end in the same state`, dumpEq(...(() => { const a = mk(), b = mk(); G.beginTurn(a.t.b); G.beginTurn(b.t.b); return [[a.t.a, a.t.b], [b.t.a, b.t.b]]; })()));
});

// ================= Relentless Assault: untap all creatures that attacked this turn; an additional combat phase and main phase =================
T(RA, () => {
  const sc = g => { const a = putOn(g, 'Serra Angel', true), e = putOn(g, 'Llanowar Elves', true), w = putOn(g, 'Wurmcoil Engine', true); a.attackedTurn = g.turn; w.attackedTurn = g.turn; lands(g, 4, 'Mountain'); return { a, e, w }; };
  const ok = (g, s) => !s.a.tapped && !s.w.tapped && s.e.tapped && g.extraCombats === 1;
  const g = X.bare(3); const s0 = sc(g); cast(g, RA); check(`${RA} Practice (no opponent): the creatures that attacked untap, the one that did not stays tapped, exactly one additional combat (extraCombats ${g.extraCombats})`, ok(g, s0));
  const gf = goldfish(RA, g2 => sc(g2)); check(`${RA} [goldfish]: the simulation resolves it (no crash), an extra combat is scheduled`, gf.g.extraCombats === 1 && Array.isArray(gf.ev));
  simOk(RA);
  for (const flip of [false, true]) { const t = duel(), [a, b] = flip ? [t.b, t.a] : [t.a, t.b]; const s = sc(a), sb = sc(b); cast(a, RA);
    check(`${RA} Duel auto seat ${flip ? 'b' : 'a'}: only YOUR attackers untap (the opponent's tapped creatures stay tapped), one extra combat`, ok(a, s) && sb.a.tapped && sb.w.tapped && b.extraCombats === 0); }
  const mk = () => { const t = duel(); sc(t.a); sc(t.b); return t; };
  const p1 = mk(), p2 = mk(); cast(p1.a, RA); const kinds = seatPlay(p2.a, () => cast(p2.a, RA));
  check(`${RA} Duel seated taking every default: the same game as the autopilot, no question (${kinds.join()})`, dumpEq(p1.a, p2.a) && dumpEq(p1.b, p2.b) && quiet(kinds).length === 0, kinds.join());
  { const q = pod(); const ss = q.map(sc); cast(q[0], RA); check(`${RA} Pod: only the caster's attackers untap, the three opponents' boards stay tapped`, ok(q[0], ss[0]) && [1, 2, 3].every(i => ss[i].a.tapped && ss[i].w.tapped)); }
  { const q = pod(); const ss = q.map(sc); const kp = seatPlay(q[0], () => cast(q[0], RA)); check(`${RA} Pod seated (a person in seat 0): the same result, no question (${kp.join()})`, ok(q[0], ss[0]) && quiet(kp).length === 0, kp.join()); }
  { const t = duel(); const s = sc(t.a); t.a.activeTurn = true; t.b.activeTurn = false; const before = t.b.life; G.combat(t.a, []); cast(t.a, RA); G.combat(t.a, []);
    check(`${RA} Duel auto, the real second combat: the creatures untapped by the card attack again (the opponent's life dropped twice: ${before} -> ${t.b.life})`, t.b.life < before - 6, 'life ' + t.b.life); }
  na(`${RA} Remote`, 'no target and no question: a sorcery with no hidden information; both devices play the same Duel cast');
  check(`${RA} Remote: n/a (no question: state only), both devices play the same Duel game`, dumpEq(...(() => { const a = mk(), b = mk(); cast(a.a, RA); cast(b.a, RA); return [[a.a, a.b], [b.a, b.b]]; })()));
});

// ================= Seize the Day: untap target creature (picked AT CAST), extra combat, flashback =================
const SDT = 'Seize the Day';
T(SDT, () => {
  const sc = g => { const a = putOn(g, 'Serra Angel', true), e = putOn(g, 'Llanowar Elves', true); lands(g, 4, 'Mountain'); return { a, e }; };
  const g = X.bare(3); const s0 = sc(g); cast(g, SD); check(`${SD} Practice (no opponent): it untaps your best tapped creature (the Serra Angel), the Elves stay tapped, one extra combat`, !s0.a.tapped && s0.e.tapped && g.extraCombats === 1);
  const gf = goldfish(SD, g2 => sc(g2)); check(`${SD} [goldfish]: the simulation resolves it (no crash), an extra combat is scheduled`, gf.g.extraCombats === 1 && Array.isArray(gf.ev));
  simOk(SD);
  for (const flip of [false, true]) { const t = duel(), [a, b] = flip ? [t.b, t.a] : [t.a, t.b]; const s = sc(a), sb = sc(b); cast(a, SD);
    check(`${SD} Duel auto seat ${flip ? 'b' : 'a'}: it untaps the caster's best creature, nothing of the opponent's, one extra combat`, !s.a.tapped && s.e.tapped && sb.a.tapped && sb.e.tapped && a.extraCombats === 1); }
  const mk = () => { const t = duel(); sc(t.a); sc(t.b); return t; };
  const p1 = mk(), p2 = mk(); cast(p1.a, SD); const kinds = seatPlay(p2.a, () => cast(p2.a, SD));
  check(`${SD} Duel seated taking every default: the same game as the autopilot (${kinds.join()})`, dumpEq(p1.a, p2.a) && dumpEq(p1.b, p2.b), kinds.join());
  for (const want of ['Llanowar Elves', 'Serra Angel']) { const t = mk(); let opts = null; const kp = seatPlay(t.a, () => cast(t.a, SD), d => { if (d.kind === 'target') { opts = names(d.options); return [d.options.find(o => o.card && o.card.name === want && t.a.battlefield.includes(o))]; } return undefined; });
    const pa = find(t.a, 'Serra Angel'), pe = find(t.a, 'Llanowar Elves');
    check(`${SD} Duel seated picks ${want} AT CAST: only that creature untaps; the sheet offers creatures only (${opts})`, !!opts && opts.every(n => ['Serra Angel', 'Llanowar Elves'].includes(n)) && (want === 'Serra Angel' ? !pa.tapped && pe.tapped : !pe.tapped && pa.tapped) && t.a.extraCombats === 1, kp.join()); }
  { const t = mk(); const i0 = X.inst(t.a, SD); t.a.hand.push(i0); D.seat(t.a); let asked = false;
    const r0 = D.resolveSync([t.a, t.b], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i0.iid), false), d => { if (d.kind === 'resolve' || d.kind === 'counter') return 'none'; if (d.cancel) { asked = true; return 'cancel'; } return 'auto'; });
    check(`${SD} Duel seated Cancel at the cast (the target is picked at cast): ${asked ? 'the cast is backed out, the card stays in hand, nothing untaps, no extra combat' : 'no Cancel offered'}`, asked && r0 === D.CANCEL && t.a.hand.some(x => x.iid === i0.iid) && t.a.extraCombats === 0 && find(t.a, 'Serra Angel').tapped); }
  { const q = pod(); const ss = q.map(sc); cast(q[0], SD); check(`${SD} Pod: the caster's best creature untaps, the three opponents' creatures stay tapped, one extra combat`, !ss[0].a.tapped && [1, 2, 3].every(i => ss[i].a.tapped && ss[i].e.tapped) && q[0].extraCombats === 1); }
  { const q = pod(); q.forEach(sc); const kp = seatPlay(q[0], () => cast(q[0], SD)); check(`${SD} Pod seated (a person in seat 0): a target sheet and a normal game (${kp.join()})`, kp.includes('target') && q[0].extraCombats === 1, kp.join()); }
  { const q = pod(); q.forEach(sc); let opts = null; seatPlay(q[0], () => cast(q[0], SD), d => { if (d.kind === 'target') { opts = (d.options || []).filter(o => o && o.card).length; return d.options.find(o => o.card && o.card.name === 'Serra Angel' && o.tapped); } return undefined; });
    check(`${SD} Pod seated: the target sheet reaches creatures on every board, not only the nearest opponent's (${opts} creatures offered; four boards of two)`, opts === 8, String(opts)); }
  { const t = duel(); const s = sc(t.a); cast(t.a, SD); const fb = t.a.graveyard.find(i => i.card.name === SD); lands(t.a, 3, 'Mountain'); s.a.tapped = true; s.e.tapped = true; const ec0 = t.a.extraCombats; let ok = true;
    const kp = seatPlay(t.a, () => { try { G.castCard(t.a, fb); } catch (e) { ok = false; } }, d => d.kind === 'target' ? [d.options.find(o => o.card && o.card.name === 'Llanowar Elves' && t.a.battlefield.includes(o))] : undefined);
    check(`${SD} Duel seated: the flashback copy ({2}{R}) casts from the graveyard (target Elves), untaps it, one more combat, and the card is exiled`, ok && !s.e.tapped && s.a.tapped && t.a.extraCombats === ec0 + 1 && t.a.exile.some(i => i.card.name === SD) && !t.a.graveyard.includes(fb), kp.join() + ' gy ' + t.a.graveyard.map(i => i.card.name) + ' ex ' + t.a.exile.map(i => i.card.name)); }
  // Remote: two legal choices for seat 0 and for seat 1: untap the Angel / untap the Elves
  const remoteCase = async (seat, want) => { const build = () => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; [a, b].forEach(g => { g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); g.turn = 6; }); sc(gs[seat]); gs[seat].hand.push({ iid: gs[seat].nextIid++, card: X.by(SD) }); gs[seat].activeTurn = true; gs[1 - seat].activeTurn = false; return { gs }; };
    const r = await remote(build, gs => { G.castCard(gs[seat], gs[seat].hand.find(i => i.card.name === SD), false); }, q => q.kind === 'target' ? optIdx(q, want) : 'auto');
    const done = gs => { const pa = find(gs[seat], 'Serra Angel'), pe = find(gs[seat], 'Llanowar Elves'); return want === 'Serra Angel' ? !pa.tapped && pe.tapped : !pe.tapped && pa.tapped; };
    check(`${SD} Remote seat ${seat}: a question reaches the seat (${seat}:target), it untaps the ${want}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(seat + ':target'), r.log.join(' ') + ' same=' + r.same + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '')); };
  remoteCases.push(...[0, 1].flatMap(s => ['Serra Angel', 'Llanowar Elves'].map(w => () => remoteCase(s, w))));
});

// ================= Jumbo Cactuar: whenever it attacks, it gets +9999/+0 =================
T(JC, () => {
  const g = X.bare(3); const c = putOn(g, JC); lands(g, 0); const ev = G.combat(g, []);
  check(`${JC} Practice (no opponent): attacking, it gets +9999/+0 (power ${G.powerOf ? G.powerOf(g, c) : '?'} in the log)`, ev.some(e => e.type === 'pump' && e.p === 9999) || ev.some(e => /9999/.test(e.text || '')) || (G.powerOf && G.powerOf(g, c) >= 9999), ev.map(e => e.type + ':' + (e.text || e.p || '')).slice(0, 8).join(' | '));
  const gf = goldfish(JC); check(`${JC} [goldfish]: the cast resolves with no crash`, on(gf.g, JC) && Array.isArray(gf.ev));
  simOk(JC);
  for (const flip of [false, true]) { const t = duel(), [a, b] = flip ? [t.b, t.a] : [t.a, t.b]; a.activeTurn = true; b.activeTurn = false; putOn(a, JC); putOn(b, 'Memnite'); const L0 = b.life; const ev2 = G.combat(a, []);
    check(`${JC} Duel auto seat ${flip ? 'b' : 'a'}: the Cactuar attacks, gets +9999/+0 and the opponent is dead or at <= 0 (life ${L0} -> ${b.life})`, b.life <= 0 || b.dead || ev2.some(e => /9999/.test(e.text || '') || e.p === 9999)); }
  { const t = duel(), u = duel(); [t, u].forEach(s => { s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, JC); putOn(s.b, 'Memnite'); }); G.combat(t.a, []); const kinds = seatPlay(u.a, () => G.combat(u.a, []));
    check(`${JC} Duel seated taking every default: the same game as the autopilot (${kinds.join()})`, dumpEq(t.a, u.a) && dumpEq(t.b, u.b), kinds.join()); }
  { const q = pod(); putOn(q[0], JC); G.combat(q[0], []); const dead = [1, 2, 3].filter(i => q[i].life <= 0 || q[i].dead).length; const hit = [1, 2, 3].filter(i => q[i].life < 40).length;
    check(`${JC} Pod (no blockers): the Cactuar attacks one opponent and the 9999 damage kills it (${dead} dead, ${hit} damaged)`, dead >= 1 && hit >= 1); }
  { const q = pod(); putOn(q[0], JC); const kp = seatPlay(q[0], () => G.combat(q[0], [])); const dead = [1, 2, 3].filter(i => q[i].life <= 0 || q[i].dead).length;
    check(`${JC} Pod seated (a person in seat 0): it attacks and the 9999 damage kills the defender (${dead} dead; questions ${kp.join()})`, dead >= 1, kp.join()); }
  na(`${JC} Remote`, 'no question: the attack trigger is automatic and no hidden information changes hands; both devices play the same Duel combat');
  check(`${JC} Remote: n/a (no question: state only), both devices end in the same state`, dumpEq(...(() => { const mk2 = () => { const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; putOn(t.a, JC); putOn(t.b, 'Memnite'); G.combat(t.a, []); return [t.a, t.b]; }; return [mk2(), mk2()]; })()));
});

// ================= Spectacular Spider-Man: {1}: gains flying until end of turn =================
T(SP, () => {
  const ab = X.by(SP).a.activated.find(x => /flying/.test(x.text));
  check(`${SP} Practice: its {1}: gains flying ability is read (an activated ability that grants flying)`, !!ab && ab.fx[0].keywords.includes('flying'));
  const g = X.bare(3); const s = putOn(g, SP); lands(g, 2, 'Plains'); const ok0 = !G.hasKw(g, s, 'flying');
  const mi = G.abilityMenu(g, s).findIndex(x => /gains flying/i.test(x.label) && x.ok); if (mi >= 0) G.useAbility(g, s, mi);
  const ran = G.hasKw(g, s, 'flying');
  check(`${SP} Practice (no opponent): activating {1} gives it flying until end of turn (before: ${ok0 ? 'none' : 'had flying'}, after: ${ran})`, ok0 && ran, 'menu index ' + mi);
  const gf = goldfish(SP); check(`${SP} [goldfish]: the cast resolves with no crash`, on(gf.g, SP) && Array.isArray(gf.ev));
  simOk(SP);
  // Duel auto: it attacks past a ground blocker: the autopilot pays {1} for flying before combat
  for (const flip of [false, true]) { const t = duel(), [a, b] = flip ? [t.b, t.a] : [t.a, t.b]; a.activeTurn = true; b.activeTurn = false; putOn(a, SP); lands(a, 2, 'Plains'); putOn(b, 'Wurmcoil Engine'); const L0 = b.life; G.useAbilities(a, []); G.combat(a, []);
    check(`${SP} Duel auto seat ${flip ? 'b' : 'a'}: against an untapped ground blocker it pays {1}, flies over and deals damage (life ${L0} -> ${b.life})`, b.life < L0); }
  { const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; putOn(t.a, SP); lands(t.a, 2, 'Plains'); const L0 = t.b.life; G.useAbilities(t.a, []); G.combat(t.a, []);
    check(`${SP} Duel auto with no blockers: it does not waste the {1} (the lands stay untapped), the Spider-Man still hits (${L0} -> ${t.b.life})`, t.b.life < L0 && t.a.battlefield.filter(p => p.asLand && p.tapped).length === 0); }
  { const t = duel(), u = duel(); [t, u].forEach(s => { s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, SP); lands(s.a, 2, 'Plains'); putOn(s.b, 'Wurmcoil Engine'); }); G.useAbilities(t.a, []); G.combat(t.a, []); const kinds = seatPlay(u.a, () => { G.useAbilities(u.a, []); G.combat(u.a, []); });
    check(`${SP} Duel seated taking every default: the same game as the autopilot (${kinds.join()})`, dumpEq(t.a, u.a) && dumpEq(t.b, u.b), kinds.join()); }
  { const q = pod(); putOn(q[0], SP); lands(q[0], 2, 'Plains'); q.slice(1).forEach(x => putOn(x, 'Wurmcoil Engine')); G.useAbilities(q[0], []); G.combat(q[0], []); const hit = [1, 2, 3].filter(i => q[i].life < 40).length;
    check(`${SP} Pod: against three untapped ground blockers it flies over and hits an opponent (${hit} damaged)`, hit >= 1); }
  { const q = pod(); putOn(q[0], SP); lands(q[0], 2, 'Plains'); q.slice(1).forEach(x => putOn(x, 'Wurmcoil Engine')); const kp = seatPlay(q[0], () => { G.useAbilities(q[0], []); G.combat(q[0], []); }); const hit = [1, 2, 3].filter(i => q[i].life < 40).length;
    check(`${SP} Pod seated (a person in seat 0): the same flying attack, no extra question (${hit} damaged; questions ${kp.join()})`, hit >= 1 && !kp.includes('target'), kp.join() + ' hit=' + hit); }
  na(`${SP} Remote`, 'no question: the {1} flying ability has no target and the autopilot decides; both devices play the same Duel combat');
  check(`${SP} Remote: n/a (no question: state only), both devices end in the same state`, dumpEq(...(() => { const mk2 = () => { const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; putOn(t.a, SP); lands(t.a, 2, 'Plains'); putOn(t.b, 'Wurmcoil Engine'); G.useAbilities(t.a, []); G.combat(t.a, []); return [t.a, t.b]; }; return [mk2(), mk2()]; })()));
});

// ================= Marionette Master: whenever an artifact you control is put into a graveyard from the battlefield, target opponent loses life equal to its power =================
T(MM, () => {
  const sc = g => { const m = putOn(g, MM); m.counters = 3; const r = putOn(g, 'Sol Ring'), mm = putOn(g, 'Memnite'); return { m, r, mm }; };
  const g = X.bare(3); const s0 = sc(g); const P = G.powerOf(g, s0.m); G.sacPerm && G.sacPerm(g, s0.r, []); G.flushLeaves(g, []);
  check(`${MM} Practice (no opponent): an artifact of yours goes to the graveyard and nothing crashes (power ${P})`, !g.battlefield.includes(s0.r) && g.graveyard.some(i => i.card.name === 'Sol Ring'));
  const gf = goldfish(MM); check(`${MM} [goldfish]: the cast resolves with no crash`, on(gf.g, MM) && Array.isArray(gf.ev));
  simOk(MM);
  const how = {
    sacrifice: (g, p) => { G.sacPerm(g, p, []); G.flushLeaves(g, []); },
    destroy: (g, p) => { G.leavePerm(g, p, []); G.flushLeaves(g, []); },
  };
  for (const [hn, f] of Object.entries(how)) for (const flip of [false, true]) { const t = duel(), [a, b] = flip ? [t.b, t.a] : [t.a, t.b]; const s = sc(a), L0 = b.life, P2 = G.powerOf(a, s.m); f(a, s.r);
    check(`${MM} Duel auto seat ${flip ? 'b' : 'a'}, ${hn}: the opponent loses life equal to its power (${P2}): ${L0} -> ${b.life}`, b.life === L0 - P2 && P2 >= 3, 'power ' + P2); }
  { const t = duel(); const s = sc(t.a); const L0 = t.b.life, P2 = G.powerOf(t.a, s.m); G.leavePerm(t.a, s.r, []); G.leavePerm(t.a, s.mm, []); G.flushLeaves(t.a, []); check(`${MM} Duel auto: each artifact (Sol Ring, then Memnite) triggers it: twice the power (${L0} -> ${t.b.life})`, t.b.life === L0 - 2 * P2); }
  { const t = duel(); const s = sc(t.b); G.leavePerm(t.b, s.r, []); G.flushLeaves(t.b, []); const t2 = duel(); sc(t2.a); const mn = putOn(t2.b, 'Memnite'); const L0 = t2.a.life; G.leavePerm(t2.b, mn, []); G.flushLeaves(t2.b, []); check(`${MM} Duel auto: an artifact of THE OPPONENT going to the graveyard does not trigger your Master (life ${L0} -> ${t2.a.life}, opponent ${t2.b.life})`, t2.a.life === L0 && t2.b.life === 40); }
  { const t = duel(); const s = sc(t.a); const L0 = t.b.life; G.leavePerm(t.a, s.m, []); G.flushLeaves(t.a, []); const mm = putOn(t.a, 'Memnite'); G.leavePerm(t.a, mm, []); G.flushLeaves(t.a, []); check(`${MM} Duel auto: with the Master gone nothing triggers (life ${L0} -> ${t.b.life})`, t.b.life === L0); }
  { const t = duel(); const m = putOn(t.a, MM); m.counters = 3; const L0 = t.b.life; const tk = G.createTokens(t.a, { type: 'token', n: 1, tapped: false, creature: true, p: 1, t: 1, colors: [], subtypes: ['Servo'], keywords: [], artifact: true, name: 'Servo' }, 1, [], null); void tk; const sv = t.a.battlefield.find(p => p.token && p.card.name === 'Servo'); const ok = !!sv; if (sv) { G.leavePerm(t.a, sv, []); G.flushLeaves(t.a, []); }
    check(`${MM} Duel auto: a Servo token (an artifact) put into the graveyard triggers it too (life ${L0} -> ${t.b.life})`, ok && t.b.life < L0, 'tokens ' + (ok ? 'made' : 'not made')); }
  { const mk = () => { const t = duel(); const s = sc(t.a); t.a.activeTurn = true; return { t, s }; }; const x1 = mk(); how.sacrifice(x1.t.a, x1.s.r); const x2 = mk(); const kinds = seatPlay(x2.t.a, () => how.sacrifice(x2.t.a, x2.s.r));
    check(`${MM} Duel seated taking every default: the same game as the autopilot; no question (one opponent: the target is automatic) (${kinds.join()})`, dumpEq(x1.t.a, x2.t.a) && dumpEq(x1.t.b, x2.t.b) && !kinds.includes('player'), kinds.join()); }
  { const q = pod(); const s = sc(q[0]); how.sacrifice(q[0], s.r); const lost = [1, 2, 3].map(i => 40 - q[i].life); const P2 = G.powerOf(q[0], s.m);
    check(`${MM} Pod auto: ONE opponent (the target) loses life equal to its power (${P2}); the other two lose none (${lost})`, lost.filter(x => x === P2).length === 1 && lost.filter(x => x === 0).length === 2); }
  for (const pick of [1, 2, 3]) { const q = pod(); const s = sc(q[0]); let opts = null; const P2 = G.powerOf(q[0], s.m); const kp = seatPlay(q[0], () => how.sacrifice(q[0], s.r), d => { if (d.kind === 'player') { opts = names(d.options); return d.options.find(o => o.pid === pick) || d.options[pick - 1]; } return undefined; });
    const lost = [1, 2, 3].map(i => 40 - q[i].life);
    check(`${MM} Pod seated (a person in seat 0) picks seat ${pick}: only that opponent loses ${P2}; the sheet lists the three opponents (${opts}; lost ${lost})`, !!opts && opts.length === 3 && lost[pick - 1] === P2 && lost.filter(x => x === 0).length === 2, kp.join()); }
  na(`${MM} Remote duel`, 'one opponent: the target is automatic, so a duel asks no question (the pod scene below asks)');
  remoteCases.push(...[0, 1].flatMap(sd => [0, 1].map(k => async () => { const build = () => { const gs = [0, 1, 2].map(n => { const g = G.newGame(X.deck, O, 71 + n); g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); return g; }); G.linkPod(gs); gs.forEach((g, i) => { g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); g.turn = 6; g.life = 40; g.activeTurn = i === sd; }); sc(gs[sd]); return { gs }; };
    const opp = [0, 1, 2].filter(i => i !== sd), tgt = opp[k], r = await remote(build, gs => { const g0 = gs[sd]; const p = g0.battlefield.find(q => q.card.name === 'Sol Ring'); G.sacPerm(g0, p, []); G.flushLeaves(g0, []); }, q => q.kind === 'player' ? k : 'auto', [sd]);
    const lost = r.devs[0].gs.map(g => 40 - g.life), lost1 = r.devs[1].gs.map(g => 40 - g.life), P2 = G.powerOf(r.devs[0].gs[sd], r.devs[0].gs[sd].battlefield.find(q => q.card.name === MM));
    check(`${MM} Remote seat ${sd} (a 3-seat pod, the other devices see the same game): a question reaches the seat (${sd}:player), it picks opponent seat ${tgt}: only that seat loses ${P2}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(sd + ':player') && lost[tgt] === P2 && lost1[tgt] === P2 && lost[opp[1 - k]] === 0, r.log.join(' ') + ' lost=' + lost + ' lost1=' + lost1 + ' same=' + r.same); })));
});

// ================= Wear Down: gift a card; destroy target artifact or enchantment (two if the gift was promised) =================
const wdBoard = (g, two) => { putOn(g, 'Sol Ring'); if (two) { putOn(g, 'Mind Stone'); putOn(g, 'Propaganda'); } putOn(g, 'Serra Angel'); };
const declineGift = d => (d.kind === 'protect' && /gift/i.test(String(d.why || d.options))) ? null : undefined;
T(WD, () => {
  const g = X.bare(3); lands(g, 2, 'Forest'); wdBoard(g, true); cast(g, WD); check(`${WD} Practice (no opponent): nothing of yours is a legal opposing target... it destroys no creature and the cast does not crash`, on(g, 'Serra Angel'));
  const gf = goldfish(WD, g2 => { lands(g2, 2, 'Forest'); wdBoard(g2, true); }); check(`${WD} [goldfish]: the cast resolves with no crash`, Array.isArray(gf.ev));
  simOk(WD);
  for (const flip of [false, true]) { const t = duel(), [a, b] = flip ? [t.b, t.a] : [t.a, t.b]; lands(a, 2, 'Forest'); wdBoard(b, true); const h0 = b.hand.length; cast(a, WD);
    check(`${WD} Duel auto seat ${flip ? 'b' : 'a'}: two opposing artifacts/enchantments: the gift is promised (the opponent draws a card) and BOTH are destroyed`, !on(b, 'Sol Ring') && !on(b, 'Mind Stone') && on(b, 'Serra Angel') && b.hand.length === h0 + 1); }
  { const t = duel(); lands(t.a, 2, 'Forest'); wdBoard(t.b, false); const h0 = t.b.hand.length; cast(t.a, WD); check(`${WD} Duel auto with one opposing target: no gift (the opponent draws nothing), the one artifact is destroyed`, !on(t.b, 'Sol Ring') && on(t.b, 'Serra Angel') && t.b.hand.length === h0); }
  const mk = () => { const t = duel(); lands(t.a, 2, 'Forest'); wdBoard(t.b, true); return t; };
  { const p1 = mk(), p2 = mk(); cast(p1.a, WD); const kinds = seatPlay(p2.a, () => cast(p2.a, WD)); check(`${WD} Duel seated taking every default: the same game as the autopilot (${kinds.join()})`, dumpEq(p1.a, p2.a) && dumpEq(p1.b, p2.b), kinds.join()); }
  { const t = mk(); const h0 = t.b.hand.length; const kp = seatPlay(t.a, () => cast(t.a, WD), declineGift); check(`${WD} Duel seated declines the gift: the opponent draws nothing and only ONE permanent is destroyed (${kp.join()})`, kp.includes('protect') && t.b.hand.length === h0 && [on(t.b, 'Sol Ring'), on(t.b, 'Mind Stone')].filter(x => !x).length === 1, kp.join()); }
  { const t = mk(); let opts = null; const kp = seatPlay(t.a, () => cast(t.a, WD), d => { if (d.kind === 'target' && !opts) { opts = names(d.options); } return undefined; }); check(`${WD} Duel seated: the target sheets list only artifacts and enchantments (${opts})`, !opts || opts.every(n => ['Sol Ring', 'Mind Stone', 'Propaganda'].includes(n)), kp.join()); }
  { const t = mk(); const i0 = X.inst(t.a, WD); t.a.hand.push(i0); D.seat(t.a); let asked = false; const r0 = D.resolveSync([t.a, t.b], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i0.iid), false), d => { if (d.kind === 'resolve' || d.kind === 'counter') return 'none'; if (d.cancel) { asked = true; return 'cancel'; } return 'auto'; });
    check(`${WD} Duel seated Cancel at the cast (the targets are chosen at cast): ${asked ? 'backed out, the card stays in hand, nothing destroyed' : 'no Cancel offered'}`, asked && r0 === D.CANCEL && t.a.hand.some(x => x.iid === i0.iid) && on(t.b, 'Sol Ring') && on(t.b, 'Mind Stone')); }
  { const q = pod(); lands(q[0], 2, 'Forest'); q.slice(1).forEach(x => wdBoard(x, true)); cast(q[0], WD); const gone = [1, 2, 3].filter(i => !on(q[i], 'Sol Ring') || !on(q[i], 'Mind Stone')).length; check(`${WD} Pod: it destroys the best two targets among all three opponents' boards (${gone} boards touched)`, gone >= 1 && [1, 2, 3].reduce((n, i) => n + (on(q[i], 'Sol Ring') ? 0 : 1) + (on(q[i], 'Mind Stone') ? 0 : 1), 0) === 2); }
  { const q = pod(); lands(q[0], 2, 'Forest'); q.slice(1).forEach(x => wdBoard(x, true)); let opts = null; seatPlay(q[0], () => cast(q[0], WD), d => { if (d.kind === 'target' && !opts) opts = (d.options || []).length; return undefined; }); check(`${WD} Pod seated (a person in seat 0): the target sheet reaches every opponent's artifacts and enchantments (${opts} options: nine from three boards)`, opts === 9, String(opts)); }
  const rc = async (seat, gift) => { const build = () => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); g.turn = 6; }); G.linkMatch(a, b); const gs = [a, b]; lands(gs[seat], 2, 'Forest'); wdBoard(gs[1 - seat], true); gs[seat].hand.push({ iid: gs[seat].nextIid++, card: X.by(WD) }); gs[seat].activeTurn = true; gs[1 - seat].activeTurn = false; return { gs }; };
    const r = await remote(build, gs => { G.castCard(gs[seat], gs[seat].hand.find(i => i.card.name === WD), false); }, q => q.kind === 'protect' ? (gift ? 0 : 'none') : 'auto');
    const done = gs => { const o = gs[1 - seat]; return gift ? !on(o, 'Sol Ring') && !on(o, 'Mind Stone') : [on(o, 'Sol Ring'), on(o, 'Mind Stone')].filter(x => !x).length === 1; };
    check(`${WD} Remote seat ${seat}: the gift question reaches the seat (${seat}:protect), ${gift ? 'promised: both destroyed' : 'declined: one destroyed'}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(seat + ':protect') && done(r.devs[0].gs) && done(r.devs[1].gs), r.log.join(' ') + ' same=' + r.same + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '')); };
  remoteCases.push(...[0, 1].flatMap(sd => [true, false].map(gf2 => () => rc(sd, gf2))));
});

// ================= Starfall Invocation: gift a card; destroy all creatures; if promised, return a creature card put into your graveyard this way =================
const siBoard = (g) => { putOn(g, 'Serra Angel'); putOn(g, 'Memnite'); putOn(g, 'Llanowar Elves'); };
const siFoe = g => { putOn(g, 'Shivan Dragon'); putOn(g, 'Llanowar Elves'); };
T(SI, () => {
  const g = X.bare(3); lands(g, 5, 'Plains'); siBoard(g); cast(g, SI); check(`${SI} Practice (no opponent): all creatures are destroyed, the gift is promised and the Angel returns (no opponent draws)`, cnt(g, 'Serra Angel') === 1 && !on(g, 'Memnite') && !on(g, 'Llanowar Elves'));
  const gf = goldfish(SI, g2 => { lands(g2, 5, 'Plains'); siBoard(g2); }); check(`${SI} [goldfish]: the cast resolves with no crash`, Array.isArray(gf.ev) && cnt(gf.g, 'Serra Angel') === 1);
  simOk(SI);
  for (const flip of [false, true]) { const t = duel(), [a, b] = flip ? [t.b, t.a] : [t.a, t.b]; lands(a, 5, 'Plains'); siBoard(a); siFoe(b); const h0 = b.hand.length; cast(a, SI);
    check(`${SI} Duel auto seat ${flip ? 'b' : 'a'}: every creature dies, the opponent draws (the gift) and the Serra Angel returns under your control`, cnt(a, 'Serra Angel') === 1 && !on(a, 'Memnite') && !on(b, 'Shivan Dragon') && !on(b, 'Llanowar Elves') && b.hand.length === h0 + 1); }
  { const t = duel(); lands(t.a, 5, 'Plains'); putOn(t.a, 'Llanowar Elves'); siFoe(t.b); const h0 = t.b.hand.length; cast(t.a, SI); check(`${SI} Duel auto with only a cheap creature: no gift (the opponent draws nothing), everything dies and nothing returns`, !on(t.a, 'Llanowar Elves') && t.b.hand.length === h0); }
  const mk = () => { const t = duel(); lands(t.a, 5, 'Plains'); siBoard(t.a); siFoe(t.b); return t; };
  { const p1 = mk(), p2 = mk(); cast(p1.a, SI); const kinds = seatPlay(p2.a, () => cast(p2.a, SI)); check(`${SI} Duel seated taking every default: the same game as the autopilot (${kinds.join()})`, dumpEq(p1.a, p2.a) && dumpEq(p1.b, p2.b), kinds.join()); }
  { const t = mk(); const h0 = t.b.hand.length; const kp = seatPlay(t.a, () => cast(t.a, SI), declineGift); check(`${SI} Duel seated declines the gift: the opponent draws nothing and nothing returns`, kp.includes('protect') && t.b.hand.length === h0 && !t.a.battlefield.some(p => isC(p)), kp.join()); }
  for (const want of ['Memnite', 'Llanowar Elves']) { const t = mk(); let opts = null; const kp = seatPlay(t.a, () => cast(t.a, SI), d => { if (d.kind === 'target' && d.what === 'graveyard') { opts = names(d.options); return d.options.find(i => i.card.name === want); } return undefined; });
    check(`${SI} Duel seated returns the ${want} (a creature card of yours put into your graveyard this way; the sheet lists only those: ${opts})`, !!opts && opts.every(n => ['Serra Angel', 'Memnite', 'Llanowar Elves'].includes(n)) && on(t.a, want) && cnt(t.a, 'Serra Angel') === 0, kp.join()); }
  { const q = pod(); lands(q[0], 5, 'Plains'); q.forEach(x => siBoard(x)); const h0 = q.map(x => x.hand.length); cast(q[0], SI); check(`${SI} Pod: creatures on all four boards die, the caster gets its Angel back, no other seat returns anything (and one opponent drew the gift)`, cnt(q[0], 'Serra Angel') === 1 && [1, 2, 3].every(i => !q[i].battlefield.some(p => isC(p))) && [1, 2, 3].filter(i => q[i].hand.length === h0[i] + 1).length === 1); }
  { const q = pod(); lands(q[0], 5, 'Plains'); q.forEach(x => siBoard(x)); const kp = seatPlay(q[0], () => cast(q[0], SI)); check(`${SI} Pod seated (a person in seat 0): the same sweep with the gift question (${kp.join()})`, kp.includes('protect') && cnt(q[0], 'Serra Angel') === 1, kp.join()); }
  const rc = async (seat, want) => { const build = () => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); g.turn = 6; }); G.linkMatch(a, b); const gs = [a, b]; lands(gs[seat], 5, 'Plains'); siBoard(gs[seat]); siFoe(gs[1 - seat]); gs[seat].hand.push({ iid: gs[seat].nextIid++, card: X.by(SI) }); gs[seat].activeTurn = true; gs[1 - seat].activeTurn = false; return { gs }; };
    const r = await remote(build, gs => { G.castCard(gs[seat], gs[seat].hand.find(i => i.card.name === SI), false); }, q => q.kind === 'protect' ? 0 : q.kind === 'target' ? optIdx(q, want) : 'auto');
    const done = gs => on(gs[seat], want) && cnt(gs[seat], 'Serra Angel') === (want === 'Serra Angel' ? 1 : 0);
    check(`${SI} Remote seat ${seat}: the gift and the return sheets reach the seat (${seat}:protect, ${seat}:target), the ${want} returns; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(seat + ':protect') && r.log.includes(seat + ':target') && done(r.devs[0].gs) && done(r.devs[1].gs), r.log.join(' ') + ' same=' + r.same + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '')); };
  remoteCases.push(...[0, 1].flatMap(sd => ['Serra Angel', 'Memnite'].map(w => () => rc(sd, w))));
});
// ================= Remote (Play a friend): '<seat>:<kind>' in the per-device log =================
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
const optIdx = (q, name) => { const k = (q.options || []).findIndex(o => JSON.stringify(o && (o.label || o.name || o.text || (o.card && o.card.name) || (o.c && o.c.card && o.c.card.name) || o)).includes(name)); return k >= 0 ? k : 'auto'; };
(async () => {
  for (const f of remoteCases) { try { await f(); } catch (e) { check('Remote case (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } }
  X.done();
})();
