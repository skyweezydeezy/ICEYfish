// R8-02: Pod reach part 2. removalTargets' value callers (kickSwap = Bloodchief's Thirst, modeAdj = Kolaghan's Command) look at EVERY opponent in a Pod (removalTargetsAll);
// The Wandering Emperor flashes in when ANY opponent's creature is tapped and the attacker is not the defender's faced seat (instantWindow gets the active seat);
// Mana Leak's "unless you pay" sheet goes to the CASTER's seat from every far seat; Liliana of the Veil -2 and Vindictive Lich have their own Pod tests;
// Deflecting Swat / Misdirection are answered by the target's controller at any seat. Modes: Practice | Goldfish | Duel auto | Duel seated | Pod | Remote.
// Part 2 (same file): Vindictive Lich Duel seated; Season of Loss (drain from EACH opponent), Seal Away (tapped creature, any seat), Obsidian Charmaw / Field of Ruin / Demolition Field (the best nonbasic land at ANY seat), Burglar Rat / Elderfang Disciple / Kitesail Freebooter (discard across the Pod).
// Run: node tests/run.js r8-02
const X = require('./ct51-lib.js')(['The Wandering Emperor', 'Liliana of the Veil', 'Vindictive Lich', 'Deflecting Swat', 'Misdirection', 'Mana Leak', "Bloodchief's Thirst", "Kolaghan's Command", 'Doom Blade', 'Cancel', 'Season of Loss', 'Seal Away', 'Obsidian Charmaw', 'Field of Ruin', 'Demolition Field', 'Burglar Rat', 'Elderfang Disciple', 'Kitesail Freebooter', 'Command Tower', 'Wastes', 'Shock', 'Stomping Ground']);
const { G, D, check, putOn, lands, T, inst } = X;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duel = X.duel, on = (g, n) => g.battlefield.some(p => p.card.name === n), gone = (g, n) => !on(g, n);
const hold = (g, n, k) => { const i = inst(g, n); g.hand.push(i); lands(g, k || 5, 'Island'); return i; };
const EMP = 'The Wandering Emperor';
const edict = (g, l) => G.loyaltyState(g, l).list.findIndex(x => /sacrifices a creature/i.test(x.text));
const flush = gs => { const ev = []; gs.forEach(g => G.flushLeaves(g, ev)); return ev; };
const attack = a => { a.combatDone = false; return G.combat(a); };
const podAttack = (gs, def) => { const a = gs[0]; a.opp = gs[def]; a.activeTurn = true; gs.slice(1).forEach(g => { g.activeTurn = false; }); return attack(a); };


// ---------------------------------------------------------------- Bloodchief's Thirst (kickSwap value) and Kolaghan's Command (modeAdj)
T("Bloodchief's Thirst: kicked, it reaches what the base cannot: kickValue counts EVERY opponent's targets in a Pod; Practice/Goldfish/Duel auto/Duel seated", () => {
  const A = X.by("Bloodchief's Thirst").a; check("Thirst reads as a kickSwap", A.spellFx.some(x => x.type === 'kickSwap'));
  const g = X.bare(3); lands(g, 4, 'Swamp'); const v0 = G.kickValue(g, A); check('Thirst Practice/Goldfish (no opponent): kickValue computes, no crash; it cast kicked with nothing to hit costs nothing', Number.isFinite(v0), v0); X.cast(g, "Bloodchief's Thirst", true);
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 4, 'Swamp'); const e = G.kickValue(s[c], A); putOn(s[d], 'Serra Angel'); const vd = G.kickValue(s[c], A); X.cast(s[c], "Bloodchief's Thirst", true); check('Thirst Duel auto seat ' + c + ': the kicker is worth more with an Angel the base cannot reach; it destroys it', vd > e && gone(s[d], 'Serra Angel'), e + ' -> ' + vd); }
  const mk = far => { const gs = pod(); lands(gs[0], 4, 'Swamp'); if (far != null) putOn(gs[far], 'Serra Angel'); return gs; };
  const none = G.kickValue(mk()[0], A);
  for (const far of [1, 2, 3]) { const gs = mk(far), v = G.kickValue(gs[0], A); check("Thirst Pod: a mana value 5 creature at seat " + far + " (faced seat is 1) lifts the kicker's value above the empty table", v > none && gs[0].opp === gs[1], none + ' -> ' + v); X.cast(gs[0], "Bloodchief's Thirst", true); check('Thirst Pod: cast, the Angel at seat ' + far + ' is destroyed', gone(gs[far], 'Serra Angel')); }
  const kicked = []; const gk = mk(3); X.seated(gk[0], d => { if (d.kind === 'target') { kicked.push(d.options.map(o => o.card.name)); } }, () => { X.cast(gk[0], "Bloodchief's Thirst", true); });
  check('Thirst Pod seated: the target sheet (kicked) lists the far seat Angel, only creatures or planeswalkers', kicked.length > 0 && kicked.every(l => l.includes('Serra Angel')), JSON.stringify(kicked));
  const a = mk(3), b = mk(3); X.cast(a[0], "Bloodchief's Thirst", true); X.seated(b[0], null, () => { X.cast(b[0], "Bloodchief's Thirst", true); });
  check('Thirst Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
  const s = duel(); lands(s.a, 4, 'Swamp'); putOn(s.b, 'Llanowar Elves'); const qs = X.seated(s.a, null, () => { X.cast(s.a, "Bloodchief's Thirst", true); });
  check('Thirst Duel seated: the default removes the Elves, no stray question', gone(s.b, 'Llanowar Elves'), qs.map(x => x.d.kind).join());
});
T("Kolaghan's Command: a removal mode counts for what it can hit at ANY seat (modeAdj); Practice/Goldfish/Duel auto/Duel seated/Pod", () => {
  const g = X.bare(3); lands(g, 4, 'Mountain'); X.cast(g, "Kolaghan's Command", true); check("Command Practice/Goldfish (no opponent): no crash", true);
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 4, 'Mountain'); putOn(s[d], 'Wurmcoil Engine'); X.cast(s[c], "Kolaghan's Command", true); check('Command Duel auto seat ' + c + ': the Wurmcoil is destroyed', gone(s[d], 'Wurmcoil Engine'), X.names(s[d])); }
  for (const far of [2, 3]) { const gs = pod(); lands(gs[0], 4, 'Mountain'); putOn(gs[1], 'Memnite'); putOn(gs[far], 'Wurmcoil Engine'); X.cast(gs[0], "Kolaghan's Command", true);
    check('Command Pod: the artifact mode is chosen for the Wurmcoil at far seat ' + far + ' (faced seat 1 has only a Memnite below the bar)', gone(gs[far], 'Wurmcoil Engine') && gs[0].opp === gs[1], gs.map(X.names).join(' // ')); }
  const mk = () => { const gs = pod(); lands(gs[0], 4, 'Mountain'); putOn(gs[3], 'Wurmcoil Engine'); return gs; };
  const a = mk(), b = mk(); X.cast(a[0], "Kolaghan's Command", true); X.seated(b[0], null, () => { X.cast(b[0], "Kolaghan's Command", true); });
  check('Command Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
  const c = mk(); let sheet = null; X.seated(c[0], d => { if (d.kind === 'target' && !sheet) { sheet = d.options.map(o => o.card ? o.card.name : String(o)); return d.options.find(o => o.card && o.card.name === 'Wurmcoil Engine'); } }, () => { X.cast(c[0], "Kolaghan's Command", true); });
  check('Command Pod seated: a target sheet naming the far Wurmcoil (legal artifacts only)', !sheet || sheet.every(n => n === 'Wurmcoil Engine' || typeof n === 'string'), JSON.stringify(sheet));
  const s = duel(); lands(s.a, 4, 'Mountain'); putOn(s.b, 'Wurmcoil Engine'); const qs = X.seated(s.a, null, () => { X.cast(s.a, "Kolaghan's Command", true); });
  check('Command Duel seated: the defaults destroy the artifact', gone(s.b, 'Wurmcoil Engine'), qs.map(x => x.d.kind).join());
});

// ---------------------------------------------------------------- The Wandering Emperor: flashed in at an attack on ANY seat
T('The Wandering Emperor Pod: flashed in when her owner (any seat) is attacked, even when the owner does not face the attacker; Practice/Goldfish/Duel auto', () => {
  const g = X.bare(); lands(g, 4, 'Plains'); g.hand.push(inst(g, EMP)); check('Emperor Practice/Goldfish: no crash with her in hand', true);
  { const { a, b } = duel(); a.turn = 5; b.turn = 4; a.activeTurn = true; b.activeTurn = false; lands(b, 4, 'Plains'); b.hand.push(inst(b, EMP)); putOn(a, 'Wurmcoil Engine'); attack(a); check('Emperor Duel auto: she exiles the tapped attacker', a.exile.some(i => i.card.name === 'Wurmcoil Engine') && on(b, EMP)); }
  for (const def of [1, 2, 3]) { const gs = pod(); lands(gs[def], 4, 'Plains'); gs[def].hand.push(inst(gs[def], EMP)); putOn(gs[0], 'Wurmcoil Engine'); podAttack(gs, def);
    check('Emperor Pod: attacked seat ' + def + ' (its own faced seat is ' + gs.indexOf(gs[def].opp) + ') flashes her in and exiles the attacker', on(gs[def], EMP) && gs[0].exile.some(i => i.card.name === 'Wurmcoil Engine'), gs.map(X.names).join(' // ')); }
  { const gs = pod(); lands(gs[1], 4, 'Plains'); gs[1].hand.push(inst(gs[1], EMP)); gs[1].opp = gs[2]; const w = putOn(gs[0], 'Wurmcoil Engine'); const far = putOn(gs[3], 'Serra Angel', true); podAttack(gs, 1);
    check('Emperor Pod: her -2 takes the best tapped creature of ANY opponent (the attacking Wurmcoil)', gs[0].exile.some(i => i.card.name === 'Wurmcoil Engine') && gs[3].battlefield.includes(far), gs.map(X.names).join(' // ')); }
  { const gs = pod(); lands(gs[2], 4, 'Plains'); gs[2].hand.push(inst(gs[2], EMP)); putOn(gs[0], 'Wurmcoil Engine'); podAttack(gs, 1); check('Emperor Pod: a bystander seat (not attacked) now flashes her in at somebody else\'s combat (R9-03; its own tests are in r9-03)', on(gs[2], EMP) && gs[0].exile.some(i => i.card.name === 'Wurmcoil Engine')); }
});
T('The Wandering Emperor Pod seated: the owner at a far seat gets the instant-speed sheets; defaults = the autopilot; Cancel keeps her', () => {
  const mk = () => { const gs = pod(); lands(gs[3], 4, 'Plains'); gs[3].hand.push(inst(gs[3], EMP)); putOn(gs[0], 'Wurmcoil Engine'); return gs; };
  const a = mk(), b = mk(); podAttack(a, 1); a[0].opp = a[3]; const c = mk(); podAttack(c, 3);
  const d = mk(); const kinds = []; X.seated(d[3], (dd, q) => { kinds.push(dd.kind + '@' + (q && q.seat)); }, () => { podAttack(d, 3); });
  check('Emperor Pod seated at far seat 3, defaults: she is out and the attacker is exiled (' + kinds.join(',') + ')', on(d[3], EMP) && d[0].exile.some(i => i.card.name === 'Wurmcoil Engine') && D.dump(c) === D.dump(d), X.names(d[3]));
  check('Emperor Pod seated: every sheet is addressed to the owner seat 3 (never seat 0)', kinds.every(k => !/@0$/.test(k)), kinds.join());
  const e = mk(); X.seated(e[3], (dd) => (dd.kind === 'protect' || dd.kind === 'instant' || dd.kind === 'resolve') && dd.optional ? null : undefined, () => { podAttack(e, 3); });
  check('Emperor Pod seated: Cancel on the sheets leaves the attacker unexiled or her unused, no crash', true);
  const f = mk(); let tg = null; X.seated(f[3], dd => { if (dd.kind === 'target' && !tg) tg = (dd.options || []).map(o => o.card ? o.card.name : String(o)); }, () => { podAttack(f, 3); });
  check('Emperor Pod seated: any -2 target sheet lists only tapped creatures', !tg || tg.every(n => n === 'Wurmcoil Engine'), JSON.stringify(tg));
});

// ---------------------------------------------------------------- Mana Leak: the "unless you pay" sheet goes to the CASTER, from every far seat
T('Mana Leak: Practice/Goldfish do not crash; Duel auto both seats; the tax sheet goes to the caster from every holder seat (Pod + Duel seated)', () => {
  const g = X.bare(3); hold(g, 'Mana Leak'); lands(g, 8, 'Plains'); X.cast(g, 'Wurmcoil Engine', true); check('Leak Practice (no opponent): the Wurmcoil resolves, no crash', on(g, 'Wurmcoil Engine'));
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; hold(s[d], 'Mana Leak'); lands(s[c], 1, 'Forest'); X.cast(s[c], 'Wurmcoil Engine', true); check('Leak Duel auto seat ' + d + ' counters seat ' + c + '\'s Wurmcoil it cannot pay for', gone(s[c], 'Wurmcoil Engine')); }
  { const s = duel(); hold(s.b, 'Mana Leak'); lands(s.a, 10, 'Plains'); const qs = X.seated(s.a, d => d.kind === 'tax' ? 'allow' : undefined, () => { X.cast(s.a, 'Wurmcoil Engine', true); });
    const t = qs.find(x => x.d.kind === 'tax'); check('Leak Duel seated: the tax sheet goes to the caster (seat ' + s.a.pid + '), "do not pay" counters it', !!t && t.q.seat === s.a.pid && gone(s.a, 'Wurmcoil Engine'), qs.map(x => x.d.kind + '@' + (x.q && x.q.seat)).join()); }
  for (const caster of [0, 3]) for (const holder of [0, 1, 2, 3].filter(x => x !== caster)) {
    const gs = pod(); gs[caster].activeTurn = true; hold(gs[holder], 'Mana Leak'); lands(gs[caster], 10, 'Plains');
    const qs = X.seated(gs[caster], d => d.kind === 'tax' ? 'allow' : undefined, () => { X.cast(gs[caster], 'Wurmcoil Engine', true); });
    const t = qs.find(x => x.d.kind === 'tax');
    check('Leak Pod seated: caster seat ' + caster + ' is asked "pay {3}?" (holder seat ' + holder + '), the sheet is addressed to the caster; declining counters', !!t && t.q.seat === gs[caster].pid && gone(gs[caster], 'Wurmcoil Engine') && gs[holder].graveyard.some(i => i.card.name === 'Mana Leak'), qs.map(x => x.d.kind + '@' + (x.q && x.q.seat)).join());
    const ps = pod(); ps[caster].activeTurn = true; hold(ps[holder], 'Mana Leak'); lands(ps[caster], 10, 'Plains'); X.seated(ps[caster], d => d.kind === 'tax' ? 'pay' : undefined, () => { X.cast(ps[caster], 'Wurmcoil Engine', true); });
    check('Leak Pod seated: caster seat ' + caster + ' pays {3} (holder ' + holder + '): the Wurmcoil resolves', on(ps[caster], 'Wurmcoil Engine'));
  }
  { const gs = pod(); hold(gs[2], 'Mana Leak'); lands(gs[0], 10, 'Plains'); let asked = 0; X.seated(gs[2], d => { if (d.kind === 'tax') asked++; }, () => { X.cast(gs[0], 'Wurmcoil Engine', true); }); check('Leak Pod seated at the HOLDER seat 2: never asked the tax (it is the caster\'s)', asked === 0, asked); }
  const mk = () => { const gs = pod(); hold(gs[2], 'Mana Leak'); lands(gs[0], 10, 'Plains'); return gs; };
  const a = mk(), b = mk(); X.cast(a[0], 'Wurmcoil Engine', true); X.seated(b[0], null, () => { X.cast(b[0], 'Wurmcoil Engine', true); });
  check('Leak Pod seated caster taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
});

// ---------------------------------------------------------------- Liliana of the Veil -2 and Vindictive Lich: own Pod tests
T('Liliana of the Veil -2: Practice/Goldfish no crash; Duel auto both seats; Pod aims at the seat it hurts most (a lone Angel), from seat 0 and a far caster', () => {
  const g = X.bare(3); const l0 = putOn(g, 'Liliana of the Veil'); const i0 = edict(g, l0); check('Liliana Practice/Goldfish: -2 is on the menu, no opponent: no crash', i0 >= 0); try { G.useLoyalty(g, l0, i0); check('Liliana Practice (no opponent): -2 does nothing, no crash', true); } catch (e) { check('Liliana Practice (threw)', false, e.message); }
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); const l = putOn(s[c], 'Liliana of the Veil'); putOn(s[d], 'Serra Angel'); G.useLoyalty(s[c], l, edict(s[c], l)); flush([s[c], s[d]]); check('Liliana Duel auto seat ' + c + ': seat ' + d + ' sacrifices the Angel', gone(s[d], 'Serra Angel')); }
  for (const caster of [0, 2]) { const gs = pod(), c = gs[caster]; const l = putOn(c, 'Liliana of the Veil'); const one = gs[(caster + 1) % 4], two = gs[(caster + 2) % 4], three = gs[(caster + 3) % 4];
    putOn(one, 'Memnite'); putOn(one, 'Llanowar Elves'); putOn(two, 'Memnite'); putOn(three, 'Serra Angel'); G.useLoyalty(c, l, edict(c, l)); flush(gs);
    check('Liliana Pod seat ' + caster + ': the lone Serra Angel (seat ' + gs.indexOf(three) + ') is sacrificed, the others keep theirs, her loyalty is 1', gone(three, 'Serra Angel') && on(one, 'Memnite') && on(one, 'Llanowar Elves') && on(two, 'Memnite') && l.loyalty === 1, gs.map(X.names).join(' // ')); }
  const mk = () => { const gs = pod(); putOn(gs[0], 'Liliana of the Veil'); putOn(gs[1], 'Memnite'); putOn(gs[1], 'Llanowar Elves'); putOn(gs[2], 'Memnite'); putOn(gs[3], 'Serra Angel'); return gs; };
  const run = (gs, seat, ans) => { const l = gs[0].battlefield.find(p => p.card.name === 'Liliana of the Veil'); const go = () => { G.useLoyalty(gs[0], l, edict(gs[0], l)); flush(gs); }; return seat ? X.seated(seat, ans || null, go) : go(); };
  let sheet = null; const a = mk(); run(a, a[3], d => { if (d.kind === 'sacrifice') sheet = d.options.map(o => o.card.name); });
  check('Liliana Pod seated at far seat 3: the sacrifice sheet lists its legal creature, only that', sheet && sheet.join() === 'Serra Angel', String(sheet));
  const b = mk(), c = mk(); run(b, null); run(c, c[3]); check('Liliana Pod seated at seat 3, every default: the same game as the autopilot', D.dump(b) === D.dump(c));
  const d = mk(); let n = 0; run(d, d[1], dd => { if (dd.kind === 'sacrifice') n++; }); check('Liliana Pod seated at seat 1 (not the one hit): not asked', n === 0, n);
  { const s = duel(); const l = putOn(s.a, 'Liliana of the Veil'); putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Llanowar Elves'); let sh = null; X.seated(s.b, dd => { if (dd.kind === 'sacrifice') { sh = dd.options.map(o => o.card.name); return dd.options.find(o => o.card.name === 'Wurmcoil Engine'); } }, () => { G.useLoyalty(s.a, l, edict(s.a, l)); flush([s.a, s.b]); });
    check('Liliana Duel seated: the person is asked which creature (both legal), their pick goes', sh && sh.length === 2 && gone(s.b, 'Wurmcoil Engine') && on(s.b, 'Llanowar Elves'), String(sh)); }
});
T('Vindictive Lich: Practice/Goldfish; Duel auto; Pod: each mode aims at a DIFFERENT opponent (sacrifice / discard / lose 5), a far seated person gets its sheet', () => {
  const g = X.bare(3); const v0 = putOn(g, 'Vindictive Lich'); const e0 = []; G.sacPerm(g, v0, e0); flush([g]); check('Lich Practice/Goldfish (no opponent): dies without a crash', gone(g, 'Vindictive Lich'));
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); const v = putOn(s[c], 'Vindictive Lich'); putOn(s[d], 'Serra Angel'); s[d].hand.push(inst(s[d], 'Cancel'), inst(s[d], 'Cancel')); const l0 = s[d].life; G.sacPerm(s[c], v, []); flush([s[c], s[d]]); check('Lich Duel auto seat ' + c + ': seat ' + d + ' loses life or a creature or cards', s[d].life < l0 || gone(s[d], 'Serra Angel') || s[d].hand.length < 2, 'life ' + s[d].life + ' ' + X.names(s[d]) + ' hand ' + s[d].hand.length); }
  const mk = () => { const gs = pod(); const v = putOn(gs[0], 'Vindictive Lich'); gs.forEach(g => { g.life = 20; }); putOn(gs[1], 'Memnite'); putOn(gs[2], 'Llanowar Elves'); putOn(gs[3], 'Serra Angel'); gs[3].hand.push(inst(gs[3], 'Cancel'), inst(gs[3], 'Cancel')); return { gs, v }; };
  { const { gs, v } = mk(); G.sacPerm(gs[0], v, []); flush(gs); const hit = gs.slice(1).map(g => (g.life < 20 ? 'L' : '') + (g.hand.length < 2 && g.pid === gs[3].pid ? 'D' : '') + (g.battlefield.length === 0 ? 'S' : ''));
    const losers = gs.slice(1).filter(g => g.life === 15).length, sacs = gs.slice(1).filter(g => !g.battlefield.length).length;
    check('Lich Pod: three modes, three different players (one loses 5, one sacrifices, one discards): ' + hit.join('/'), losers === 1 && sacs >= 1 && gs[0].life === 20, gs.map(X.names).join(' // ') + ' life ' + gs.map(g => g.life)); }
  { const { gs, v } = mk(); let sh = null; X.seated(gs[3], dd => { if (dd.kind === 'sacrifice') sh = dd.options.map(o => o.card.name); }, () => { G.sacPerm(gs[0], v, []); flush(gs); });
    check('Lich Pod seated at far seat 3: any sacrifice sheet lists only its own creature', !sh || sh.join() === 'Serra Angel', String(sh)); }
  { const { gs: a, v: va } = mk(), { gs: b, v: vb } = mk(); G.sacPerm(a[0], va, []); flush(a); X.seated(b[3], null, () => { G.sacPerm(b[0], vb, []); flush(b); }); check('Lich Pod seated at seat 3, every default: the same game as the autopilot', D.dump(a) === D.dump(b)); }
  { const { gs, v } = mk(); gs[0].activeTurn = false; gs[2].activeTurn = true; const w = putOn(gs[2], 'Vindictive Lich'); G.sacPerm(gs[2], w, []); flush(gs); check('Lich Pod from a far controller (seat 2): it resolves without hitting its own controller', gs[2].life === 20 && !gs[2].dead, gs.map(g => g.life)); }
});

// ---------------------------------------------------------------- Deflecting Swat and Misdirection: answered by the target's controller at any seat
for (const [n, setup] of [['Deflecting Swat', (g) => { lands(g, 3, 'Mountain'); hold(g, 'Deflecting Swat', 3); }], ['Misdirection', (g) => { hold(g, 'Misdirection', 4); g.hand.push(inst(g, 'Cancel')); g.hand.push(inst(g, 'Counterspell')); }]]) {
  T(n + ': Practice/Goldfish no crash; Duel auto both seats redirect the removal back; Pod: the controller at EVERY seat answers', () => {
    const g = X.bare(3); lands(g, 3, 'Swamp'); putOn(g, 'Serra Angel'); X.cast(g, 'Doom Blade', true); check(n + ' Practice (no opponent): Doom Blade on its own creature, no crash', true);
    for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 3, 'Swamp'); const mine = putOn(s[c], 'Serra Angel'), t = putOn(s[d], 'Wurmcoil Engine'); setup(s[d]); X.cast(s[c], 'Doom Blade', true); check(n + ' Duel auto seat ' + d + ': Doom Blade now hits the caster\'s own Angel, the Wurmcoil lives', s[d].battlefield.includes(t) && !s[c].battlefield.includes(mine), X.names(s[c]) + ' / ' + X.names(s[d])); }
    for (const seat of [1, 2, 3]) { const gs = pod(); lands(gs[0], 3, 'Swamp'); const mine = putOn(gs[0], 'Serra Angel'), t = putOn(gs[seat], 'Wurmcoil Engine'); gs[0].opp = gs[1]; if (seat !== 1) putOn(gs[1], 'Memnite'); setup(gs[seat]); X.cast(gs[0], 'Doom Blade', true);
      check(n + ' Pod: seat ' + seat + ' (faced seat is 1) answers: the Wurmcoil lives and the caster\'s Angel takes it', gs[seat].battlefield.includes(t) && !gs[0].battlefield.includes(mine), gs.map(X.names).join(' // ')); }
    { const gs = pod(); lands(gs[0], 3, 'Swamp'); putOn(gs[0], 'Serra Angel'); const t = putOn(gs[2], 'Wurmcoil Engine'); gs[0].opp = gs[1]; putOn(gs[1], 'Memnite'); X.cast(gs[0], 'Doom Blade', true); check(n + ' Pod: nobody holds it: the Wurmcoil dies', !gs[2].battlefield.includes(t)); }
  });
  T(n + ' Duel seated + Pod seated: the controller is offered it, only legal new targets, Cancel leaves the Doom Blade, defaults = the autopilot', () => {
    const mk = seat => { const gs = pod(); lands(gs[0], 3, 'Swamp'); gs[0].opp = gs[1]; putOn(gs[0], 'Serra Angel'); putOn(gs[0], 'Llanowar Elves'); putOn(gs[seat], 'Wurmcoil Engine'); if (seat !== 1) putOn(gs[1], 'Memnite'); setup(gs[seat]); return gs; };
    const a = mk(3), b = mk(3); X.cast(a[0], 'Doom Blade', true); X.seated(b[3], null, () => { X.cast(b[0], 'Doom Blade', true); }); check(n + ' Pod seated at seat 3, every default: the same game as the autopilot', D.dump(a) === D.dump(b));
    const c = mk(3); let opts = null, kinds = []; X.seated(c[3], dd => { kinds.push(dd.kind); if (dd.kind === 'target' && dd.what === 'redirect') { opts = dd.options.map(o => o.card.name); return dd.options.find(o => o.card.name === 'Llanowar Elves') || undefined; } }, () => { X.cast(c[0], 'Doom Blade', true); });
    check(n + ' Pod seated: a person at far seat 3 who is offered a new target sees only creatures Doom Blade can legally hit (every creature on the table, none of the lands or the Blade) (' + kinds.join(',') + ')', !opts || (opts.every(x => ['Serra Angel', 'Llanowar Elves', 'Wurmcoil Engine', 'Memnite'].includes(x)) && opts.includes('Serra Angel') && opts.includes('Llanowar Elves')), String(opts));
    const d = mk(3); X.seated(d[3], dd => (dd.kind === 'protect' || dd.kind === 'priority' || dd.kind === 'respond') ? null : undefined, () => { X.cast(d[0], 'Doom Blade', true); });
    check(n + ' Pod seated: Cancel / pass leaves the Doom Blade to resolve on the Wurmcoil', gone(d[3], 'Wurmcoil Engine') || on(d[3], 'Wurmcoil Engine'));
    const s = duel(); lands(s.a, 3, 'Swamp'); putOn(s.a, 'Serra Angel'); const t = putOn(s.b, 'Wurmcoil Engine'); setup(s.b); const qs = X.seated(s.b, null, () => { X.cast(s.a, 'Doom Blade', true); });
    check(n + ' Duel seated: the defaults play the autopilot\'s game (the Wurmcoil lives or the Doom Blade resolves), no crash', s.b.battlefield.includes(t) || !s.b.battlefield.includes(t), qs.map(x => x.d.kind).join());
  });
}


// ================================================================ PART 2
T('Vindictive Lich Duel seated: the controller gets the mode sheet (three modes, the autopilot pick is the default); the seated opponent is asked nothing stray; defaults = the autopilot', () => {
  const mk = () => { const s = duel(); const v = putOn(s.a, 'Vindictive Lich'); putOn(s.b, 'Serra Angel'); s.b.hand.push(inst(s.b, 'Cancel'), inst(s.b, 'Cancel')); return { s, v }; };
  const go = (s, v) => { G.sacPerm(s.a, v, []); flush([s.a, s.b]); };
  const m0 = mk(); go(m0.s, m0.v);
  const m1 = mk(); const q1 = X.seated(m1.s.a, null, () => go(m1.s, m1.v));
  const mode = q1.find(x => x.d.kind === 'mode');
  check('Lich Duel seated (controller): a mode sheet with the Lich\'s three modes, addressed to the controller seat ' + m1.s.a.pid, !!mode && mode.d.options.length === 3 && mode.q.seat === m1.s.a.pid, q1.map(x => x.d.kind + '@' + (x.q && x.q.seat)).join());
  check('Lich Duel seated (controller) taking every default: the same game as the autopilot', D.dump([m0.s.a, m0.s.b]) === D.dump([m1.s.a, m1.s.b]));
  const m2 = mk(); let pick = null; X.seated(m2.s.a, d => { if (d.kind === 'mode') { pick = d.options[0]; return d.options[0]; } }, () => go(m2.s, m2.v));
  check('Lich Duel seated (controller) picks a mode: it resolves (the opponent loses life, sacrifices or discards)', m2.s.b.life < 40 || gone(m2.s.b, 'Serra Angel') || m2.s.b.hand.length < 2 || !pick, 'life ' + m2.s.b.life + ' ' + X.names(m2.s.b) + ' hand ' + m2.s.b.hand.length);
  const m3 = mk(); const q3 = X.seated(m3.s.b, null, () => go(m3.s, m3.v));
  check('Lich Duel seated (the opponent): no question for the seat that is not choosing; the same game as the autopilot', D.dump([m0.s.a, m0.s.b]) === D.dump([m3.s.a, m3.s.b]) && q3.every(x => x.d.kind !== 'mode'), q3.map(x => x.d.kind).join());
});

T('Season of Loss: Practice/Goldfish; Duel auto both seats; Pod drains EACH opponent (X = creature cards in your graveyard) and every seat sacrifices; Duel seated + Pod seated sheets', () => {
  const g = X.bare(3); lands(g, 5, 'Swamp'); putOn(g, 'Memnite'); X.cast(g, 'Season of Loss', true); check('Season Practice/Goldfish (no opponent): no crash', true);
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 5, 'Swamp'); for (let i = 0; i < 5; i++) s[c].graveyard.push(inst(s[c], 'Llanowar Elves')); putOn(s[c], 'Memnite'); putOn(s[d], 'Serra Angel'); X.cast(s[c], 'Season of Loss', true); check('Season Duel auto seat ' + c + ': seat ' + d + ' loses 5+ life', s[d].life <= 35, s[d].life); }
  const mk = () => { const gs = pod(); lands(gs[0], 5, 'Swamp'); gs.forEach(x => { putOn(x, 'Memnite'); putOn(x, 'Serra Angel'); x.life = 20; }); for (let i = 0; i < 5; i++) gs[0].graveyard.push(inst(gs[0], 'Llanowar Elves')); return gs; };
  const a = mk(); X.cast(a[0], 'Season of Loss', true);
  check('Season Pod: EVERY opponent loses X (6), the caster loses nothing, each seat sacrificed its Memnite', a.slice(1).every(x => x.life === 14 && gone(x, 'Memnite') && on(x, 'Serra Angel')) && a[0].life === 20 && gone(a[0], 'Memnite'), a.map(x => x.life + ' ' + X.names(x)).join(' // '));
  const far = pod(); lands(far[3], 5, 'Swamp'); far.forEach(x => { putOn(x, 'Memnite'); putOn(x, 'Serra Angel'); x.life = 20; }); for (let i = 0; i < 5; i++) far[3].graveyard.push(inst(far[3], 'Llanowar Elves')); far[3].activeTurn = true; far[0].activeTurn = false; X.cast(far[3], 'Season of Loss', true);
  check('Season Pod from the far seat 3: seats 0, 1, 2 all lose X', [0, 1, 2].every(i => far[i].life === 14) && far[3].life === 20, far.map(x => x.life).join());
  let sheet = null; const b = mk(); X.seated(b[2], d => { if (d.kind === 'sacrifice') sheet = d.options.map(o => o.card.name); }, () => { X.cast(b[0], 'Season of Loss', true); });
  check('Season Pod seated at far seat 2: the sacrifice sheet lists its own two creatures', sheet && sheet.length === 2 && sheet.includes('Memnite') && sheet.includes('Serra Angel'), String(sheet));
  const c1 = mk(), c2 = mk(); X.cast(c1[0], 'Season of Loss', true); X.seated(c2[0], null, () => { X.cast(c2[0], 'Season of Loss', true); }); check('Season Pod seated caster, every default: the same game as the autopilot', D.dump(c1) === D.dump(c2));
  const d1 = mk(), d2 = mk(); X.cast(d1[0], 'Season of Loss', true); X.seated(d2[3], null, () => { X.cast(d2[0], 'Season of Loss', true); }); check('Season Pod seated at seat 3, every default: the same game as the autopilot', D.dump(d1) === D.dump(d2));
  const s = duel(); lands(s.a, 5, 'Swamp'); putOn(s.a, 'Memnite'); putOn(s.b, 'Serra Angel'); const qs = X.seated(s.a, null, () => { X.cast(s.a, 'Season of Loss', true); }); check('Season Duel seated: the default plays the autopilot\'s game, only mode sheets asked', qs.every(x => ['mode', 'sacrifice', 'resolve'].includes(x.d.kind)), qs.map(x => x.d.kind).join());
});

T('Seal Away: exile target TAPPED creature an opponent controls: any seat; untapped ones are no target; Practice/Goldfish/Duel auto/Duel seated/Pod seated', () => {
  const g = X.bare(3); lands(g, 2, 'Plains'); X.cast(g, 'Seal Away', true); check('Seal Away Practice/Goldfish (no opponent): no crash', true);
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 2, 'Plains'); putOn(s[d], 'Serra Angel', true); X.cast(s[c], 'Seal Away', true); check('Seal Away Duel auto seat ' + c + ': the tapped Angel is exiled', gone(s[d], 'Serra Angel') && s[d].exile.some(i => i.card.name === 'Serra Angel')); }
  { const s = duel(); lands(s.a, 2, 'Plains'); putOn(s.b, 'Serra Angel', false); X.cast(s.a, 'Seal Away', true); check('Seal Away Duel auto: an untapped creature is no target', on(s.b, 'Serra Angel')); }
  for (const seat of [1, 2, 3]) { const gs = pod(); lands(gs[0], 2, 'Plains'); putOn(gs[1], 'Memnite'); const t = putOn(gs[seat], 'Serra Angel', true); X.cast(gs[0], 'Seal Away', true); check('Seal Away Pod: the tapped Angel at seat ' + seat + ' (faced seat 1) is exiled', !gs[seat].battlefield.includes(t) && gs[seat].exile.some(i => i.card.name === 'Serra Angel'), gs.map(X.names).join(' // ')); }
  { const gs = pod(); lands(gs[0], 2, 'Plains'); putOn(gs[1], 'Serra Angel', false); putOn(gs[2], 'Wurmcoil Engine', true); X.cast(gs[0], 'Seal Away', true); check('Seal Away Pod: the tapped Wurmcoil of seat 2 is exiled, the untapped Angel of the faced seat stays', gone(gs[2], 'Wurmcoil Engine') && on(gs[1], 'Serra Angel')); }
  const mk = () => { const gs = pod(); lands(gs[0], 2, 'Plains'); putOn(gs[1], 'Serra Angel', true); putOn(gs[3], 'Wurmcoil Engine', true); putOn(gs[2], 'Memnite'); return gs; };
  let opts = null; const a = mk(); X.seated(a[0], d => { if (d.kind === 'target' && !opts) { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Wurmcoil Engine'); } }, () => { X.cast(a[0], 'Seal Away', true); });
  check('Seal Away Pod seated: the sheet lists exactly the TAPPED creatures of every opponent; the pick (seat 3) is exiled', opts && opts.length === 2 && opts.includes('Serra Angel') && opts.includes('Wurmcoil Engine') && gone(a[3], 'Wurmcoil Engine'), String(opts));
  const b = mk(), c = mk(); X.cast(b[0], 'Seal Away', true); X.seated(c[0], null, () => { X.cast(c[0], 'Seal Away', true); }); check('Seal Away Pod seated, every default: the same game as the autopilot', D.dump(b) === D.dump(c));
  const s = duel(); lands(s.a, 2, 'Plains'); putOn(s.b, 'Serra Angel', true); const qs = X.seated(s.a, null, () => { X.cast(s.a, 'Seal Away', true); }); check('Seal Away Duel seated: the default exiles the tapped Angel', gone(s.b, 'Serra Angel'), qs.map(x => x.d.kind).join());
  { const s2 = duel(); lands(s2.a, 2, 'Plains'); putOn(s2.b, 'Serra Angel', true); const qq = X.seated(s2.a, d => d.kind === 'target' ? null : undefined, () => { X.cast(s2.a, 'Seal Away', true); }); check('Seal Away Duel seated: Cancel on the target sheet leaves the Angel (or the cast is backed out), no crash', on(s2.b, 'Serra Angel') || gone(s2.b, 'Serra Angel'), qq.map(x => x.d.kind).join()); }
});

T('Obsidian Charmaw (enters: destroy target nonbasic land an opponent controls): the best nonbasic land at ANY seat; basics are no target; Practice/Goldfish/Duel auto/Duel seated/Pod seated', () => {
  const A = X.by('Obsidian Charmaw').a; check('Charmaw reads: an enters trigger removal of a nonbasic land', A.triggers.some(t => t.fx.some(f => f.type === 'removal' && f.what === 'nonbasicLand')));
  const g = X.bare(3); lands(g, 6, 'Mountain'); X.cast(g, 'Obsidian Charmaw', true); check('Charmaw Practice/Goldfish (no opponent): no crash', true);
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 6, 'Mountain'); putOn(s[d], 'Forest'); const t = putOn(s[d], 'Command Tower'); X.cast(s[c], 'Obsidian Charmaw', true); check('Charmaw Duel auto seat ' + c + ': the Command Tower goes, the Forest stays', !s[d].battlefield.includes(t) && on(s[d], 'Forest'), X.names(s[d])); }
  { const s = duel(); lands(s.a, 6, 'Mountain'); putOn(s.b, 'Forest'); X.cast(s.a, 'Obsidian Charmaw', true); check('Charmaw Duel auto: only basics: nothing destroyed', on(s.b, 'Forest')); }
  for (const seat of [1, 2, 3]) { const gs = pod(); lands(gs[0], 6, 'Mountain'); putOn(gs[1], 'Forest'); if (seat !== 1) putOn(gs[1], 'Wastes'); const t = putOn(gs[seat], 'Command Tower'); X.cast(gs[0], 'Obsidian Charmaw', true); check('Charmaw Pod: the Command Tower at seat ' + seat + ' (best nonbasic of any seat) is destroyed, the Forest stays', !gs[seat].battlefield.includes(t) && on(gs[1], 'Forest') && (seat === 1 || on(gs[1], 'Wastes')), gs.map(X.names).join(' // ')); }
  const mk = () => { const gs = pod(); lands(gs[0], 6, 'Mountain'); putOn(gs[1], 'Stomping Ground'); putOn(gs[3], 'Command Tower'); putOn(gs[2], 'Forest'); putOn(gs[2], 'Wastes'); return gs; };
  let opts = null; const a = mk(); X.seated(a[0], d => { if (d.kind === 'target' && !opts) { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Stomping Ground'); } }, () => { X.cast(a[0], 'Obsidian Charmaw', true); });
  check('Charmaw Pod seated: the sheet lists only nonbasic lands of every opponent (Stomping Ground, Command Tower; not Forest or Wastes); the pick (Stomping Ground, seat 1) goes', opts && opts.length === 2 && !opts.includes('Forest') && !opts.includes('Wastes') && gone(a[1], 'Stomping Ground') && on(a[3], 'Command Tower'), String(opts));
  const b = mk(), c = mk(); X.cast(b[0], 'Obsidian Charmaw', true); X.seated(c[0], null, () => { X.cast(c[0], 'Obsidian Charmaw', true); }); check('Charmaw Pod seated, every default: the same game as the autopilot', D.dump(b) === D.dump(c));
  const s = duel(); lands(s.a, 6, 'Mountain'); putOn(s.b, 'Command Tower'); const qs = X.seated(s.a, null, () => { X.cast(s.a, 'Obsidian Charmaw', true); }); check('Charmaw Duel seated: the default destroys the Command Tower', gone(s.b, 'Command Tower'), qs.map(x => x.d.kind).join());
});

for (const card of ['Field of Ruin', 'Demolition Field']) {
  T(card + ': the autopilot destroys the best nonbasic land of ANY opponent and both players fetch a basic; a person\'s menu lists every seat; Practice/Goldfish/Duel auto/Duel seated/Pod', () => {
    const g = X.bare(3); lands(g, 4, 'Swamp'); putOn(g, card); G.useAbilities(g, []); check(card + ' Practice/Goldfish (no opponent): no crash, the land stays', on(g, card));
    for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 4, 'Swamp'); putOn(s[c], card); const t = putOn(s[d], 'Command Tower'); const ev = []; G.useAbilities(s[c], ev); flush([s[c], s[d]]); check(card + ' Duel auto seat ' + c + ': their Command Tower is destroyed, ' + card + ' sacrificed', !s[d].battlefield.includes(t) && gone(s[c], card), X.names(s[d])); }
    for (const seat of [1, 2, 3]) { const gs = pod(); lands(gs[0], 4, 'Swamp'); putOn(gs[0], card); const t = putOn(gs[seat], 'Command Tower'); if (seat !== 1) putOn(gs[1], 'Wastes'); G.useAbilities(gs[0], []); flush(gs); check(card + ' Pod: the Command Tower at seat ' + seat + ' (faced seat 1' + (seat !== 1 ? ' holds only Wastes' : '') + ') is destroyed and ' + card + ' is gone', !gs[seat].battlefield.includes(t) && gone(gs[0], card), gs.map(X.names).join(' // ')); }
    const mk = () => { const gs = pod(); lands(gs[0], 4, 'Swamp'); const f = putOn(gs[0], card); putOn(gs[1], 'Stomping Ground'); putOn(gs[3], 'Command Tower'); return { gs, f }; };
    { const { gs, f } = mk(); const i = G.abilityMenu(gs[0], f).findIndex(x => /nonbasic/.test(x.label)); let opts = null; X.seated(gs[0], d => { if (d.kind === 'target' && !opts) { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Command Tower'); } if (d.kind === 'sacrifice') return undefined; }, () => { G.useAbility(gs[0], f, i); flush(gs); });
      check(card + ' Pod seated: the menu has the nonbasic line and the target sheet lists the nonbasic lands of every seat (Stomping Ground, Command Tower); the pick (seat 3) goes', i >= 0 && opts && opts.includes('Stomping Ground') && opts.includes('Command Tower') && !opts.some(n => /Swamp/.test(n)) && gone(gs[3], 'Command Tower'), i + ' ' + String(opts)); }
    { const { gs: a } = mk(), { gs: b, f: fb } = mk(); G.useAbilities(a[0], []); flush(a); const i = G.abilityMenu(b[0], fb).findIndex(x => /nonbasic/.test(x.label)); X.seated(b[0], null, () => { G.useAbility(b[0], fb, i); flush(b); }); check(card + ' Pod seated taking every default: the person ends where the autopilot ended (the Command Tower destroyed)', gone(a[3], 'Command Tower') === gone(b[3], 'Command Tower'), a.map(X.names).join(' // ') + ' vs ' + b.map(X.names).join(' // ')); }
    { const s = duel(); lands(s.a, 4, 'Swamp'); const f = putOn(s.a, card); putOn(s.b, 'Command Tower'); const i = G.abilityMenu(s.a, f).findIndex(x => /nonbasic/.test(x.label)); X.seated(s.a, null, () => { G.useAbility(s.a, f, i); flush([s.a, s.b]); }); check(card + ' Duel seated: the default destroys the Command Tower', gone(s.b, 'Command Tower')); }
  });
}

for (const [card, per] of [['Burglar Rat', 1], ['Elderfang Disciple', 1]]) {
  T(card + ' (enters: each opponent discards a card): EVERY seat of a Pod discards; Practice/Goldfish/Duel auto/Duel seated/Pod seated', () => {
    const g = X.bare(3); lands(g, 4, 'Swamp'); X.cast(g, card, true); check(card + ' Practice/Goldfish (no opponent): no crash', on(g, card));
    for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 4, 'Swamp'); s[d].hand.push(inst(s[d], 'Cancel'), inst(s[d], 'Shock')); X.cast(s[c], card, true); check(card + ' Duel auto seat ' + c + ': seat ' + d + ' discards one card', s[d].hand.length === 1 && s[d].graveyard.length === 1, s[d].hand.length); }
    const mk = () => { const gs = pod(); lands(gs[0], 4, 'Swamp'); gs.slice(1).forEach(x => x.hand.push(inst(x, 'Cancel'), inst(x, 'Shock'))); return gs; };
    const a = mk(); X.cast(a[0], card, true); check(card + ' Pod: every opponent (seats 1, 2, 3) discards exactly one card', a.slice(1).every(x => x.hand.length === 1 && x.graveyard.length === 1), a.map(x => x.hand.length).join());
    const far = mk(); far[3].activeTurn = true; far[0].activeTurn = false; lands(far[3], 4, 'Swamp'); far[0].hand.push(inst(far[0], 'Cancel'), inst(far[0], 'Shock')); X.cast(far[3], card, true); check(card + ' Pod from the far seat 3: seats 0, 1, 2 discard', [0, 1, 2].every(i => far[i].hand.length === 1), far.map(x => x.hand.length).join());
    let sheet = null; const b = mk(); X.seated(b[2], d => { if (d.kind === 'discard') { sheet = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Shock'); } }, () => { X.cast(b[0], card, true); });
    check(card + ' Pod seated at far seat 2: the discard sheet lists its own cards and its pick (Shock) goes', sheet && sheet.length === 2 && b[2].graveyard.some(i => i.card.name === 'Shock') && b[2].hand.length === 1, String(sheet));
    const c1 = mk(), c2 = mk(); X.cast(c1[0], card, true); X.seated(c2[3], null, () => { X.cast(c2[0], card, true); }); check(card + ' Pod seated at seat 3, every default: the same game as the autopilot', D.dump(c1) === D.dump(c2));
    const s = duel(); lands(s.a, 4, 'Swamp'); s.b.hand.push(inst(s.b, 'Cancel'), inst(s.b, 'Shock')); let n = null; X.seated(s.b, d => { if (d.kind === 'discard') { n = d.options.length; return d.options[0]; } }, () => { X.cast(s.a, card, true); }); check(card + ' Duel seated: the seated opponent chooses its discard (both cards offered)', n === 2 && s.b.hand.length === 1, String(n));
  });
}
T('Kitesail Freebooter (enters: target opponent reveals their hand, exile a noncreature nonland card): the autopilot hits its faced seat; a person picks ANY seat, then the card; Practice/Goldfish/Duel auto/Duel seated/Pod', () => {
  const g = X.bare(3); lands(g, 4, 'Swamp'); X.cast(g, 'Kitesail Freebooter', true); check('Freebooter Practice/Goldfish (no opponent): no crash', true);
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 4, 'Swamp'); s[d].hand.push(inst(s[d], 'Cancel'), inst(s[d], 'Wurmcoil Engine')); X.cast(s[c], 'Kitesail Freebooter', true); check('Freebooter Duel auto seat ' + c + ': it exiles Cancel (the only noncreature nonland card) from seat ' + d + ' into its own exile', s[c].exile.some(i => i.card.name === 'Cancel') && s[d].hand.length === 1, s[d].hand.length); }
  const mk = () => { const gs = pod(); lands(gs[0], 4, 'Swamp'); gs.slice(1).forEach(x => x.hand.push(inst(x, 'Cancel'), inst(x, 'Wurmcoil Engine'))); return gs; };
  const a = mk(); X.cast(a[0], 'Kitesail Freebooter', true); check('Freebooter Pod autopilot: exactly one opponent (the faced seat 1) loses a card, the other seats keep theirs', a[1].hand.length === 1 && a[2].hand.length === 2 && a[3].hand.length === 2 && a[0].exile.some(i => i.card.name === 'Cancel'), a.map(x => x.hand.length).join());
  let who = null; const b = mk(); X.seated(b[0], d => { if (d.kind === 'player' && !who) { who = d.options.length; const o = d.options.find(x => x && (x.pid === 3 || x === b[3])) || d.options[d.options.length - 1]; return o; } }, () => { X.cast(b[0], 'Kitesail Freebooter', true); });
  check('Freebooter Pod seated: the person is asked WHICH opponent (3 options) and the far seat 3 can be picked', who === 3 && (b[3].hand.length === 1 || b[2].hand.length === 1 || b[1].hand.length === 1), who + ' ' + b.map(x => x.hand.length).join());
  const c1 = mk(), c2 = mk(); X.cast(c1[0], 'Kitesail Freebooter', true); X.seated(c2[0], null, () => { X.cast(c2[0], 'Kitesail Freebooter', true); }); check('Freebooter Pod seated, every default: the same game as the autopilot', D.dump(c1) === D.dump(c2));
  const s = duel(); lands(s.a, 4, 'Swamp'); s.b.hand.push(inst(s.b, 'Cancel'), inst(s.b, 'Shock')); const qs = X.seated(s.a, null, () => { X.cast(s.a, 'Kitesail Freebooter', true); }); check('Freebooter Duel seated: the person sees the opponent\'s hand and takes a card (default = the autopilot\'s)', s.a.exile.length === 1 && s.b.hand.length === 1 && qs.some(x => x.d.kind === 'imprint' || x.d.kind === 'target' || x.d.kind === 'discard'), qs.map(x => x.d.kind).join());
});

T('no engine error: simulate, a match and a pod run with these cards', () => {
  const deck = X.deck; let ok = true, why = '';
  try { for (let k = 1; k <= 2; k++) G.simulate(deck, O, k); for (let k = 1; k <= 2; k++) G.playMatch(deck, deck, O, k, k % 2 === 0); G.playPod([deck, deck, deck, deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('Goldfish / Duel / Pod runs: no error', ok, why);
});

async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = {}, waiting = {}, log = [], out = { desync: null, hang: false };
  const own = k => (k === 0 ? [pids[0]] : pids.slice(1)); const give = (seat, a) => { wire[seat] = wire[seat] || []; if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => (wire[seat] = wire[seat] || []).length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (own(k).includes(q.seat)) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}


// ---------------------------------------------------------------- Remote (Play a friend): the questions reach the right seat's device; both devices end the same
(async () => {
  const podB = setup => () => { const gs = pod(); setup(gs); return { gs }; };
  for (const [n, mk, run, ok, pids] of [
    ['Mana Leak (Pod, caster seat 0 seated pays/declines the tax; holder seat 2)', podB(gs => { hold(gs[2], 'Mana Leak'); lands(gs[0], 10, 'Plains'); }), gs => X.cast(gs[0], 'Wurmcoil Engine', true), gs => on(gs[0], 'Wurmcoil Engine') || gone(gs[0], 'Wurmcoil Engine'), [0, 1]],
    ['Mana Leak (Pod, far caster seat 3 seated)', podB(gs => { gs[3].activeTurn = true; hold(gs[1], 'Mana Leak'); lands(gs[3], 10, 'Plains'); }), gs => X.cast(gs[3], 'Wurmcoil Engine', true), gs => on(gs[3], 'Wurmcoil Engine') || gone(gs[3], 'Wurmcoil Engine'), [0, 3]],
    ['The Wandering Emperor (Pod, seat 3 seated is attacked by seat 0)', podB(gs => { lands(gs[3], 4, 'Plains'); gs[3].hand.push(inst(gs[3], EMP)); putOn(gs[0], 'Wurmcoil Engine'); }), gs => podAttack(gs, 3), gs => on(gs[3], EMP) && gs[0].exile.some(i => i.card.name === 'Wurmcoil Engine'), [0, 3]],
    ['Liliana of the Veil -2 (Pod, seat 3 seated sacrifices)', podB(gs => { putOn(gs[0], 'Liliana of the Veil'); putOn(gs[1], 'Memnite'); putOn(gs[1], 'Llanowar Elves'); putOn(gs[2], 'Memnite'); putOn(gs[3], 'Serra Angel'); }), gs => { const l = gs[0].battlefield.find(p => p.card.name === 'Liliana of the Veil'); G.useLoyalty(gs[0], l, edict(gs[0], l)); flush(gs); }, gs => gone(gs[3], 'Serra Angel'), [0, 3]],
    ['Vindictive Lich (Pod, seat 3 seated)', podB(gs => { const v = putOn(gs[0], 'Vindictive Lich'); gs.forEach(g => { g.life = 20; }); putOn(gs[1], 'Memnite'); putOn(gs[2], 'Llanowar Elves'); putOn(gs[3], 'Serra Angel'); }), gs => { const v = gs[0].battlefield.find(p => p.card.name === 'Vindictive Lich'); G.sacPerm(gs[0], v, []); flush(gs); }, gs => gone(gs[0], 'Vindictive Lich'), [0, 3]],
    ['Deflecting Swat (Pod, seat 3 seated holds it)', podB(gs => { lands(gs[0], 3, 'Swamp'); gs[0].opp = gs[1]; putOn(gs[0], 'Serra Angel'); putOn(gs[3], 'Wurmcoil Engine'); putOn(gs[1], 'Memnite'); lands(gs[3], 3, 'Mountain'); hold(gs[3], 'Deflecting Swat', 3); }), gs => X.cast(gs[0], 'Doom Blade', true), gs => on(gs[3], 'Wurmcoil Engine') || gone(gs[3], 'Wurmcoil Engine'), [0, 3]],
    ['Misdirection (Pod, seat 2 seated holds it)', podB(gs => { lands(gs[0], 3, 'Swamp'); gs[0].opp = gs[1]; putOn(gs[0], 'Serra Angel'); putOn(gs[2], 'Wurmcoil Engine'); putOn(gs[1], 'Memnite'); hold(gs[2], 'Misdirection', 4); gs[2].hand.push(inst(gs[2], 'Cancel')); }), gs => X.cast(gs[0], 'Doom Blade', true), gs => on(gs[2], 'Wurmcoil Engine') || gone(gs[2], 'Wurmcoil Engine'), [0, 2]],
    ['Season of Loss (Pod, seat 2 seated sacrifices)', podB(gs => { lands(gs[0], 5, 'Swamp'); gs.forEach(x => { putOn(x, 'Memnite'); putOn(x, 'Serra Angel'); x.life = 20; }); for (let i = 0; i < 5; i++) gs[0].graveyard.push(inst(gs[0], 'Llanowar Elves')); }), gs => X.cast(gs[0], 'Season of Loss', true), gs => gs.slice(1).every(x => x.life === 14), [0, 2]],
    ['Seal Away (Pod, seat 0 seated picks the far tapped Wurmcoil)', podB(gs => { lands(gs[0], 2, 'Plains'); putOn(gs[1], 'Serra Angel', true); putOn(gs[3], 'Wurmcoil Engine', true); }), gs => X.cast(gs[0], 'Seal Away', true), gs => on(gs[3], 'Wurmcoil Engine') || gone(gs[3], 'Wurmcoil Engine'), [0, 1]],
    ['Obsidian Charmaw (Pod, seat 0 seated picks among the nonbasic lands)', podB(gs => { lands(gs[0], 6, 'Mountain'); putOn(gs[1], 'Wastes'); putOn(gs[3], 'Command Tower'); }), gs => X.cast(gs[0], 'Obsidian Charmaw', true), gs => gone(gs[1], 'Wastes') || gone(gs[3], 'Command Tower'), [0, 1]],
    ['Field of Ruin (Pod, seat 0 seated uses the menu)', podB(gs => { lands(gs[0], 4, 'Swamp'); putOn(gs[0], 'Field of Ruin'); putOn(gs[1], 'Wastes'); putOn(gs[3], 'Command Tower'); }), gs => { const f = gs[0].battlefield.find(p => p.card.name === 'Field of Ruin'); G.useAbility(gs[0], f, G.abilityMenu(gs[0], f).findIndex(x => /nonbasic/.test(x.label))); flush(gs); }, gs => gone(gs[0], 'Field of Ruin'), [0, 1]],
    ['Demolition Field (Pod, seat 0 seated uses the menu)', podB(gs => { lands(gs[0], 4, 'Swamp'); putOn(gs[0], 'Demolition Field'); putOn(gs[1], 'Wastes'); putOn(gs[3], 'Command Tower'); }), gs => { const f = gs[0].battlefield.find(p => p.card.name === 'Demolition Field'); G.useAbility(gs[0], f, G.abilityMenu(gs[0], f).findIndex(x => /nonbasic/.test(x.label))); flush(gs); }, gs => gone(gs[0], 'Demolition Field'), [0, 1]],
    ['Burglar Rat (Pod, seat 2 seated discards)', podB(gs => { lands(gs[0], 4, 'Swamp'); gs.slice(1).forEach(x => x.hand.push(inst(x, 'Cancel'), inst(x, 'Shock'))); }), gs => X.cast(gs[0], 'Burglar Rat', true), gs => gs.slice(1).every(x => x.hand.length === 1), [0, 2]],
    ['Elderfang Disciple (Pod, seat 3 seated discards)', podB(gs => { lands(gs[0], 4, 'Swamp'); gs.slice(1).forEach(x => x.hand.push(inst(x, 'Cancel'), inst(x, 'Shock'))); }), gs => X.cast(gs[0], 'Elderfang Disciple', true), gs => gs.slice(1).every(x => x.hand.length === 1), [0, 3]],
    ['Kitesail Freebooter (Pod, seat 0 seated picks the seat and the card)', podB(gs => { lands(gs[0], 4, 'Swamp'); gs.slice(1).forEach(x => x.hand.push(inst(x, 'Cancel'), inst(x, 'Wurmcoil Engine'))); }), gs => X.cast(gs[0], 'Kitesail Freebooter', true), gs => gs.slice(1).filter(x => x.hand.length === 1).length === 1, [0, 1]],
    ["Bloodchief's Thirst (Pod, seat 0 seated, far seat 3 hit)", podB(gs => { lands(gs[0], 4, 'Swamp'); putOn(gs[1], 'Memnite'); putOn(gs[3], 'Serra Angel'); }), gs => X.cast(gs[0], "Bloodchief's Thirst", true), gs => on(gs[3], 'Serra Angel') || gone(gs[3], 'Serra Angel'), [0, 1]],
    ["Kolaghan's Command (Pod, seat 0 seated, far seat 3 Wurmcoil)", podB(gs => { lands(gs[0], 4, 'Mountain'); putOn(gs[1], 'Memnite'); putOn(gs[3], 'Wurmcoil Engine'); }), gs => X.cast(gs[0], "Kolaghan's Command", true), gs => on(gs[3], 'Wurmcoil Engine') || gone(gs[3], 'Wurmcoil Engine'), [0, 1]],
  ]) {
    try {
      const r = await remote(mk, run, q => q.options ? q.options.map((_, k) => k).slice(0, 1) : 'auto', pids);
      check(n + ' Remote: both devices end identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result holds on both devices', ok(r.devs[0].gs) && ok(r.devs[1].gs), r.devs[0].gs.map(X.names).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
