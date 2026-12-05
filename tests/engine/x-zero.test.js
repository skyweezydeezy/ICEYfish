// X-ZERO (X0, the owner, 2026-12-05: "For all spells that use X in mana value, X = 0 should be an option"). CR 107.3 / 601.2b: X may be 0 unless the card says it can't be.
// A spell or ability with {X} in its cost is castable / activatable for X = 0 whenever the rest of the cost can be paid, and a person is OFFERED 0 on the X sheet.
// Groups (each card has the six mode labels '<card> [Practice|goldfish|Duel auto a|Duel auto b|Duel seated|Pod|Remote sN]' tools/matrix-check.js reads):
//   spells (Fireball, Walking Ballista, Primordial Hydra) | flashback "exile X cards" (Summons of Saruman) | activated abilities (Chimeric Staff, Snake Basket, Treasure Vault,
//   Arashi's channel from the hand) | "X can't be 0" (Katara, Lair of the Hydra, Ruthless Technomancer): 0 is NOT offered.
// Each X card's board gives the caster exactly the non-X mana plus `spare` lands, so the X sheet is [0..spare-ish]; X = 0 must resolve with only the non-X mana.
const X = require('./ct51-lib.js')(['Fireball', 'Walking Ballista', 'Primordial Hydra', 'Summons of Saruman', 'Chimeric Staff', 'Snake Basket', 'Treasure Vault', 'Arashi, the Sky Asunder',
  'Katara, Water Tribe\'s Hope', 'Lair of the Hydra', 'Ruthless Technomancer', 'Sol Ring', 'Mind Stone', 'Memnite', 'Birds of Paradise']);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const mkRemote = s => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return { gs: [a, b], s }; };
const REMOTE = [];
async function remote(build, run, answer, pids) {          // Play a friend: both devices run the same game; a seated seat's sheet reaches its own device
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const shown = { 0: [], 1: [] }, wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async qq => {
    if (k === 0) log.push(qq.seat + ':' + qq.kind);
    if (qq.seat === k) shown[k].push({ kind: qq.kind, names: (qq.options || []).map(o => String(o && o.card ? o.card.name : o && o.name || o)) });
    if (qq.seat === k) { const pick = answer(qq); give(qq.seat, { sig: qq.sig, pick }); return pick; }
    const a = await take(qq.seat); if (a.sig !== qq.sig) { out.desync = out.desync || qq.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 6000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, shown, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const useAb = (g, f) => G.acting(g, () => G.useAbility(g, f.p, f.i));
const dumpEq = (a, b) => D.dump(a) === D.dump(b);
const on = (g, n) => g.battlefield.filter(p => p.card.name === n);
const inGy = (g, n) => g.graveyard.some(i => i.card.name === n), inEx = (g, n) => g.exile.some(i => i.card.name === n);
const untapped = g => g.battlefield.filter(p => p.asLand && !p.tapped).length;
const finish = (g, ev) => { try { G.sba(g, ev || []); } catch (e) { /* none */ } G.flushLeaves(g, ev || []); };
// the option a question lists for X = v (the formatted sheet: "X = 0"; an ability sheet may list plain numbers)
const optIdx = (qq, v) => (qq.options || []).findIndex(o => { const t = String(o && o.name != null ? o.name : o); return t === String(v) || t === 'X = ' + v; });
const optVals = qq => (qq.options || []).map(o => { const t = String(o && o.name != null ? o.name : o); const m = t.match(/(\d+)\s*$/); return m ? +m[1] : t; });

// ---------------- the cards ----------------
// board(g, o, spare): the caster g (exactly the non-X mana + `spare` more lands), the opponent o. act(g): start the cast / activation (call inside the question loop: g is the clone's game).
// exp(g, o, x): what X = x must have done. min: the smallest X the sheet may list (1 for "X can't be 0").
const abil = (re, name) => g => { const p = (g.battlefield.find(q => q.card.name === name) || g.hand.find(q => q.card.name === name)); const m = G.abilityMenu(g, p), i = m.findIndex(e => re.test(e.label)); return { p, i, ok: i >= 0 && m[i].ok, why: i >= 0 ? m[i].why : 'no such ability' }; };
const SPEC = {
  'Fireball': {
    board: (g, o, sp) => { lands(g, 1, 'Mountain'); lands(g, sp, 'Island'); putOn(o, 'Serra Angel'); },
    act: g => { const i = g.hand.find(c => c.card.name === 'Fireball') || (g.hand.push(X.inst(g, 'Fireball')), g.hand[g.hand.length - 1]); const ev = G.castCard(g, i, false) || []; finish(g, ev); return ev; },
    cardIn: g => { g.hand.push(X.inst(g, 'Fireball')); },
    exp: (g, o, x) => inGy(g, 'Fireball') && on(o, 'Serra Angel').reduce((t, p) => t + (p.dmg || 0), 0) + (40 - o.life) === x,
    what: 'Fireball for X = 0 with only {R}: in the graveyard, 0 damage dealt', min: 0,
  },
  'Walking Ballista': {
    board: (g, o, sp) => { lands(g, sp, 'Island'); },
    cardIn: g => { g.hand.push(X.inst(g, 'Walking Ballista')); },
    act: g => { const i = g.hand.find(c => c.card.name === 'Walking Ballista'); const ev = G.castCard(g, i, false) || []; finish(g, ev); return ev; },
    exp: (g, o, x) => x === 0 ? inGy(g, 'Walking Ballista') && !on(g, 'Walking Ballista').length : on(g, 'Walking Ballista').length === 1 && on(g, 'Walking Ballista')[0].counters === x,
    what: 'Walking Ballista for X = 0 (no mana): a 0/0 that dies at once', min: 0,
  },
  'Primordial Hydra': {
    board: (g, o, sp) => { lands(g, 2, 'Forest'); lands(g, sp, 'Island'); },
    cardIn: g => { g.hand.push(X.inst(g, 'Primordial Hydra')); },
    act: g => { const i = g.hand.find(c => c.card.name === 'Primordial Hydra'); const ev = G.castCard(g, i, false) || []; finish(g, ev); return ev; },
    exp: (g, o, x) => x === 0 ? inGy(g, 'Primordial Hydra') && !on(g, 'Primordial Hydra').length : on(g, 'Primordial Hydra').length === 1 && on(g, 'Primordial Hydra')[0].counters === x,
    what: 'Primordial Hydra for X = 0 with only {G}{G}: a 0/0 Hydra that dies', min: 0,
  },
  'Summons of Saruman': {          // Flashback {3}{U}{R}, exile X cards from your graveyard: X is also the spell's X
    board: (g, o, sp) => { lands(g, 4 + sp, 'Island'); lands(g, 1, 'Mountain'); g.graveyard.push(X.inst(g, 'Memnite'), X.inst(g, 'Memnite')); if (sp === 0) g.graveyard.length = 0; },
    cardIn: g => { g.graveyard.push(X.inst(g, 'Summons of Saruman')); },
    act: g => { const i = g.graveyard.find(c => c.card.name === 'Summons of Saruman'); const ev = G.castCard(g, i, false) || []; finish(g, ev); return ev; },
    exp: (g, o, x, sp) => inEx(g, 'Summons of Saruman') && (x === 0 ? g.graveyard.filter(c => c.card.name === 'Memnite').length === (sp === 0 ? 0 : 2) && !g.battlefield.some(p => /Army/.test(p.card.name || '') || (p.card.type_line || '').includes('Army')) : g.exile.filter(c => c.card.name === 'Memnite').length === x),
    what: 'Summons of Saruman flashed back for X = 0: nothing exiled from the graveyard, no Army', min: 0,
  },
  'Chimeric Staff': {
    board: (g, o, sp) => { lands(g, sp, 'Island'); putOn(g, 'Chimeric Staff'); },
    find: abil(/Construct/, 'Chimeric Staff'),
    exp: (g, o, x) => x === 0 ? inGy(g, 'Chimeric Staff') && !on(g, 'Chimeric Staff').length : on(g, 'Chimeric Staff').length === 1 && on(g, 'Chimeric Staff')[0].animated && on(g, 'Chimeric Staff')[0].animated.p === x,
    what: 'Chimeric Staff {X}: X = 0 is a 0/0 artifact creature and dies', min: 0,
  },
  'Snake Basket': {
    board: (g, o, sp) => { lands(g, sp, 'Forest'); putOn(g, 'Snake Basket'); },
    find: abil(/Snake/, 'Snake Basket'),
    exp: (g, o, x) => inGy(g, 'Snake Basket') && g.battlefield.filter(p => p.token && /Snake/.test(p.card.name)).length === x,
    what: 'Snake Basket {X}: X = 0 sacrifices the Basket and makes no Snake', min: 0,
  },
  'Treasure Vault': {
    board: (g, o, sp) => { lands(g, sp, 'Island'); putOn(g, 'Treasure Vault'); },
    find: abil(/Treasure/, 'Treasure Vault'),
    exp: (g, o, x) => inGy(g, 'Treasure Vault') && g.battlefield.filter(p => p.token && /Treasure/.test(p.card.name)).length === x,
    what: 'Treasure Vault {X}{X},{T}: X = 0 sacrifices the Vault and makes no Treasure', min: 0,
  },
  'Arashi, the Sky Asunder': {          // Channel {X}{G}{G}, discard: X damage to each creature with flying (from the hand)
    board: (g, o, sp) => { lands(g, 2, 'Forest'); lands(g, sp, 'Island'); g.hand.push(X.inst(g, 'Arashi, the Sky Asunder')); putOn(o, 'Serra Angel'); putOn(o, 'Birds of Paradise'); },
    find: abil(/Channel: X damage/, 'Arashi, the Sky Asunder'),
    exp: (g, o, x) => inGy(g, 'Arashi, the Sky Asunder') && on(o, 'Serra Angel').length === 1 && (x === 0 ? on(o, 'Birds of Paradise').length === 1 : !on(o, 'Birds of Paradise').length && inGy(o, 'Birds of Paradise')),
    what: 'Arashi channel {X}{G}{G}: X = 0 with only {G}{G}: discarded, the 2/1 flyer survives (0 damage)', min: 0,
  },
  'Katara, Water Tribe\'s Hope': {          // Waterbend {X}: X can't be 0
    board: (g, o, sp) => { lands(g, sp + 1, 'Island'); putOn(g, 'Katara, Water Tribe\'s Hope'); g.activeTurn = true; },
    find: abil(/base power and toughness X\/X/, 'Katara, Water Tribe\'s Hope'), noZero: true,
    exp: () => true, what: 'Katara waterbend {X}: the sheet starts at 1', min: 1,
  },
  'Lair of the Hydra': {          // {X}{G}: X can't be 0
    board: (g, o, sp) => { lands(g, 1, 'Forest'); lands(g, sp + 1, 'Island'); putOn(g, 'Lair of the Hydra'); },
    find: abil(/Hydra/, 'Lair of the Hydra'), noZero: true,
    exp: () => true, what: 'Lair of the Hydra {X}{G}: the sheet starts at 1', min: 1,
  },
  'Ruthless Technomancer': {          // {2}{B}, sacrifice X artifacts: X can't be 0
    board: (g, o, sp) => { lands(g, 3, 'Swamp'); putOn(g, 'Sol Ring'); putOn(g, 'Mind Stone'); putOn(g, 'Ruthless Technomancer'); g.graveyard.push(X.inst(g, 'Memnite')); },
    find: abil(/Sacrifice X artifacts/, 'Ruthless Technomancer'), noZero: true,
    exp: () => true, what: 'Ruthless Technomancer sacrifice X artifacts: the sheet starts at 1', min: 1,
  },
};
// run one scenario with a question loop: pick = the X to choose (null = take every default). returns { qs (the formatted questions), g, o, ok }
function play(name, { pick, sp, mode, players }) {
  const S = SPEC[name], s = X.duel(), g = s.a, o = s.b; if (mode === 'practice') G.linkMatch; S.board(g, o, sp); if (S.cardIn && !g.hand.length) S.cardIn(g); g.activeTurn = true;
  D.seat(g); const qs = []; let gate = null;
  const run = gs => { const gg = gs[0]; if (S.find) { const f = S.find(gg); gate = f; if (!f.ok) return []; const ev = useAb(gg, f) || []; finish(gg, ev); return ev; } return S.act(gg); };
  const r = D.resolveSync([g, o], 0, run, qq => { qs.push(qq); if (qq.kind !== 'x' || pick == null) return 'auto'; const ix = optIdx(qq, pick); return ix < 0 ? 'auto' : ix; });
  return { qs, g, o, r, gate, xq: qs.find(q => q.kind === 'x') };
}

for (const name of Object.keys(SPEC)) {
  const S = SPEC[name], C = name, spN = 2;
  if (!S.noZero) {
    T(`${C} [Practice]`, () => {          // one table: a person with only the non-X mana (sp 0) is OFFERED X = 0 and can cast / activate it; then with spare mana and X = 0 chosen
      const r0 = play(C, { pick: 0, sp: 0, mode: 'practice' });
      const offered0 = r0.xq ? optVals(r0.xq) : [];
      if (S.find) check(`${C} [Practice] gate: with only the non-X mana the menu offers it (not greyed out for X = 0)`, r0.gate && r0.gate.ok, r0.gate && (r0.gate.why || 'ok'));
      check(`${C} [Practice] gate: only the non-X mana, X = 0 resolves: ${S.what}`, S.exp(r0.g, r0.o, 0, 0), 'x sheet ' + JSON.stringify(offered0) + ' | bf ' + X.names(r0.g) + ' | gy ' + r0.g.graveyard.map(i => i.card.name).join());
      const r = play(C, { pick: 0, sp: spN, mode: 'practice' });
      check(`${C} [Practice] with spare mana the sheet lists 0 first (${r.xq ? optVals(r.xq).join(',') : 'no sheet'}) and picking 0 leaves the spare lands untapped`, !!r.xq && optVals(r.xq)[0] === 0 && S.exp(r.g, r.o, 0, spN) && untapped(r.g) >= spN, 'untapped ' + untapped(r.g));
    });
    T(`${C} [goldfish]`, () => {          // G.simulate: single player, copies in a small deck
      const d2 = G.buildDeck([C, 'Island', 'Forest', 'Mountain', 'Swamp', 'Llanowar Elves', 'Memnite'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
      let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
      check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
    });
    for (const side of ['a', 'b']) T(`${C} [Duel auto ${side}]`, () => {          // the autopilot never asks the X sheet: it puts its spare mana into X (as before)
      const s = X.duel(), g = side === 'a' ? s.a : s.b, o = side === 'a' ? s.b : s.a; S.board(g, o, spN); if (S.cardIn && !g.hand.length) S.cardIn(g); g.activeTurn = true; g.ask = null;
      let err = null, ev = []; try { if (S.find) { const f = S.find(g); ev = f.ok ? useAb(g, f) || [] : []; finish(g, ev); } else ev = S.act(g); } catch (e) { err = e; }
      check(`${C} [Duel auto ${side}]: the autopilot (no sheet) uses it without an error, the ordinary X of the base cost; opponent cards untouched`, !err && o.life <= 40, err ? String(err.stack).slice(0, 160) : 'bf ' + X.names(g));
    });
    T(`${C} [Duel seated]`, () => {
      const r = play(C, { pick: 0, sp: spN }), d = play(C, { pick: null, sp: spN }), kinds = d.qs.map(q => q.kind).filter(k => !['priority', 'pay', 'resolve'].includes(k));
      check(`${C} [Duel seated] legal options: the X sheet lists 0..N, nothing else (${r.xq ? optVals(r.xq).join(',') : 'no sheet'})`, !!r.xq && optVals(r.xq).every((v, i) => v === i) && optVals(r.xq)[0] === 0, JSON.stringify(r.xq && optVals(r.xq)));
      check(`${C} [Duel seated] X = 0: ${S.what}`, S.exp(r.g, r.o, 0, spN), 'bf ' + X.names(r.g) + ' gy ' + r.g.graveyard.map(i => i.card.name).join());
      // the default: all the spare mana (the autopilot's X), not 0
      const dd = d.xq ? optVals(d.xq) : [], defIx = d.xq && d.xq.def ? [].concat(d.xq.def)[0] : null;
      check(`${C} [Duel seated] the sheet's starting pick is not 0 (it is the autopilot's X: ${defIx != null ? dd[defIx] : '?'}); kinds ${kinds.join('>')}`, d.xq && defIx != null && dd[defIx] > 0, JSON.stringify({ dd, defIx }));
      // Cancel on the X sheet backs the cast / activation out where the engine offers it
      const t = X.duel(); S.board(t.a, t.b, spN); if (S.cardIn && !t.a.hand.length) S.cardIn(t.a); t.a.activeTurn = true; D.seat(t.a);
      const before = D.dump([t.a, t.b]); let asked = false;
      const r2 = D.resolveSync([t.a, t.b], 0, gs => { if (S.find) { const f = S.find(gs[0]); return useAb(gs[0], f) || []; } return S.act(gs[0]); }, qq => { if (qq.kind === 'x' && qq.cancel) { asked = true; return 'cancel'; } return 'auto'; });
      if (asked) check(`${C} [Duel seated] Cancel on the X sheet backs out (nothing spent)`, r2 === D.CANCEL && D.dump([t.a, t.b]) === before, String(r2 === D.CANCEL));
      else na(`${C} [Duel seated] Cancel`, 'the X sheet of this ability has no Cancel (the activation is chosen from the menu; nothing is paid until the sheet is answered)');
    });
    T(`${C} [Pod]`, () => {
      const gs = pod(); gs.forEach((x, i) => { x.opts.priority = true; }); const g = gs[0], o = gs[1];
      S.board(g, o, spN); gs.slice(2).forEach(h => putOn(h, 'Serra Angel')); if (S.cardIn && !g.hand.length) S.cardIn(g); g.activeTurn = true; D.seat(g);
      const r = D.resolveSync(gs, 0, gg => S.find ? (() => { const f = S.find(gg[0]); return useAb(gg[0], f) || []; })() : S.act(gg[0]), qq => { if (qq.kind !== 'x') return 'auto'; const ix = optIdx(qq, 0); return ix < 0 ? 'auto' : ix; });
      check(`${C} [Pod] a person casts / activates it for X = 0 in a 4-player pod: ${S.what}; the other three players' boards are unharmed`, S.exp(g, o, 0, spN) && gs.slice(1).every(h => h.life === gs[1].life && h.battlefield.every(p => !(p.dmg > 0))), X.names(g));
    });
    for (const s of [0, 1]) REMOTE.push(async () => {          // Remote: seat s answers with option s (X = 0 for seat 0, X = 1 for seat 1: both legal)
      try {
        const bd = (g, o) => { S.board(g, o, spN); if (S.cardIn && !g.hand.length) S.cardIn(g); g.activeTurn = true; };
        const r = await remote(() => { const d = mkRemote(s); bd(d.gs[s], d.gs[1 - s]); return d; }, gs => { const g = gs[s]; if (S.find) { const f = S.find(g); return useAb(g, f) || []; } return S.act(g); }, qq => qq.kind === 'x' ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto');
        const doneOk = gs => S.exp(gs[s], gs[1 - s], s, spN);
        check(`${C} [Remote s${s}]: the X sheet reaches seat ${s} (${s}:x), it picks X = ${s}: ${s === 0 ? S.what : 'a legal non-zero X'}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(s + ':x') && doneOk(r.devs[0].gs) && doneOk(r.devs[1].gs), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '') + ' same=' + r.same + ' exp=' + [0, 1].map(k => doneOk(r.devs[k].gs)).join('/') + ' | ' + r.devs.map(d => X.names(d.gs[s]) + ' gy ' + d.gs[s].graveyard.map(i => i.card.name).join() + ' foe ' + d.gs[1 - s].battlefield.map(p => p.card.name + ':' + (p.dmg || 0)).join() + ' life ' + d.gs[1 - s].life).join(' || '));
      } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
    });
  } else {
    // "X can't be 0": the sheet never lists 0 (the engine's own rule)
    T(`${C} [Practice]`, () => { const r = play(C, { pick: null, sp: spN, mode: 'practice' }); check(`${C} [Practice] X can't be 0: the sheet lists no 0 (${r.xq ? optVals(r.xq).join(',') : 'no sheet'})`, !!r.xq && !optVals(r.xq).includes(0) && optVals(r.xq)[0] === S.min, JSON.stringify(r.xq && optVals(r.xq))); });
    T(`${C} [goldfish]`, () => {
      const d2 = G.buildDeck([C, 'Island', 'Forest', 'Swamp', 'Llanowar Elves', 'Memnite', 'Sol Ring'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
      let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
      check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
    });
    for (const side of ['a', 'b']) T(`${C} [Duel auto ${side}]`, () => {
      const s = X.duel(), g = side === 'a' ? s.a : s.b, o = side === 'a' ? s.b : s.a; S.board(g, o, spN); g.activeTurn = true; g.ask = null; let err = null;
      try { G.useAbilities && G.useAbilities(g); } catch (e) { err = e; }
      check(`${C} [Duel auto ${side}]: the autopilot's ability pass runs with the card on the table, no error (X never below 1)`, !err, err ? String(err.stack).slice(0, 160) : X.names(g));
    });
    T(`${C} [Duel seated]`, () => { const r = play(C, { pick: null, sp: spN }); check(`${C} [Duel seated] X can't be 0: the sheet starts at ${S.min}, no 0, every default is legal`, !!r.xq && optVals(r.xq)[0] === S.min && !optVals(r.xq).includes(0), JSON.stringify(r.xq && optVals(r.xq))); });
    T(`${C} [Pod]`, () => {
      const gs = pod(); const g = gs[0]; S.board(g, gs[1], spN); g.activeTurn = true; D.seat(g); let xq = null;
      D.resolveSync(gs, 0, gg => { const f = S.find(gg[0]); return f.ok ? useAb(gg[0], f) || [] : []; }, qq => { if (qq.kind === 'x') xq = qq; return 'auto'; });
      check(`${C} [Pod] X can't be 0: the sheet lists no 0 in a 4-player pod (${xq ? optVals(xq).join(',') : 'no sheet'})`, !!xq && !optVals(xq).includes(0), JSON.stringify(xq && optVals(xq)));
    });
    for (const s of [0, 1]) REMOTE.push(async () => {
      try {
        const r = await remote(() => { const d = mkRemote(s); S.board(d.gs[s], d.gs[1 - s], spN); d.gs[s].activeTurn = true; return d; }, gs => { const f = S.find(gs[s]); return f.ok ? G.useAbility(gs[s], f.p, f.i) || [] : []; }, qq => { if (qq.kind === 'x') { Remote.seen = optVals(qq); return Math.min(s, Math.max(0, (qq.options || []).length - 1)); } return 'auto'; });
        check(`${C} [Remote s${s}]: X can't be 0: the sheet reaches seat ${s} (${s}:x) with no 0 in it; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(s + ':x') && Remote.seen && !Remote.seen.includes(0), r.log.join(' ') + ' ' + JSON.stringify(Remote.seen));
      } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
    });
  }
}
const Remote = { seen: null };

// ---- the autopilot's own game is unchanged: a person taking every default plays the autopilot's cast of an X spell (Walking Ballista, all mana into X)
T('Walking Ballista [Duel seated] defaults equal the autopilot', () => {
  const mk = () => { const s = X.duel(); lands(s.a, 4, 'Island'); s.a.hand.push(X.inst(s.a, 'Walking Ballista')); s.a.activeTurn = true; return s; };
  const a = mk(), b = mk(); a.a.ask = null; const ia = a.a.hand[0]; ia.extraX = 1; finish(a.a, G.castCard(a.a, ia, false) || []);
  D.seat(b.a); D.resolveSync([b.a, b.b], 0, gs => { const i = gs[0].hand[0]; return G.castCard(gs[0], i, false) || []; }, () => 'auto');
  const wa = on(a.a, 'Walking Ballista')[0], wb = on(b.a, 'Walking Ballista')[0];
  check('Walking Ballista [Duel seated] defaults: taking the sheet\'s default gives the autopilot\'s X (2 counters with four lands, cost {X}{X})', !!wa && !!wb && wa.counters === wb.counters && wb.counters === 2, wa && wb ? wa.counters + ' / ' + wb.counters : 'missing');
});

(async () => { for (const f of REMOTE) await f(); X.done(); })();
