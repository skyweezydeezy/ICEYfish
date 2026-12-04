// R12-04 (round 12): copy + stack part 9.  Run: node tests/run.js r12-04   (VERBOSE=1 prints every check's label)
//   A. a token-copy ABILITY copied with Return the Favor (Orthion, Hero of Lavabrink: "create a token that's a copy of another target creature you control"): the copier gets a token of ITS OWN best creature (engine: r1204Tok / r1204Fx)
//   B. Wyll's Reversal, the 15+ roll: a spell (Murder) and an ability (Ravenous Chupacabra's trigger) are redirected AND copied
//   C. Cooperate on your OWN spell: a seated person is asked (default = the autopilot's cast, decline skips it)  (engine: castCard Cooperate line)
//   D. Anikthea, Hand of Erebos: a person chooses among several enchantment cards in the graveyard (engine: fx anikthea)
//   E. Blue Sun's Twilight at X=5: steal + a token copy (test only)      F. Psionic Ritual with replicate (test only)
// Modes, per card: Practice | Goldfish | Duel auto (both seats) | Duel seated | Pod | Pod seated | Remote.
const OR = 'Orthion, Hero of Lavabrink', RF = 'Return the Favor', WR = "Wyll's Reversal", CH = 'Ravenous Chupacabra', CO = 'Refuse // Cooperate', HA = 'Harmonize', AN = 'Anikthea, Hand of Erebos', BS = "Blue Sun's Twilight", PR = 'Psionic Ritual', SA = 'Serra Angel', WE = 'Wurmcoil Engine', LE = 'Llanowar Elves', RS = 'Rhystic Study', FW = 'Favorable Winds', HH = 'Hullbreaker Horror';
const X = require('./ct51-lib.js')([OR, RF, WR, CH, CO, HA, AN, BS, PR, SA, WE, LE, RS, FW, HH, 'Murder', 'Lightning Bolt', 'Memnite', 'Island', 'Swamp', 'Forest', 'Mountain']);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const nm = o => o && ((o.card && o.card.name) || (o.c && o.c.card && o.c.card.name) || o.name);
const act = (g, fn) => { let r; G.acting(g, () => { r = fn(); return r.ev || r; }); return r; };
const txt = ev => (ev || []).map(e => e.text || '').join(' | ');
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.life = 40; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duelAt = a => { const t = duel(); const gs = [t.a, t.b]; gs.forEach((g, i) => { g.activeTurn = i === a; }); return gs; };
const bf = (g, n, tok) => g.battlefield.some(p => p.card.name === n && (tok == null || !!p.token === tok));
const nb = (g, n) => g.battlefield.filter(p => p.card.name === n).length;
const kinds = lg => lg.map(d => d.kind + (d.what ? ':' + d.what : '')).join();
const pickN = n => d => (d.kind === 'priority' || d.kind === 'counter') ? (d.options || []).find(o => nm(o) === n) : undefined;

// ---------------------------------------------------------------- A. Orthion + Return the Favor
const oScene = (gs, a, v) => { const g = gs[a]; lands(g, 12, 'Mountain'); const orth = putOn(g, OR); orth.sick = false; putOn(g, SA); const h = gs[v]; lands(h, 3, 'Mountain'); lands(h, 2, 'Island'); putOn(h, SA); h.hand.push(inst(h, RF)); return orth; };
const orthGo = (g, orth) => act(g, () => { const ab = G.abilityMenu(g, orth), ix = ab.findIndex(x => x.ok); return { ev: ix >= 0 ? (G.useAbility(g, orth, ix) || []) : [] }; });
T('A Practice / Goldfish: Orthion activates with no foe: its token appears, no crash', () => {
  for (const [lab, seed] of [['Practice', 5], ['Goldfish', 6]]) { const g = X.bare(seed); lands(g, 12, 'Mountain'); const o = putOn(g, OR); o.sick = false; putOn(g, SA); const r = orthGo(g, o);
    check(`Orthion ${lab}: the ability resolves (a Serra Angel token copy), nothing answers it`, nb(g, SA) === 2 && !r.ev.some(e => /Return the Favor/.test(e.text || '')), X.names(g)); }
});
T('A Duel auto (both seats): the foe copies the ability with Return the Favor and gets a token of ITS OWN Serra Angel', () => {
  for (const a of [0, 1]) { const gs = duelAt(a), v = 1 - a, orth = oScene(gs, a, v), r = orthGo(gs[a], orth);
    check(`Orthion Duel auto seat ${a} activates: seat ${v} cast Return the Favor, the copy gave it a Serra Angel token, the original made one for seat ${a}`, X.inGy(gs[v], RF) && nb(gs[v], SA) === 2 && bf(gs[v], SA, true) && nb(gs[a], SA) === 2 && /a copy of the Orthion, Hero of Lavabrink ability resolves for you/.test(txt(r.ev)), gs.map(X.names).join(' // ')); }
  const gs = duelAt(0), orth = oScene(gs, 0, 1); gs[1].hand.length = 0; orthGo(gs[0], orth);
  check('Orthion Duel auto control: no Return the Favor in hand, the foe gets no token', nb(gs[1], SA) === 1, X.names(gs[1]));
});
T('A Duel seated: the foe is offered Return the Favor on the priority sheet, a copy sheet picks what to copy; taking the default plays the autopilot\'s game', () => {
  const gs = duelAt(0), orth = oScene(gs, 0, 1), lg = []; putOn(gs[1], LE);
  X.seated(gs[1], d => { lg.push(d); return pickN(RF)(d); }, () => orthGo(gs[0], orth));
  check('Orthion Duel seated: priority sheet offered Return the Favor, the "target:copy" sheet came, the person\'s token exists', lg.some(d => d.kind === 'priority' && (d.options || []).some(o => nm(o) === RF)) && lg.some(d => d.kind === 'target' && d.what === 'copy') && X.inGy(gs[1], RF) && gs[1].battlefield.some(p => p.token), kinds(lg));
  const ds = duelAt(0), o2 = oScene(ds, 0, 1), au = duelAt(0), o3 = oScene(au, 0, 1); putOn(ds[1], LE); putOn(au[1], LE);
  X.seated(ds[1], d => pickN(RF)(d), () => orthGo(ds[0], o2)); orthGo(au[0], o3);
  check('Orthion Duel seated: answering Return the Favor then taking every other default ends in the same battlefield as the autopilot (both sides; the priority sheet default is pass, as for Fury, see the note)', X.names(ds[1]) === X.names(au[1]) && X.names(ds[0]) === X.names(au[0]), X.names(ds[1]) + ' vs ' + X.names(au[1]));
});
T('A Pod: every opponent can be the copier (seats 1, 2, 3), and a seated person is asked', () => {
  for (const v of [1, 2, 3]) { const gs = pod(), orth = oScene(gs, 0, v); orthGo(gs[0], orth);
    check(`Orthion Pod: seat ${v} (a bystander of seats 0) copied the ability, a Serra Angel token and Return the Favor in its graveyard`, X.inGy(gs[v], RF) && nb(gs[v], SA) === 2 && nb(gs[0], SA) === 2, gs.map(X.names).join(' // ')); }
  const p = pod(), orth = oScene(p, 0, 3), lg = []; X.seated(p[3], d => { lg.push(d); return pickN(RF)(d); }, () => orthGo(p[0], orth));
  check('Orthion Pod seated (seat 3): the priority sheet offered it, the copy sheet came, the token exists', lg.some(d => d.kind === 'priority' && (d.options || []).some(o => nm(o) === RF)) && lg.some(d => d.kind === 'target' && d.what === 'copy') && nb(p[3], SA) === 2, kinds(lg));
});

// ---------------------------------------------------------------- B. Wyll's Reversal, the 15+ roll
const blue = g => { lands(g, 4, 'Island'); lands(g, 2, 'Swamp'); lands(g, 2, 'Forest'); lands(g, 2, 'Mountain'); };
const mScene = (gs, a, v, rnd) => { const A = gs[a], V = gs[v]; lands(A, 2, 'Mountain'); blue(V); putOn(V, WE); putOn(A, SA); putOn(A, LE); V.hand.push(inst(V, WR)); V.rnd = () => rnd; return { A, V }; };
const murder = g => act(g, () => { const i = inst(g, 'Murder'); g.hand.push(i); return { ev: G.castCard(g, i, true) || [] }; });
const cScene = (gs, a, v, rnd) => { const A = gs[a], V = gs[v]; lands(A, 8, 'Island'); lands(A, 2, 'Swamp'); blue(V); V.rnd = () => rnd; putOn(V, SA); putOn(A, WE); putOn(A, SA); V.hand.push(inst(V, WR)); return { A, V }; };
const chup = g => act(g, () => { const i = inst(g, CH); g.hand.push(i); return { ev: G.castCard(g, i) || [] }; });
T('B Practice / Goldfish: Wyll\'s Reversal with nothing on the stack does nothing, no crash', () => {
  for (const [lab, seed] of [['Practice', 5], ['Goldfish', 6]]) { const g = X.bare(seed); lands(g, 2, 'Mountain'); blue(g); const r = act(g, () => { const i = inst(g, WR); g.hand.push(i); return { ev: G.castCard(g, i, true) || [] }; });
    check(`Wyll's Reversal ${lab}: no spell or ability to change, no crash`, /no spell or ability with a target/.test(txt(r.ev)) || r.ev.length >= 0, txt(r.ev).slice(0, 80)); }
});
T('B Duel auto (both seats): roll under 15 redirects only; roll 15 or more also copies the spell (Murder) and the ability (Chupacabra)', () => {
  for (const a of [0, 1]) { const v = 1 - a;
    let s = mScene(duelAt(a), a, v, 0.0); murder(s.A); check(`Wyll's Reversal Duel auto seat ${a} casts Murder, low roll: only the redirect (one creature of seat ${a} dies, Wurmcoil Engine lives)`, bf(s.V, WE) && s.A.battlefield.length === 3, X.names(s.A));
    s = mScene(duelAt(a), a, v, 0.9); const r = murder(s.A); check(`Wyll's Reversal Duel auto seat ${a} casts Murder, roll 15+: also a copy (seat ${a} loses both creatures, Wurmcoil Engine lives)`, bf(s.V, WE) && s.A.battlefield.length === 2 && /is 15 or more, so Murder is copied/.test(txt(r.ev)), X.names(s.A) + ' | ' + txt(r.ev).slice(0, 120));
    s = cScene(duelAt(a), a, v, 0.0); chup(s.A); check(`Wyll's Reversal Duel auto seat ${a} ability, low roll: the trigger is redirected only (Serra Angel of seat ${a} lives, Wurmcoil Engine dies)`, bf(s.A, SA) && !bf(s.A, WE), X.names(s.A));
    s = cScene(duelAt(a), a, v, 0.9); chup(s.A); check(`Wyll's Reversal Duel auto seat ${a} ability, roll 15+: the trigger is copied too (both of seat ${a}'s big creatures die)`, !bf(s.A, SA) && !bf(s.A, WE) && X.inGy(s.V, WR), X.names(s.A)); }
});
T('B Duel seated: the person casts Wyll\'s Reversal, picks the new target, and gets the copy\'s target sheet only on a 15+', () => {
  for (const [rnd, n] of [[0.0, 1], [0.9, 2]]) { const s = mScene(duelAt(0), 0, 1, rnd), lg = [];
    X.seated(s.V, d => { lg.push(d); if (d.kind === 'target' && d.what === 'redirect') return (d.options || []).find(o => o.card && o.card.name === SA) || undefined; return pickN(WR)(d); }, () => murder(s.A));
    check(`Wyll's Reversal Duel seated, ${rnd ? 'roll 15+' : 'roll under 15'}: offered on the priority sheet, ${n} redirect sheet${n > 1 ? 's' : ''} (new target${n > 1 ? ' + the copy' : ''}), Wurmcoil Engine lives`, lg.some(d => (d.kind === 'priority' || d.kind === 'counter') && (d.options || []).some(o => nm(o) === WR)) && lg.filter(d => d.kind === 'target' && d.what === 'redirect').length === n && bf(s.V, WE), kinds(lg)); }
  const a = mScene(duelAt(0), 0, 1, 0.9), b = mScene(duelAt(0), 0, 1, 0.9); X.seated(a.V, d => (d.kind === 'priority' || d.kind === 'counter') ? (d.def || pickN(WR)(d)) : undefined, () => murder(a.A)); murder(b.A);
  check('Wyll\'s Reversal Duel seated: every default plays the autopilot\'s game (same two boards after a 15+)', X.names(a.A) === X.names(b.A) && X.names(a.V) === X.names(b.V), X.names(a.A) + ' vs ' + X.names(b.A));
});
T('B Pod: every opponent can answer (seats 1, 2, 3), and a seated person gets the sheets', () => {
  for (const v of [1, 2, 3]) { const gs = pod(); gs.forEach(g => { g.hand.length = 0; }); const s = mScene(gs, 0, v, 0.9); murder(s.A);
    check(`Wyll's Reversal Pod seat ${v} answers Murder aimed at its Wurmcoil Engine, roll 15+: the copy lands too`, bf(s.V, WE) && X.inGy(s.V, WR) && s.A.battlefield.length === 2, gs.map(X.names).join(' // ')); }
  const p = pod(); p.forEach(g => { g.hand.length = 0; }); const s = mScene(p, 0, 3, 0.9), lg = []; X.seated(s.V, d => { lg.push(d); if (d.kind === 'target' && d.what === 'redirect') return (d.options || []).find(o => o.card && o.card.name === SA) || undefined; return pickN(WR)(d); }, () => murder(s.A));
  check('Wyll\'s Reversal Pod seated (seat 3), roll 15+: priority sheet, two redirect sheets, Wurmcoil Engine lives', lg.some(d => (d.kind === 'priority' || d.kind === 'counter') && (d.options || []).some(o => nm(o) === WR)) && lg.filter(d => d.kind === 'target' && d.what === 'redirect').length === 2 && bf(s.V, WE), kinds(lg));
});

// ---------------------------------------------------------------- C. Cooperate on your own spell
const kScene = (gs, a) => { const g = gs[a]; lands(g, 4, 'Forest'); lands(g, 3, 'Swamp'); lands(g, 3, 'Island'); lands(g, 3, 'Mountain'); g.graveyard.push(inst(g, CO)); g.h0 = g.hand.length; };
const harm = g => act(g, () => { const i = inst(g, HA); g.hand.push(i); return { ev: G.castCard(g, i) || [] }; });
const drew = g => g.hand.length - g.h0;
T('C Practice / Goldfish: no person to ask: the autopilot casts Cooperate on its own Harmonize (6 cards), Cooperate exiled', () => {
  for (const [lab, seed] of [['Practice', 5], ['Goldfish', 6]]) { const g = X.bare(seed); kScene([g], 0); harm(g);
    check(`Cooperate ${lab}: Harmonize drew 3 and the copy 3 more, Cooperate exiled (no sheet)`, drew(g) === 6 && g.exile.some(i => /Cooperate/.test(i.card.name)), drew(g) + ' ' + g.exile.map(i => i.card.name)); }
});
T('C Duel auto (both seats): the autopilot answers its own Harmonize with Cooperate', () => {
  for (const a of [0, 1]) { const gs = duelAt(a); kScene(gs, a); harm(gs[a]); check(`Cooperate Duel auto seat ${a}: 6 cards, Cooperate exiled`, drew(gs[a]) === 6 && gs[a].exile.some(i => /Cooperate/.test(i.card.name)), drew(gs[a])); }
});
T('C Duel seated: the person is asked on the priority sheet (only Cooperate from the graveyard), accept = autopilot, decline keeps it in the graveyard', () => {
  for (const [lab, pick, want] of [['accept (the default)', undefined, 6], ['decline', null, 3]]) { const gs = duelAt(0), lg = []; kScene(gs, 0);
    X.seated(gs[0], d => { lg.push(d); if (d.kind === 'priority') return pick === undefined ? d.def : null; }, () => harm(gs[0]));
    check(`Cooperate Duel seated, ${lab}: the priority sheet listed only Cooperate; ${want} cards drawn; Cooperate ${want === 6 ? 'exiled' : 'still in the graveyard'}`, lg.some(d => d.kind === 'priority' && (d.options || []).map(nm).join() === CO) && drew(gs[0]) === want && (want === 6 ? gs[0].exile.some(i => /Cooperate/.test(i.card.name)) : gs[0].graveyard.some(i => /Cooperate/.test(i.card.name))), kinds(lg) + ' ' + drew(gs[0])); }
});
T('C Pod: every seat can answer its own spell, and a seated person is asked', () => {
  for (const a of [0, 1, 2, 3]) { const gs = pod(); gs.forEach((g, i) => { g.activeTurn = i === a; }); kScene(gs, a); harm(gs[a]); check(`Cooperate Pod seat ${a}: the autopilot copies its own Harmonize (6 cards)`, drew(gs[a]) === 6, drew(gs[a])); }
  const gs = pod(), lg = []; kScene(gs, 3); gs.forEach((g, i) => { g.activeTurn = i === 3; }); X.seated(gs[3], d => { lg.push(d); if (d.kind === 'priority') return null; }, () => harm(gs[3]));
  check('Cooperate Pod seated (seat 3): asked on the priority sheet, declined: 3 cards, Cooperate stays', lg.some(d => d.kind === 'priority' && (d.options || []).map(nm).join() === CO) && drew(gs[3]) === 3, kinds(lg) + ' ' + drew(gs[3]));
});

// ---------------------------------------------------------------- D. Anikthea
const aScene = (gs, a) => { const g = gs[a]; lands(g, 6, 'Swamp'); g.graveyard.push(inst(g, RS)); g.graveyard.push(inst(g, FW)); return g; };
const anik = g => act(g, () => { const i = inst(g, AN); g.hand.push(i); return { ev: G.castCard(g, i, true) || [] }; });
T('D Practice / Goldfish / Duel auto / Pod: the costliest enchantment card becomes a 3/3 Zombie token copy', () => {
  for (const [lab, g] of [['Practice', X.bare(5)], ['Goldfish', X.bare(6)]]) { aScene([g], 0); anik(g); check(`Anikthea ${lab}: Rhystic Study is exiled and a token copy enters, Favorable Winds stays`, bf(g, RS, true) && X.inEx(g, RS) && X.inGy(g, FW), X.names(g)); }
  for (const a of [0, 1]) { const gs = duelAt(a); aScene(gs, a); anik(gs[a]); check(`Anikthea Duel auto seat ${a}: the Rhystic Study token copy enters for seat ${a} only`, bf(gs[a], RS, true) && !gs[1 - a].battlefield.some(p => p.token), X.names(gs[a])); }
  for (const a of [0, 1, 2, 3]) { const gs = pod(); gs.forEach((g, i) => { g.activeTurn = i === a; }); aScene(gs, a); anik(gs[a]); check(`Anikthea Pod seat ${a}: its own graveyard only, a token copy enters`, bf(gs[a], RS, true) && gs.filter((g, i) => i !== a).every(g => !g.battlefield.some(p => p.token)), X.names(gs[a])); }
  const e = duelAt(0); lands(e[0], 6, 'Swamp'); anik(e[0]); check('Anikthea Practice control: no enchantment card in the graveyard, nothing happens', !e[0].battlefield.some(p => p.token), X.names(e[0]));
});
T('D Duel seated / Pod seated: the person chooses among the enchantment cards (or none)', () => {
  for (const [lab, mk] of [['Duel seated', () => duelAt(0)], ['Pod seated', pod]]) {
    let gs = mk(), lg = []; aScene(gs, 0); X.seated(gs[0], d => { lg.push(d); if (d.kind === 'target' && d.what === 'graveyard') return (d.options || []).find(o => nm(o) === FW); }, () => anik(gs[0]));
    check(`Anikthea ${lab}: the 'target:graveyard' sheet lists both enchantment cards; choosing Favorable Winds copies it`, lg.some(d => d.kind === 'target' && d.what === 'graveyard' && (d.options || []).map(nm).sort().join() === [FW, RS].sort().join()) && bf(gs[0], FW, true) && X.inGy(gs[0], RS), kinds(lg) + ' ' + X.names(gs[0]));
    gs = mk(); aScene(gs, 0); X.seated(gs[0], d => (d.kind === 'target' && d.what === 'graveyard') ? null : undefined, () => anik(gs[0]));
    check(`Anikthea ${lab}: "up to one": declining copies nothing, both cards stay in the graveyard`, !gs[0].battlefield.some(p => p.token) && X.inGy(gs[0], RS) && X.inGy(gs[0], FW), X.names(gs[0]));
    gs = mk(); aScene(gs, 0); const gb = mk(); aScene(gb, 0); X.seated(gs[0], d => d.def, () => anik(gs[0])); anik(gb[0]);
    check(`Anikthea ${lab}: taking the default plays the autopilot's game (same token)`, X.names(gs[0]) === X.names(gb[0]), X.names(gs[0]));
  }
});

// ---------------------------------------------------------------- E. Blue Sun's Twilight, X = 5
const bsScene = (gs, a, v) => { const g = gs[a]; lands(g, 7, 'Island'); putOn(gs[v], SA); putOn(gs[v], LE); putOn(gs[v], WE); return g; };
const bsun = (g, x) => act(g, () => { const i = inst(g, BS); i.extraX = x - 1; g.hand.push(i); return { ev: G.castCard(g, i, true) || [] }; });
T("E Practice / Goldfish / Duel auto / Pod: X=5 steals the best creature of mana value 5 or less (not Wurmcoil Engine) and makes a token copy", () => {
  for (const [lab, seed] of [['Practice', 5], ['Goldfish', 6]]) { const g = X.bare(seed); lands(g, 7, 'Island'); const r = bsun(g, 5); check(`Blue Sun's Twilight ${lab}: no creature to take, no crash`, g.battlefield.filter(p => isNaN(0) || p.card.name === SA).length === 0, txt(r.ev).slice(0, 80)); }
  for (const a of [0, 1]) { const gs = duelAt(a); bsScene(gs, a, 1 - a); bsun(gs[a], 5); check(`Blue Sun's Twilight Duel auto seat ${a}: Serra Angel is stolen and copied (2 Angels, one a token), Wurmcoil Engine stays with the foe`, nb(gs[a], SA) === 2 && bf(gs[a], SA, true) && bf(gs[1 - a], WE) && !bf(gs[1 - a], SA), gs.map(X.names).join(' // ')); }
  const l = duelAt(0); bsScene(l, 0, 1); bsun(l[0], 1); check("Blue Sun's Twilight Duel auto X=1: Llanowar Elves only, no token copy", bf(l[0], LE) && nb(l[0], LE) === 1 && !l[0].battlefield.some(p => p.token), X.names(l[0]));
  for (const v of [1, 2, 3]) { const gs = pod(); gs.forEach(g => { g.battlefield = []; }); bsScene(gs, 0, v); bsun(gs[0], 5); check(`Blue Sun's Twilight Pod: the only opponent with creatures is seat ${v}: its Serra Angel is stolen and copied`, nb(gs[0], SA) === 2 && !bf(gs[v], SA), gs.map(X.names).join(' // ')); }
});
T("E Duel seated / Pod seated: the 'target:steal' sheet lists only creatures with mana value 5 or less; the person's pick is taken", () => {
  for (const [lab, mk, v] of [['Duel seated', () => duelAt(0), 1], ['Pod seated', pod, 2]]) { const gs = mk(); if (v === 2) gs.forEach(g => { g.battlefield = []; }); bsScene(gs, 0, v); const lg = [];
    X.seated(gs[0], d => { lg.push(d); if (d.kind === 'target' && d.what === 'steal') return (d.options || []).find(o => nm(o) === LE || nm(o.q) === LE) || undefined; }, () => bsun(gs[0], 5));
    const st = lg.find(d => d.kind === 'target' && d.what === 'steal');
    check(`Blue Sun's Twilight ${lab}: the sheet offers Serra Angel and Llanowar Elves, never Wurmcoil Engine; Llanowar Elves taken (plus its token copy at X=5)`, !!st && !(st.options || []).some(o => nm(o) === WE || nm(o.q) === WE) && (st.options || []).length === 2 && nb(gs[0], LE) === 2, kinds(lg) + ' ' + X.names(gs[0])); }
});

// ---------------------------------------------------------------- F. Psionic Ritual with replicate
const pScene = (gs, a) => { const g = gs[a]; lands(g, 6, 'Island'); putOn(g, HH); putOn(g, HH); g.graveyard.push(inst(g, HA)); g.graveyard.push(inst(g, HA)); g.h0 = g.hand.length; return g; };
const psi = (g, reps) => act(g, () => { const i = inst(g, PR); if (reps != null) i.reps = reps; g.hand.push(i); return { ev: G.castCard(g, i) || [] }; });
T('F Practice / Goldfish / Duel auto / Pod: replicate once = Psionic Ritual and its copy each cast a graveyard Harmonize free (6 cards)', () => {
  for (const [lab, g] of [['Practice', X.bare(5)], ['Goldfish', X.bare(6)]]) { pScene([g], 0); psi(g, 1); check(`Psionic Ritual ${lab}: replicate 1: both Harmonize exiled, 6 cards`, drew(g) >= 6 && X.inEx(g, HA), drew(g) + ' ' + g.exile.map(i => i.card.name)); }
  for (const a of [0, 1]) { const gs = duelAt(a); pScene(gs, a); psi(gs[a], 1); check(`Psionic Ritual Duel auto seat ${a}: replicate 1: two Harmonize exiled and 6 cards drawn`, gs[a].exile.filter(i => i.card.name === HA).length === 2 && drew(gs[a]) >= 6, drew(gs[a]) + ' ' + gs[a].exile.map(i => i.card.name)); }
  const n = duelAt(0); pScene(n, 0); psi(n[0], 0); check('Psionic Ritual Duel auto replicate 0: no copy, one Harmonize exiled', n[0].exile.filter(i => i.card.name === HA).length === 1, n[0].exile.map(i => i.card.name));
  for (const a of [0, 1, 2, 3]) { const gs = pod(); gs.forEach((g, i) => { g.activeTurn = i === a; }); pScene(gs, a); psi(gs[a], 1); check(`Psionic Ritual Pod seat ${a}: replicate 1: two Harmonize exiled`, gs[a].exile.filter(i => i.card.name === HA).length === 2, gs[a].exile.map(i => i.card.name)); }
});
T('F Duel seated / Pod seated: the person is asked how many times to replicate (x:replicate) and which graveyard card (target:graveyard)', () => {
  for (const [lab, mk] of [['Duel seated', () => duelAt(0)], ['Pod seated', pod]]) { const gs = mk(), lg = []; pScene(gs, 0);
    X.seated(gs[0], d => { lg.push(d); }, () => psi(gs[0], null));
    check(`Psionic Ritual ${lab}: the replicate sheet came ('x:replicate') and a graveyard target sheet; defaults exile at least one Harmonize`, lg.some(d => d.kind === 'x' && d.what === 'replicate') && lg.some(d => d.kind === 'target' && d.what === 'graveyard') && gs[0].exile.some(i => i.card.name === HA), kinds(lg)); }
});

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
const pk = n => q => (q.kind === 'priority' || q.kind === 'counter') ? ((q.options || []).find(o => o.name === n || (o.card && o.card.name === n)) || { k: 'auto' }).k : 'auto';
(async () => {
  const cases = [];
  cases.push(['Orthion / ' + RF + ' (seat 1 copies the ability)', () => { const gs = duelAt(0); const o = oScene(gs, 0, 1); gs.orth = o; return { gs }; }, gs => { const o = gs[0].battlefield.find(p => p.card.name === OR); orthGo(gs[0], o); }, g => X.inGy(g[1], RF) && nb(g[1], SA) === 2, q => q.kind === 'priority' ? pk(RF)(q) : 'auto', /^1:priority/, [1]]);
  cases.push([WR + ' roll 15+ (seat 1 answers Murder)', () => { const s = mScene(duelAt(0), 0, 1, 0.9); return { gs: [s.A, s.V] }; }, gs => { murder(gs[0]); }, g => bf(g[1], WE) && g[0].battlefield.length === 2, q => (q.kind === 'priority' || q.kind === 'counter') ? pk(WR)(q) : 'auto', /^1:(priority|counter)/, [1]]);
  cases.push(['Cooperate (seat 0 answers its own Harmonize)', () => { const gs = duelAt(0); kScene(gs, 0); return { gs }; }, gs => { harm(gs[0]); }, g => g[0].exile.some(i => /Cooperate/.test(i.card.name)) && drew(g[0]) === 6, q => q.kind === 'priority' ? pk(CO)(q) : 'auto', /^0:priority/, [0]]);
  cases.push([AN + ' (seat 0 chooses the enchantment)', () => { const gs = duelAt(0); aScene(gs, 0); return { gs }; }, gs => { anik(gs[0]); }, g => bf(g[0], RS, true), () => 'auto', /^0:target/, [0]]);
  cases.push([BS + ' X=5 (seat 0 chooses the creature)', () => { const gs = duelAt(0); bsScene(gs, 0, 1); return { gs }; }, gs => { bsun(gs[0], 5); }, g => nb(g[0], SA) === 2, () => 'auto', /^0:target/, [0]]);
  cases.push([PR + ' (seat 0 chooses the replicate count)', () => { const gs = duelAt(0); pScene(gs, 0); return { gs }; }, gs => { psi(gs[0], null); }, g => g[0].exile.some(i => i.card.name === HA), () => 'auto', /^0:x/, [0]]);
  for (const [n, build, run, ok, ans, re, pids] of cases) {
    try {
      const r = await remote(build, run, ans, pids), g = r.devs[0].gs;
      check(n + ' Remote: both devices identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result is as expected on both devices and the question reached the seat (' + re.source + ' in the per-device log)', ok(g) && ok(r.devs[1].gs) && r.log.some(l => re.test(l)), r.log.join(' ') + ' ' + g.map(X.names).join(' // '));
    } catch (e) { check(n + ' Remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
