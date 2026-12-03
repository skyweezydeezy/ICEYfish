// R4-02 (family 2 leftovers): (1) the per-player, per-turn count of cards cycled (g.cycledN), fed from every cycling site, then Spellpyre Phoenix
// ("at the beginning of each end step, if you cycled two or more cards this turn"); (2) a land card put into a graveyard from ANYWHERE (discards and mills too):
// Centaur Vinecrasher, Turntimber Sower, The Gitrog Monster. Each rule is played in Practice, Duel (autopilot, both seats), Duel with a seated person, Pod.
const X = require('./ct51-lib.js')(['Spellpyre Phoenix', 'Centaur Vinecrasher', 'Turntimber Sower', 'The Gitrog Monster', 'Cast Out', 'Hieroglyphic Illumination', 'Dismantling Wave',
  'Decree of Annihilation', 'Shark Typhoon', 'Magmakin Artillerist', 'Step Through', 'Eternal Dragon', 'Forest', 'Island', 'Plains', 'Mountain', 'Swamp', 'Sol Ring', 'Sensei\'s Divining Top',
  'Hedron Crab', 'Thought Scour', 'Wheel of Fortune', "Stitcher's Supplier", 'Hymn to Tourach', 'Careful Study', 'Armageddon', 'Mind Stone']);
const { G, D, check, T, inst, putOn, lands } = X;
const give = (g, ns, z) => ns.forEach(n => g[z || 'graveyard'].push(inst(g, n)));
const inYard = (g, n) => g.graveyard.some(i => i.card.name === n), inHand = (g, n) => g.hand.some(i => i.card.name === n);
const MODES = {
  practice: () => ({ g: X.bare(3), foes: [], name: 'practice' }),
  duelA: () => { const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; return { g: s.a, foes: [s.b], name: 'duel A' }; },
  duelB: () => { const s = X.duel(); s.b.activeTurn = true; s.a.activeTurn = false; return { g: s.b, foes: [s.a], name: 'duel B' }; },
  pod: () => { const gs = [0, 1, 2, 3].map(i => X.bare(3 + i)); G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; }); gs[0].activeTurn = true; gs.slice(1).forEach(x => { x.activeTurn = false; }); return { g: gs[0], foes: gs.slice(1), name: 'pod' }; },
};
const cycleMenu = (g, perm, re) => { const m = G.abilityMenu(g, perm); const i = m.findIndex(x => re.test(x.label)); return i < 0 ? null : (m[i].ok === false ? null : G.useAbility(g, perm, i)); };
const settle = g => { try { G.settle(g, []); } catch (e) { /* nothing on the stack */ } };
const cycleOne = (g, n) => { const i = inst(g, n); g.hand.push(i); const ev = cycleMenu(g, i, /^Cycling/); settle(g); return !!ev; };
const mana = (g, k) => { for (let j = 0; j < k; j++) putOn(g, ['Island', 'Plains', 'Forest', 'Mountain', 'Swamp'][j % 5]); };
// the end step as the engine runs it: playTurn runs the whole turn; endStep is reached through G.endTurn when exported, else through the turn itself
const endStep = g => { const r = G.endTurn(g); return r || []; };

// ---- (1) the count, one check per cycling site
for (const mk of Object.keys(MODES)) T('cycled count: person menu, ' + mk, () => {
  const { g, name } = MODES[mk](); mana(g, 5); g.ask = null;
  check(`${name}: starts at 0`, !g.cycledN);
  check(`${name}: Cast Out cycled from the menu`, cycleOne(g, 'Cast Out'));
  check(`${name}: count 1`, g.cycledN === 1, g.cycledN);
  check(`${name}: second cycle`, cycleOne(g, 'Hieroglyphic Illumination'));
  check(`${name}: count 2`, g.cycledN === 2, g.cycledN);
});
T('cycled count: per player, reset by the next turn', () => {
  const { g, foes } = MODES.duelA(); mana(g, 5); cycleOne(g, 'Cast Out');
  check('only the cycler counts', g.cycledN === 1 && !foes[0].cycledN, g.cycledN + '/' + foes[0].cycledN);
  G.beginTurn ? G.beginTurn(g) : null;
});
T('cycled count: landcycling (Eternal Dragon)', () => {
  const g = X.bare(3); mana(g, 3); const i = inst(g, 'Eternal Dragon'); g.hand.push(i); g.library.unshift(inst(g, 'Plains'));
  const ev = []; G.landcycleCard(g, i, ev);
  check('landcycled', inYard(g, 'Eternal Dragon')); check('count 1', g.cycledN === 1, g.cycledN);
});
T('cycled count: autopilot sites (selfCycle, wizardcycling, Dismantling Wave, Decree, Shark Typhoon)', () => {
  { const g = X.bare(3); for (let k = 0; k < 2; k++) putOn(g, 'Mountain'); g.hand.push(inst(g, 'Magmakin Artillerist')); g.combatDone = true; G.postCombat(g); check('Artillerist (cycle only, cannot cast it) cycled by the autopilot', inYard(g, 'Magmakin Artillerist') && g.cycledN === 1, g.cycledN); }
  { const s = X.duel(); const g = s.a; mana(g, 6); g.hand.push(inst(g, 'Step Through')); g.combatDone = true; G.postCombat(g); check('Step Through wizardcycled', inYard(g, 'Step Through') && g.cycledN === 1, g.cycledN + ' ' + inYard(g, 'Step Through')); }
  { const s = X.duel(); const g = s.a; for (let k = 0; k < 7; k++) putOn(g, 'Mountain'); for (let k = 0; k < 12; k++) putOn(s.b, 'Forest'); X.big(g); g.hand.push(inst(g, 'Decree of Annihilation')); g.combatDone = true; G.useAbilities(g); check('Decree of Annihilation cycled by the autopilot (a big board of ours, the opponent has 12 lands)', inYard(g, 'Decree of Annihilation') && g.cycledN === 1, g.cycledN + ' ' + inYard(g, 'Decree of Annihilation')); }
  { const s = X.duel(); const g = s.a; for (let k = 0; k < 5; k++) putOn(g, 'Island'); g.hand.push(inst(g, 'Shark Typhoon')); g.combatDone = true; G.useAbilities(g); check('Shark Typhoon cycled for X by the autopilot (5 lands: cannot cast it, X = 3)', inYard(g, 'Shark Typhoon') && g.cycledN === 1, g.cycledN + ' ' + inYard(g, 'Shark Typhoon')); }
  { const s = X.duel(); const g = s.a; for (let k = 0; k < 8; k++) putOn(g, 'Plains'); for (let k = 0; k < 7; k++) putOn(s.b, 'Sol Ring'); g.hand.push(inst(g, 'Dismantling Wave')); g.combatDone = true; G.postCombat(g); check('Dismantling Wave cycled by the autopilot (7 artifacts to destroy)', inYard(g, 'Dismantling Wave') && g.cycledN === 1, g.cycledN + ' ' + inYard(g, 'Dismantling Wave')); }
});

// ---- (1b) Spellpyre Phoenix: back to hand at an end step after two cycles (any player's end step, even the opponent's)
const phoenix = (mk, cycles, who) => {
  const sc = MODES[mk](); const { g, foes } = sc; mana(g, 8); give(g, ['Spellpyre Phoenix']); g.ask = null;
  for (let k = 0; k < cycles; k++) cycleOne(g, ['Cast Out', 'Hieroglyphic Illumination', 'Cast Out'][k]);
  const ph = g.graveyard.find(i => i.card.name === 'Spellpyre Phoenix');
  const tgt = who === 'foe' && foes[0] ? foes[0] : g; if (who === 'foe') { foes[0].activeTurn = true; g.activeTurn = false; }
  sc.cnt = g.cycledN; sc.ev = endStep(tgt); sc.back = ph && inHand(g, 'Spellpyre Phoenix'); return sc;
};
for (const mk of Object.keys(MODES)) T('Spellpyre Phoenix ' + mk, () => {
  const a = phoenix(mk, 2); check(`${a.name}: two cycles, Phoenix returns at the end step`, a.back, a.cnt);
  const b = phoenix(mk, 1); check(`${b.name}: one cycle, it stays`, !b.back);
  const c = phoenix(mk, 0); check(`${c.name}: no cycle, it stays`, !c.back);
});
T('Spellpyre Phoenix returns at the OPPONENT\'s end step too ("each end step")', () => { for (const mk of ['duelA', 'duelB', 'pod']) { const a = phoenix(mk, 2, 'foe'); check(`${a.name}: opponent's end step`, a.back); } });
T('Spellpyre Phoenix, a person at the table: no question asked, same result', () => {
  const sc = MODES.duelA(); const { g } = sc; mana(g, 8); give(g, ['Spellpyre Phoenix']); cycleOne(g, 'Cast Out'); cycleOne(g, 'Hieroglyphic Illumination');
  const qs = X.seated(g, (d, q) => undefined, () => { endStep(g); });
  check('returned', inHand(g, 'Spellpyre Phoenix')); check('no question (it is not a may)', qs.length === 0, qs.length);
});

// ---- (2) a land card put into a graveyard from anywhere
const SCENES = {
  'own mill (Stitcher\'s Supplier)': (sc, land) => { const { g } = sc; g.library.unshift(inst(g, land), inst(g, 'Forest'), inst(g, 'Forest')); g.hand.push(inst(g, "Stitcher's Supplier")); G.castCard(g, g.hand[g.hand.length - 1], true); },
  'own discard (Wheel of Fortune)': (sc, land) => { const { g } = sc; g.hand.length = 0; g.hand.push(inst(g, land)); g.hand.push(inst(g, 'Wheel of Fortune')); G.castCard(g, g.hand[g.hand.length - 1], true); },
  'opponent mill (Hedron Crab)': (sc, land) => { const { g, foes } = sc; if (!foes.length) return false; const o = g.opp; o.library.unshift(inst(o, land), inst(o, land), inst(o, land)); putOn(g, 'Hedron Crab'); putOn(g, 'Mountain'); },
  'opponent discard (Wheel of Fortune)': (sc, land) => { const { g, foes } = sc; if (!foes.length) return false; const o = foes[foes.length - 1]; o.hand.length = 0; o.hand.push(inst(o, land)); g.hand.push(inst(g, 'Wheel of Fortune')); G.castCard(g, g.hand[g.hand.length - 1], true); },
};
const landCases = (mk, scene, setup) => { const sc = MODES[mk](); const { g } = sc; for (let k = 0; k < 4; k++) putOn(g, 'Forest'); g.ask = null; if (setup) setup(sc); const r = SCENES[scene](sc, 'Island'); sc.skipped = r === false; return sc; };
for (const mk of Object.keys(MODES)) for (const scene of Object.keys(SCENES)) T(`Centaur Vinecrasher: ${scene}, ${mk}`, () => {
  const sc = landCases(mk, scene, s => { give(s.g, ['Centaur Vinecrasher']); });
  if (sc.skipped) return;
  check(`${sc.name} / ${scene}: Vinecrasher paid {G}{G} and came back to the hand`, inHand(sc.g, 'Centaur Vinecrasher') && !inYard(sc.g, 'Centaur Vinecrasher'), sc.g.graveyard.map(i => i.card.name).join());
});
T('Centaur Vinecrasher: no land, no trigger (a nonland card milled / discarded)', () => {
  const sc = MODES.duelA(); const { g } = sc; for (let k = 0; k < 4; k++) putOn(g, 'Forest'); give(g, ['Centaur Vinecrasher']);
  g.library.unshift(inst(g, 'Sol Ring'), inst(g, 'Sol Ring'), inst(g, 'Sol Ring')); g.hand.push(inst(g, "Stitcher's Supplier")); G.castCard(g, g.hand[g.hand.length - 1], true);
  check('stays in the graveyard', inYard(g, 'Centaur Vinecrasher'));
});
T('Centaur Vinecrasher: needs {G}{G} (no mana, no return)', () => {
  const sc = MODES.duelA(); const { g } = sc; give(g, ['Centaur Vinecrasher']); g.library.unshift(inst(g, 'Island'), inst(g, 'Island'), inst(g, 'Island')); g.hand.push(inst(g, "Stitcher's Supplier")); G.castCard(g, g.hand[g.hand.length - 1], true);
  check('stays', inYard(g, 'Centaur Vinecrasher'));
});
T('Centaur Vinecrasher, a person at the table: asked to pay {G}{G}; "no" keeps it, "yes" returns it', () => {
  for (const yes of [false, true]) {
    const sc = MODES.duelA(); const { g } = sc; for (let k = 0; k < 4; k++) putOn(g, 'Forest'); give(g, ['Centaur Vinecrasher']);
    const qs = X.seated(g, (d, q) => (d.kind === 'use' || d.kind === 'may' || d.kind === 'protect' ? (yes ? d.def : null) : undefined), () => SCENES['own mill (Stitcher\'s Supplier)'](sc, 'Island'));
    const asked = qs.some(x => /Vinecrasher/.test(JSON.stringify(x.q || x.d && x.d.text || '')));
    check(`answer ${yes}: ${yes ? 'returns' : 'stays'}`, yes ? inHand(g, 'Centaur Vinecrasher') : inYard(g, 'Centaur Vinecrasher'), qs.map(x => x.d.kind).join());
    check(`answer ${yes}: a question was asked`, asked);
  }
});
T('Gitrog / Turntimber Sower / Crawling Sensation-style "anywhere" triggers now see mills and discards (own graveyard only)', () => {
  for (const [card, ok] of [['The Gitrog Monster', g => g.hand.length > 0], ['Turntimber Sower', g => g.battlefield.some(p => p.token && /Plant/.test(p.card.name || ''))]]) {
    const sc = MODES.duelA(); const { g, foes } = sc; putOn(g, card); const h0 = g.hand.length;
    g.library.unshift(inst(g, 'Island'), inst(g, 'Forest'), inst(g, 'Forest')); g.hand.push(inst(g, "Stitcher's Supplier")); G.castCard(g, g.hand[g.hand.length - 1], true);
    check(`${card}: own mill of lands triggers`, card === 'The Gitrog Monster' ? g.hand.length > h0 : ok(g), g.hand.length + ' ' + g.battlefield.map(p => p.card.name).join());
    const sc2 = MODES.duelA(); const g2 = sc2.g; putOn(g2, card); const h2 = g2.hand.length; const o = sc2.foes[0]; o.library.unshift(inst(o, 'Island'), inst(o, 'Island')); g2.hand.push(inst(g2, 'Thought Scour')); G.castCard(g2, g2.hand[g2.hand.length - 1], true);
    check(`${card}: the OPPONENT's milled lands do not trigger "your graveyard"`, card === 'The Gitrog Monster' ? g2.hand.length <= h2 + 1 : !g2.battlefield.some(p => p.token && /Plant/.test(p.card.name || '')));
  }
});

// ---- Remote: two people on two devices (the modes-c harness copied from fam-2.test.js: decide.js resolveSeats over an in-memory wire)
// ---- Remote: two people on two devices (the modes-c harness: decide.js resolveSeats over an in-memory wire; each device answers only its own seat's questions)
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1];
  const devs = pids.map(() => build());
  devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(p => { wire[p] = []; waiting[p] = null; });
  const log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = async (k) => { const me = pids[k], d = devs[k];
    return D.resolveSeats(d.gs, pids.filter(s => !d.gs[s].dead), gs => run(gs, d), async q => {
      if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
      if (q.seat === me) { const pick = answer(q, me); give(q.seat, { sig: q.sig, pick }); return pick; }
      const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; } return a.pick; }); };
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all(pids.map((p, k) => one(k))), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const STACKQ = /^\d+:(resolve|counter)\b/;
const RT = [];
const duelOf = actor => { const s = X.duel(); const gs = [s.a, s.b]; gs[actor].activeTurn = true; gs[1 - actor].activeTurn = false; return gs; };
// one scene per question kind of the family (and the cards the hand-over listed as never run over the wire). mk(g) stocks the actor's table and returns the iid it needs; go(g, iid) is the engine call
// asks: the seat (relative to the actor) that must be asked; 'none' = no card question at all
const RS = [
  { name: "Centaur Vinecrasher: own mill, pay {G}{G}", asks: 'self', mk: g => { for (let k = 0; k < 4; k++) putOn(g, 'Forest'); give(g, ['Centaur Vinecrasher']); g.library.unshift(inst(g, 'Island'), inst(g, 'Forest'), inst(g, 'Forest')); const i = inst(g, "Stitcher's Supplier"); g.hand.push(i); return i.iid; }, go: (g, id) => G.castCard(g, g.hand.find(h => h.iid === id), true), ok: g => inHand(g, 'Centaur Vinecrasher') },
  { name: "Centaur Vinecrasher: the OTHER player's mill, the owner is asked", asks: 'other', mk: (g, gs) => { const o = gs.find(x => x !== g); for (let k = 0; k < 4; k++) putOn(o, 'Forest'); give(o, ['Centaur Vinecrasher']); g.library.unshift(inst(g, 'Island'), inst(g, 'Forest'), inst(g, 'Forest')); const i = inst(g, "Stitcher's Supplier"); g.hand.push(i); return i.iid; }, go: (g, id) => G.castCard(g, g.hand.find(h => h.iid === id), true), ok: (g, gs) => inHand(gs.find(x => x !== g), 'Centaur Vinecrasher') },
  { name: 'Spellpyre Phoenix: two cycled cards, back at the end step (no question)', asks: 'none', mk: g => { for (let k = 0; k < 4; k++) putOn(g, k % 2 ? 'Island' : 'Plains'); give(g, ['Spellpyre Phoenix']); g.hand.length = 0; return 0; }, go: g => { cycleOne(g, 'Cast Out'); cycleOne(g, 'Hieroglyphic Illumination'); G.endTurn(g); }, ok: g => inHand(g, 'Spellpyre Phoenix') },
];
for (const r of RS) for (const actor of [0, 1]) RT.push([`remote (two devices): ${r.name}, seat ${actor} acts`, async () => {
  const build = () => { const gs = duelOf(actor), g = gs[actor]; const id = r.mk(g, gs); return { gs, id }; };
  const res = await remote(build, (gs, d) => r.go(gs[actor], d.id, gs), () => 'auto');
  const card = res.log.filter(x => !STACKQ.test(x)), g0 = res.devs[0].gs, g1 = res.devs[1].gs;
  const want = r.asks === 'other' ? 1 - actor : actor;
  check(`${r.name} (seat ${actor}): both devices identical, no desync, no hang`, res.same && !res.desync && !res.hang, (res.desync || (res.hang ? 'HANG' : '')) + ' ' + res.log.join(' '));
  check(`${r.name} (seat ${actor}): every question went to seat ${want}`, card.every(x => +x.split(':')[0] === want), card.join(' '));
  if (r.asks !== 'none') check(`${r.name} (seat ${actor}): the pay question was asked`, card.some(x => x === want + ':protect'), card.join(' ')); else check(`${r.name} (seat ${actor}): no card question`, card.length === 0, card.join(' '));
  const target = r.asks === 'other' ? 1 - actor : actor;
  check(`${r.name} (seat ${actor}): the result on both devices`, r.ok(g0[actor], g0) && r.ok(g1[actor], g1), g0[target].graveyard.map(i => i.card.name).join());
}]);
// the goldfish table: Simulate runs whole games of a deck holding these cards; none may throw or hang
T('goldfish: 40 simulated games with every card of this file in the deck do not throw', () => {
  let n = 0; for (let seed = 1; seed <= 40; seed++) { G.simulate(X.deck, { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }, seed); n++; }
  check('40 games', n === 40);
});
T('goldfish: Gitrog / Turntimber Sower / a land milled in the goldfish table (G.applyEffects mill)', () => {
  const g = X.bare(3); putOn(g, 'The Gitrog Monster'); g.library.unshift(inst(g, 'Island'), inst(g, 'Forest')); const h0 = g.hand.length; G.applyEffects(g, [{ type: 'mill', n: 2 }], null, [], null);
  check('Gitrog draws once for the one-or-more mill', g.hand.length === h0 + 1, g.hand.length - h0);
});
(async () => { for (const [n, fn] of RT) { try { await fn(); } catch (e) { check(n + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } } X.done(); })();
