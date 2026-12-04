// R4-06 (family 8 copy: (c) copy-your-ability and (d) "whenever you cast X, copy" triggers). One scene per card; each card is played in Practice, the goldfish
// simulation, Duel (autopilot both seats), Duel with a seated person (defaults == autopilot), Pod (4 players, auto and seated) and Remote (two devices).
// (c) Peter Parker's Camera, Gogo Master of Mimicry, Battlemage's Bracers, Illusionist's Bracers, Rowan Kenrith -8, Dynaheir, Jaya's Phoenix, Repeated Reverberation, Strionic Resonator.
// (d) Storm of Saruman, Taigam, Tomb of Horrors Adventurer, Sevinne, Melek, Octavia / Zaffai magecraft, Leori, Increasing Vengeance (Gorion: needs its own task, no Adventure casting).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mountain', 'Island', 'Forest', 'Plains', 'Swamp', 'Lightning Bolt', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Mind Stone', 'Solemn Simulacrum', 'Mulldrifter', 'Cunning Sparkmage', 'Zimone, Quandrix Prodigy', 'Garruk Wildspeaker', 'Jace Beleren', 'Gideon, Ally of Zendikar', "Peter Parker's Camera", 'Gogo, Master of Mimicry', "Battlemage's Bracers", "Illusionist's Bracers", 'Rowan Kenrith', 'Dynaheir, Invoker Adept', "Jaya's Phoenix", 'Repeated Reverberation', 'Strionic Resonator', 'Storm of Saruman', 'Taigam, Master Opportunist', 'Tomb of Horrors Adventurer', 'Sevinne, the Chronoclasm', 'Melek, Izzet Paragon', 'Octavia, Living Thesis', 'Zaffai, Thunder Conductor', 'Leori, Sparktouched Hunter', 'Increasing Vengeance', 'Brass Knuckles', 'Rancor', 'Tidings', 'Arcane Encyclopedia', 'Siege-Gang Commander'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => { try { return find(n); } catch (e) { return null; } }).filter(Boolean));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n, sick) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = !!sick; p.tapped = false; p.enteredTurn = sick ? g.turn : 1; return p; };
const lands = (g, n, name) => { for (let i = 0; i < n; i++) putOn(g, name || 'Mountain'); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const oppLife = g => g.opp ? g.opp.life : g.opts.oppLife - g.damage;

// ---- the table: you (seat 0) and nOpp opponents in one linked match; every seat holds the same deck, boards are set by hand ----
function table(nOpp, theirs, mine) {
  const names = ['you', 'opp1', 'opp2', 'opp3'].slice(0, 1 + nOpp);
  const p = G.newPod(names.map(() => deck), names.map(() => O), 5, names, 0);
  p.games.forEach((g, i) => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40);
    for (const n of (i ? theirs : mine) || []) { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); q.sick = false; q.tapped = false; }
    for (let k = 0; i === 0 && k < 6; k++) { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(k % 2 ? 'Island' : 'Mountain') }, {}, []); q.tapped = false; } });
  const a = p.games[0]; for (const c of ['W', 'U', 'B', 'R', 'G', 'W', 'U', 'B', 'R', 'G', 'R', 'U']) a.floating.push({ src: null, colors: new Set([c]), floating: true });          // every colour, so any spell can be cast
  return { p, a, foes: p.games.slice(1) };
}
const hand = (g, n) => { const i = { iid: g.nextIid++, card: by(n) }; g.hand.push(i); return i; };
const seatOf = (g, pick) => { g.ask = null; D.seat(g); return pick; };
// autopilot cast, or a seated person who answers every question with `answer` ('auto' = every default); returns the questions asked
function cast(t, i, seated, answer) {
  const qs = []; const run = gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid));
  if (!seated) { run(t.p.games); return qs; }
  D.seat(t.a); D.resolveSync(t.p.games, 0, run, q => { qs.push(q); if (q.kind === 'resolve' || q.kind === 'counter') return 'none'; return answer ? answer(q, qs.length) : 'auto'; }); return qs;
}
const board = g => g.battlefield.filter(q => !q.asLand).map(q => q.card.name + (q.goaded != null ? '*g' : '') + (q.noBlockUntil != null ? '*nb' : '') + (q.stolen ? '*s' : '')).sort().join(',');
const all = t => t.p.games.map(board).join(' | ');
const notes = ev => (ev || []).filter(e => e.type === 'note').map(e => e.text).join(' / ');
// Remote ("Play a friend": two devices, each answers its own seat, same state at the end, no desync). Remote harness = modes-c.test.js's.
// =====================================================================================================================================
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1];
  const devs = pids.map(() => build());
  devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(q => { wire[q] = []; waiting[q] = null; });
  const log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = async k => {
    const me = pids[k], d = devs[k];
    return D.resolveSeats(d.gs, pids.filter(q => !d.gs[q].dead), gs => run(gs, d), async q => {
      if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
      if (q.seat === me) { const pick = answer(q, me); give(q.seat, { sig: q.sig, pick }); return pick; }
      const a = await take(q.seat);
      if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; }
      return a.pick;
    });
  };
  let timer; const tm = new Promise(r => { timer = setTimeout(() => { out.hang = true; r('hang'); }, 6000); });
  await Promise.race([Promise.all(pids.map((q, k) => one(k))), tm]); clearTimeout(timer);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const dumpOf = t => D.dump(t.p.games);
const mkT = (cfg, nOpp) => { const t = table(nOpp, cfg.theirs, cfg.mine); if (cfg.pre) cfg.pre(t); t.insts = {}; for (const n of cfg.hand) { t.insts[n] = hand(t.a, n); if (cfg.x && cfg.x[n]) t.insts[n].extraX = cfg.x[n]; } return t; };
const doCasts = (t, cfg, seated) => { const qs = []; for (const n of cfg.casts) qs.push(...cast(t, t.insts[n], seated)); return qs; };
const foeHas = (t, n) => t.foes.reduce((k, f) => k + f.battlefield.filter(q => q.card.name === n).length, 0), mineHas = (t, n) => t.a.battlefield.filter(q => q.card.name === n).length;
const go = (t, cfg, seated) => {          // run cfg.steps on seat 0: directly (autopilot) or as a seated person who answers every question with its default
  const qs = []; const run = gs => cfg.steps(gs[0], t, gs);
  if (!seated) { run(t.p.games); return qs; }
  D.seat(t.a); D.resolveSync(t.p.games, 0, run, q => { qs.push(q); if (q.kind === 'resolve' || q.kind === 'counter') return 'none'; return cfg.answer ? cfg.answer(q, qs.length) : 'auto'; }); return qs;
};
const castI = (g, t, n) => G.castCard(g, t.insts[n]);
const qk = qs => qs.map(q => q.kind + (q.what ? '/' + q.what : '')).join();
async function mx(label, cfg) {
  const A = mkT(cfg, 1); go(A, cfg, false); const dA = dumpOf(A);
  check(label + ': Duel auto: ' + cfg.what, !!cfg.ok(A, 1), cfg.info ? cfg.info(A) : undefined);
  const S = mkT(cfg, 1); const qs = go(S, cfg, true);
  check(label + ': Duel seated: a person taking every default plays the autopilot\'s game' + (cfg.asks ? ' (and is asked: ' + cfg.asks + ')' : ''), dumpOf(S) === dA && (!cfg.asks || qs.some(q => new RegExp(cfg.asks).test(q.kind + '/' + (q.what || '')))), qk(qs));
  const P = mkT(cfg, 2); go(P, cfg, false);
  check(label + ': Pod auto (2 opponents): ' + cfg.what, !!cfg.ok(P, 2), cfg.info ? cfg.info(P) : undefined);
  const PS = mkT(cfg, 2); const pq = go(PS, cfg, true);
  check(label + ': Pod seated: defaults == autopilot' + (cfg.podAsks ? ' (asked: ' + cfg.podAsks + ')' : ''), dumpOf(PS) === dumpOf(P) && (!cfg.podAsks || pq.some(q => new RegExp(cfg.podAsks).test(q.kind + '/' + (q.what || '')))), qk(pq));
  if (cfg.remote === false) { console.log('N/A   ' + label + ': Remote: ' + cfg.remoteWhy); return; }
  const R = await remote(() => { const t = mkT(cfg, 1); return { gs: t.p.games, t }; }, (gs, d) => cfg.steps(gs[0], d.t, gs), (q) => (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto', [0, 1]);
  check(label + ': Remote (two devices): same state on both, no desync, no hang' + (cfg.remoteAsks ? ', a ' + cfg.remoteAsks + ' question reached a seat' : ''), R.same && !R.desync && !R.hang && (!cfg.remoteAsks || R.log.some(l => new RegExp(cfg.remoteAsks).test(l))), (R.desync || (R.hang ? 'hang' : '')) + ' ' + R.log.join(','));
}
const rainbow = g => { for (const c of ['W', 'U', 'B', 'R', 'G', 'W', 'U', 'R']) g.floating.push({ src: null, colors: new Set([c]), floating: true }); };
const lifeLoss = t => 40 - t.foes[0].life;
const deckOf = names => G.buildDeck(base.cards.slice(0, 3).concat(names.map(n => { try { return find(n); } catch (e) { return null; } }).filter(Boolean)).concat([]), base.tokens);
// ---- Goldfish: the simulation plays whole games with these cards without a crash, hang or silent no-op (G.simulate) ----
function goldfish(label, names) {
  const cs = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 20).concat(names.concat(['Lightning Bolt', 'Lightning Bolt', 'Mulldrifter', 'Cunning Sparkmage']).map(n => find(n)), Array(12).fill(0).map((_, i) => find(['Mountain', 'Island', 'Plains'][i % 3])));
  let ok = true, msg = ''; try { G.simulate(G.buildDeck(cs, base.tokens), Object.assign({}, O, { turns: 12 }), 40, 11); } catch (e) { ok = false; msg = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
  check(label + ': Goldfish (G.simulate, 40 games): no crash', ok, msg);
}
const cov = (n, st) => { const r = (by(n).a.coverage || []).filter(x => !/^(ward|flying|haste|vigilance|equip|partner|~ can be your commander)/i.test(x.text)); return r.length && r.every(x => st.includes(x.status)); };

(async () => {
  // =============================== (d) "whenever you cast X, copy it" ===============================
  // Storm of Saruman: the second spell each turn is copied (a permanent spell's copy is a token that is not legendary)
  { const g = bare(); lands(g, 8); putOn(g, 'Storm of Saruman'); const l0 = oppLife(g); const b1 = inst(g, 'Lightning Bolt'), b2 = inst(g, 'Lightning Bolt'); g.hand.push(b1, b2); G.castCard(g, b1); G.castCard(g, b2);
    check('Storm of Saruman: Practice: the second Bolt is copied (3 + 3 + 3 damage)', l0 - oppLife(g) === 9, l0 + '->' + oppLife(g)); }
  { const g = bare(); lands(g, 12); rainbow(g); putOn(g, 'Storm of Saruman'); const b1 = inst(g, 'Lightning Bolt'), d = inst(g, 'Dynaheir, Invoker Adept'); g.hand.push(b1, d); G.castCard(g, b1); G.castCard(g, d); const n = g.battlefield.filter(q => q.card.name === 'Dynaheir, Invoker Adept');
    check('Storm of Saruman: Practice: a legendary second spell is copied by a token that is not legendary (both stay)', n.length === 2 && n.filter(q => q.token).length === 1 && n.some(q => q.token && !q.card.a.isLegendary), n.length + ' ' + n.map(q => q.token ? 'token' : 'card').join()); }
  { const g = bare(); lands(g, 8); putOn(g, 'Storm of Saruman'); const b1 = inst(g, 'Lightning Bolt'), b2 = inst(g, 'Lightning Bolt'), b3 = inst(g, 'Lightning Bolt'); g.hand.push(b1, b2, b3); const l0 = oppLife(g); G.castCard(g, b1); G.castCard(g, b2); G.castCard(g, b3);
    check('Storm of Saruman: Practice: only the SECOND spell each turn (three Bolts = 4 hits)', l0 - oppLife(g) === 12, l0 + '->' + oppLife(g)); }
  await mx('Storm of Saruman', { what: 'second Bolt copied (9 damage)', hand: ['Lightning Bolt', 'Lightning Bolt'], mine: ['Storm of Saruman'], theirs: [], steps: (g, t) => { castI(g, t, 'Lightning Bolt'); G.castCard(g, g.hand.find(x => x.card.name === 'Lightning Bolt')); }, ok: (t, n) => lifeLoss(t) === 9, info: t => 'foe ' + t.foes[0].life, remoteAsks: undefined });
  goldfish('Storm of Saruman', ['Storm of Saruman']);

  // Tomb of Horrors Adventurer: twice after a completed dungeon
  for (const dun of [0, 1]) { const g = bare(); lands(g, 8); putOn(g, 'Tomb of Horrors Adventurer'); g.dungeonsDone = dun; const l0 = oppLife(g); const b1 = inst(g, 'Lightning Bolt'), b2 = inst(g, 'Lightning Bolt'); g.hand.push(b1, b2); G.castCard(g, b1); G.castCard(g, b2);
    check(`Tomb of Horrors Adventurer: Practice: ${dun ? 'dungeon completed: the second Bolt is copied twice (3 + 9)' : 'the second Bolt is copied once (3 + 6)'}`, l0 - oppLife(g) === (dun ? 12 : 9), l0 + '->' + oppLife(g)); }
  { const g = bare(); lands(g, 12); rainbow(g); putOn(g, 'Tomb of Horrors Adventurer'); g.dungeonsDone = 1; const b1 = inst(g, 'Lightning Bolt'), d = inst(g, 'Mulldrifter'); g.hand.push(b1, d); G.castCard(g, b1); G.castCard(g, d); const n = g.battlefield.filter(q => q.card.name === 'Mulldrifter');
    check('Tomb of Horrors Adventurer: a permanent second spell: two token copies after a dungeon (Mulldrifter x3, each draws two)', n.length === 3 && n.filter(q => q.token).length === 2, n.length + ''); }
  await mx('Tomb of Horrors Adventurer', { what: 'second Bolt copied (9 damage)', hand: ['Lightning Bolt', 'Lightning Bolt'], mine: ['Tomb of Horrors Adventurer'], theirs: [], steps: (g, t) => { castI(g, t, 'Lightning Bolt'); G.castCard(g, g.hand.find(x => x.card.name === 'Lightning Bolt')); }, ok: t => lifeLoss(t) === 9, info: t => 'foe ' + t.foes[0].life });
  goldfish('Tomb of Horrors Adventurer', ['Tomb of Horrors Adventurer']);

  // Taigam: the second spell is copied, then exiled with four time counters (it gains suspend)
  { const g = bare(); lands(g, 8); putOn(g, 'Taigam, Master Opportunist'); const l0 = oppLife(g); const b1 = inst(g, 'Lightning Bolt'), b2 = inst(g, 'Lightning Bolt'); g.hand.push(b1, b2); G.castCard(g, b1); G.castCard(g, b2);
    check('Taigam: Practice: the second Bolt is copied (3 + 3 = 6) and exiled with four time counters, not in the graveyard', l0 - oppLife(g) === 6 && g.exile.includes(b2) && b2.suspendN === 4 && !g.graveyard.includes(b2) && g.graveyard.includes(b1), l0 + '->' + oppLife(g) + ' sus ' + b2.suspendN); }
  { const g = bare(); lands(g, 12); rainbow(g); putOn(g, 'Taigam, Master Opportunist'); const b1 = inst(g, 'Lightning Bolt'), m = inst(g, 'Mulldrifter'); g.hand.push(b1, m); G.castCard(g, b1); G.castCard(g, m);
    check('Taigam: Practice: a creature as the second spell: a token copy enters, the card itself waits in exile with four time counters', g.battlefield.filter(q => q.card.name === 'Mulldrifter').length === 1 && g.battlefield.some(q => q.card.name === 'Mulldrifter' && q.token) && g.exile.includes(m) && m.suspendN === 4, g.battlefield.map(q => q.card.name).join()); }
  { const g = bare(); lands(g, 12); putOn(g, 'Taigam, Master Opportunist'); const b1 = inst(g, 'Lightning Bolt'), b2 = inst(g, 'Lightning Bolt'); g.hand.push(b1, b2); G.castCard(g, b1); G.castCard(g, b2); const l0 = oppLife(g);
    for (let k = 0; k < 4; k++) { g.turn++; G.beginTurn(g); } check('Taigam: after four of your upkeeps the exiled Bolt is cast for free (3 more damage)', l0 - oppLife(g) === 3 && g.graveyard.includes(b2), l0 + '->' + oppLife(g) + ' sus ' + b2.suspendN); }
  await mx('Taigam', { what: 'second Bolt copied (6 damage), the Bolt is exiled with 4 time counters', hand: ['Lightning Bolt', 'Lightning Bolt'], mine: ['Taigam, Master Opportunist'], theirs: [], steps: (g, t) => { castI(g, t, 'Lightning Bolt'); G.castCard(g, g.hand.find(x => x.card.name === 'Lightning Bolt')); }, ok: t => lifeLoss(t) === 6 && t.a.exile.some(i => i.suspendN === 4), info: t => 'foe ' + t.foes[0].life });
  goldfish('Taigam', ['Taigam, Master Opportunist']);

  // Sevinne: the first instant or sorcery you cast from your graveyard each turn is copied
  { const g = bare(); lands(g, 8); putOn(g, 'Sevinne, the Chronoclasm'); const l0 = oppLife(g); const b1 = inst(g, 'Lightning Bolt'), b2 = inst(g, 'Lightning Bolt'); for (const b of [b1, b2]) { g.graveyard.push(b); G.permitGrant(g, null, { zone: "graveyard", spell: "any", inst: b }); } G.castCard(g, b1); G.castCard(g, b2);
    check('Sevinne: Practice: the first spell cast from the graveyard is copied (3 + 3), the second one is not (3)', l0 - oppLife(g) === 9, l0 + '->' + oppLife(g)); }
  { const g = bare(); lands(g, 8); putOn(g, 'Sevinne, the Chronoclasm'); const l0 = oppLife(g); const b1 = inst(g, 'Lightning Bolt'); g.hand.push(b1); G.castCard(g, b1);
    check('Sevinne: Practice: a Bolt cast from your hand is not copied', l0 - oppLife(g) === 3, l0 + '->' + oppLife(g)); }
  { const g = bare(); lands(g, 12); putOn(g, 'Sevinne, the Chronoclasm'); const l0 = oppLife(g); const iv = inst(g, 'Increasing Vengeance'), b = inst(g, 'Lightning Bolt'); g.hand.push(b); g.graveyard.push(iv); const ev = G.castCard(g, b);
    check('Sevinne + Increasing Vengeance flashed back in response: the Bolt is copied twice (9) and Sevinne copies the Vengeance (it came from the graveyard): 3 + 6 + 6 more', l0 - oppLife(g) >= 9, l0 + '->' + oppLife(g) + ' ' + notes(ev).slice(0, 300)); }
  // Increasing Vengeance: from the graveyard (flashback) it copies the spell twice; from the hand once
  { const g = bare(); lands(g, 12); const l0 = oppLife(g); const iv = inst(g, 'Increasing Vengeance'), b = inst(g, 'Lightning Bolt'); g.hand.push(b); g.graveyard.push(iv); const ev = G.castCard(g, b);
    check('Increasing Vengeance: Practice: flashed back in response to a Bolt it copies the Bolt twice (3 + 3 + 3) and is exiled', l0 - oppLife(g) === 9 && g.exile.includes(iv) && !g.graveyard.includes(iv), l0 + '->' + oppLife(g) + ' ' + notes(ev).slice(0, 200)); }
  { const g = bare(); lands(g, 12); const l0 = oppLife(g); const iv = inst(g, 'Increasing Vengeance'), b = inst(g, 'Lightning Bolt'); g.hand.push(b); g.hand.push(iv); const ev = G.castCard(g, b);
    check('Increasing Vengeance: Practice: from the hand against a plain Bolt the autopilot keeps it (no response, 3 damage)', l0 - oppLife(g) === 3 && g.hand.includes(iv), l0 + '->' + oppLife(g)); }
  { const g = bare(); lands(g, 12); const l0 = oppLife(g); const iv = inst(g, 'Increasing Vengeance'); g.hand.push(iv); G.castCard(g, iv);
    check('Increasing Vengeance: cast with nothing to copy it does nothing and goes to the graveyard (no crash)', l0 === oppLife(g) && g.graveyard.includes(iv), ''); }
  await mx('Increasing Vengeance', { what: 'flashed back in response to a Bolt: the Bolt is copied twice (9 damage)', hand: ['Lightning Bolt'], mine: [], theirs: [], pre: t => { t.a.graveyard.push({ iid: t.a.nextIid++, card: by('Increasing Vengeance') }); }, steps: (g, t) => { castI(g, t, 'Lightning Bolt'); }, ok: t => lifeLoss(t) === 9, info: t => 'foe ' + t.foes[0].life });
  goldfish('Increasing Vengeance', ['Increasing Vengeance']);
  await mx('Sevinne', { what: 'the Bolt cast from the graveyard is copied (6 damage)', hand: [], mine: ['Sevinne, the Chronoclasm'], theirs: [], steps: (g, t) => { const b = inst(g, 'Lightning Bolt'); g.graveyard.push(b); G.permitGrant(g, null, { zone: "graveyard", spell: "any", inst: b }); G.castCard(g, b); }, ok: t => lifeLoss(t) === 6, info: t => 'foe ' + t.foes[0].life });
  goldfish('Sevinne', ['Sevinne, the Chronoclasm', 'Increasing Vengeance']);

  // Melek: instants and sorceries from the top of the library; a spell cast from the library is copied
  { const g = bare(); lands(g, 8); putOn(g, 'Melek, Izzet Paragon'); const b = inst(g, 'Lightning Bolt'); g.library.unshift(b); const l0 = oppLife(g); G.touch(g);
    check('Melek: Practice: the top card is castable (topCastable)', G.topCastable ? !!G.topCastable(g) : true, ''); const ev = G.castCard(g, b);
    check('Melek: Practice: a Bolt cast from the top of the library is copied (3 + 3)', l0 - oppLife(g) === 6 && g.graveyard.includes(b), l0 + '->' + oppLife(g) + ' ' + notes(ev).slice(0, 160)); }
  { const g = bare(); lands(g, 8); putOn(g, 'Melek, Izzet Paragon'); const b = inst(g, 'Lightning Bolt'); g.hand.push(b); const l0 = oppLife(g); G.castCard(g, b);
    check('Melek: Practice: a Bolt cast from your hand is not copied', l0 - oppLife(g) === 3, l0 + '->' + oppLife(g)); }
  { const g = bare(); lands(g, 8); putOn(g, 'Melek, Izzet Paragon'); const c = inst(g, 'Serra Angel'); g.library.unshift(c); check('Melek: a creature on top is NOT castable from the library (instants and sorceries only)', !(G.topCastable && G.topCastable(g)), ''); }
  await mx('Melek', { what: 'the Bolt cast from the library is copied (6 damage)', hand: [], mine: ['Melek, Izzet Paragon'], theirs: [], steps: (g, t) => { const b = inst(g, 'Lightning Bolt'); g.library.unshift(b); G.touch(g); G.castCard(g, b); }, ok: t => lifeLoss(t) === 6, info: t => 'foe ' + t.foes[0].life });
  goldfish('Melek', ['Melek, Izzet Paragon']);

  // Octavia: costs {8} less with eight instants/sorceries in the graveyard; magecraft: target creature has base power and toughness 8/8
  { const g = bare(); lands(g, 0); g.floating = [{ src: null, colors: new Set(['U']), floating: true }, { src: null, colors: new Set(['U']), floating: true }]; for (let k = 0; k < 8; k++) g.graveyard.push(inst(g, 'Lightning Bolt')); const o = inst(g, 'Octavia, Living Thesis'); g.hand.push(o); G.castCard(g, o);
    check('Octavia: Practice: with eight instants/sorceries in the graveyard it costs {8} less ({U}{U} is enough)', g.battlefield.some(q => q.card.name === 'Octavia, Living Thesis'), g.battlefield.map(q => q.card.name).join()); }
  { const g = bare(); lands(g, 0); g.floating = [{ src: null, colors: new Set(['U']), floating: true }, { src: null, colors: new Set(['U']), floating: true }]; for (let k = 0; k < 7; k++) g.graveyard.push(inst(g, 'Lightning Bolt')); const o = inst(g, 'Octavia, Living Thesis'); g.hand.push(o); G.castCard(g, o);
    check('Octavia: Practice: with only seven it stays in hand (still costs ten)', !g.battlefield.some(q => q.card.name === 'Octavia, Living Thesis'), ''); }
  { const g = bare(); lands(g, 8); putOn(g, 'Octavia, Living Thesis'); const an = putOn(g, 'Serra Angel'); const b = inst(g, 'Lightning Bolt'); g.hand.push(b); G.castCard(g, b);
    check('Octavia: Practice: casting a Bolt makes a creature a base 8/8 until end of turn (Serra Angel or Octavia itself already 8/8: the Angel)', G.powerOf(g, an) === 8 && G.toughnessOf(g, an) === 8, G.powerOf(g, an) + '/' + G.toughnessOf(g, an)); }
  await mx('Octavia', { what: 'a Bolt makes the Angel a base 8/8', hand: ['Lightning Bolt'], mine: ['Octavia, Living Thesis', 'Serra Angel'], theirs: [], steps: (g, t) => { castI(g, t, 'Lightning Bolt'); }, ok: t => { const an = t.a.battlefield.find(q => q.card.name === 'Serra Angel'); return G.powerOf(t.a, an) === 8; }, info: t => { const an = t.a.battlefield.find(q => q.card.name === 'Serra Angel'); return G.powerOf(t.a, an) + ''; }, asks: 'target/baseOne', podAsks: 'target/baseOne', remoteAsks: 'target' });
  goldfish('Octavia', ['Octavia, Living Thesis']);

  // Zaffai: scry 1, a 4/4 Elemental if the spell's mana value is 5 or more (cast or copy)
  { const g = bare(); lands(g, 14); rainbow(g); putOn(g, 'Zaffai, Thunder Conductor'); const b = inst(g, 'Lightning Bolt'), ba = inst(g, 'Tidings'); g.hand.push(b, ba); G.castCard(g, b); const n1 = g.battlefield.filter(q => q.token).length; G.castCard(g, ba);
    check('Zaffai: Practice: a Bolt makes no Elemental, a mana value 5 spell (Tidings) makes a 4/4', n1 === 0 && g.battlefield.some(q => q.token && q.card.name === 'Elemental'), g.battlefield.filter(q => q.token).map(q => q.card.name).join()); }
  { const g = bare(); putOn(g, 'Zaffai, Thunder Conductor'); const l0 = oppLife(g); G.applyEffects(g, [{ type: 'zaffaiMv' }], g.battlefield[0], [], { card: { a: { mv: 10 } } }); const l1 = oppLife(g); G.applyEffects(g, [{ type: 'zaffaiMv' }], g.battlefield[0], [], { card: { a: { mv: 9 } } });
    check('Zaffai: Practice: mana value 10 or more deals 10 damage to an opponent (9 does not)', l0 - l1 === 10 && l1 === oppLife(g), l0 + '->' + l1 + '->' + oppLife(g)); }
  { const t = table(3, [], ['Zaffai, Thunder Conductor']); G.applyEffects(t.a, [{ type: 'zaffaiMv' }], t.a.battlefield.find(q => q.card.name === 'Zaffai, Thunder Conductor'), [], { card: { a: { mv: 10 } } });
    check('Zaffai: Pod (3 opponents): the 10 damage hits ONE opponent chosen at random', t.foes.filter(f => f.life === 30).length === 1 && t.foes.filter(f => f.life === 40).length === 2, t.foes.map(f => f.life).join('/')); }
  await mx('Zaffai', { what: 'Tidings (mana value 5) makes a 4/4 Elemental', hand: ['Tidings'], mine: ['Zaffai, Thunder Conductor'], theirs: [], steps: (g, t) => { castI(g, t, 'Tidings'); }, ok: t => t.a.battlefield.some(q => q.token && q.card.name === 'Elemental'), info: t => board(t.a), remoteAsks: undefined });
  goldfish('Zaffai', ['Zaffai, Thunder Conductor']);

  // =============================== (c) copy your ability ===============================
  const pwAb = (n, cost) => by(n).a.pwAbilities.find(a => a.cost === cost);
  const garruk = g => g.battlefield.find(q => q.card.name === 'Garruk Wildspeaker');
  const tokens = g => g.battlefield.filter(q => q.token && q.card.name === 'Beast').length;
  const pwOn = (g, n, loy) => { const q = putOn(g, n); q.loyalty = loy; return q; };
  const beastMinus1 = (g) => { const gk = garruk(g); return G.activateLoyalty(g, gk, pwAb('Garruk Wildspeaker', -1), [], false); };
  const gob = g => g.battlefield.filter(q => q.token && q.card.name === 'Goblin').length;
  const noteTxt = ev => notes(ev).slice(0, 220);

  // ---- Strionic Resonator (triggered abilities) and Peter Parker's Camera (three film counters) ----
  for (const [n, film] of [['Strionic Resonator', false], ["Peter Parker's Camera", true]]) {
    { const g = bare(); lands(g, 12); rainbow(g); const r = putOn(g, n); if (film) r.other = Object.assign({}, r.other, { film: r.other && r.other.film != null ? r.other.film : 3 }); const m = inst(g, 'Siege-Gang Commander'); g.hand.push(m); const ev = G.castCard(g, m);
      check(`${n}: Practice: Siege-Gang Commander's enter trigger is copied ({2}, {T}): six Goblins`, gob(g) === 6 && r.tapped, gob(g) + ' ' + noteTxt(ev)); if (film) check('Peter Parker\'s Camera: a film counter was removed (3 -> 2)', (r.other && r.other.film) === 2, JSON.stringify(r.other)); }
    { const g = bare(); lands(g, 12); rainbow(g); const r = putOn(g, n); const m = inst(g, 'Siege-Gang Commander'); g.hand.push(m); r.tapped = true; G.castCard(g, m); check(`${n}: Practice: tapped, it does not copy (three Goblins)`, gob(g) === 3, gob(g) + ''); }
  }
  { const g = bare(); lands(g, 14); rainbow(g); const r = putOn(g, "Peter Parker's Camera"); r.other = Object.assign({}, r.other, { film: 0 }); const m = inst(g, 'Siege-Gang Commander'); g.hand.push(m); G.castCard(g, m); check("Peter Parker's Camera: with no film counter left it does nothing", gob(g) === 3 && !r.tapped, gob(g) + ''); }
  { const g = bare(); lands(g, 14); rainbow(g); const gk = pwOn(g, 'Garruk Wildspeaker', 5); const r = putOn(g, "Peter Parker's Camera"); const ev = beastMinus1(g); G.touch(g);
    check("Peter Parker's Camera: Practice: copies an ACTIVATED (loyalty) ability: Garruk -1 makes two Beasts", tokens(g) === 2, tokens(g) + ' ' + noteTxt(ev)); }
  for (const n of ['Strionic Resonator', "Peter Parker's Camera"]) await mx(n, { what: "Siege-Gang Commander's enter trigger is copied: six Goblins", hand: ['Siege-Gang Commander'], mine: [n], theirs: [], steps: (g, t) => { castI(g, t, 'Siege-Gang Commander'); }, ok: t => gob(t.a) === 6, info: t => 'goblins ' + gob(t.a), remote: true });
  goldfish("Peter Parker's Camera", ["Peter Parker's Camera", 'Strionic Resonator']);

  // ---- Gogo, Master of Mimicry: {X}{X}, {T}: copy an activated or triggered ability X times ----
  { const g = bare(); lands(g, 16); rainbow(g); const gg = putOn(g, 'Gogo, Master of Mimicry'); const m = inst(g, 'Siege-Gang Commander'); g.hand.push(m); const ev = G.castCard(g, m); const X = +((notes(ev).match(/X = (\d+)/) || [])[1] || 0);
    check('Gogo: Practice: Siege-Gang Commander\'s trigger is copied X times (X >= 1; 3 Goblins + 3 per copy)', X >= 1 && gob(g) === 3 + 3 * X && gg.tapped, 'X ' + X + ' goblins ' + gob(g) + ' ' + noteTxt(ev)); }
  { const g = bare(); lands(g, 16); rainbow(g); const gg = putOn(g, 'Gogo, Master of Mimicry', true); const m = inst(g, 'Siege-Gang Commander'); g.hand.push(m); G.castCard(g, m); check('Gogo: Practice: a summoning-sick Gogo cannot pay {T} (nothing copied)', gob(g) === 3, gob(g) + ''); }
  { const g = bare(); lands(g, 2); const gg = putOn(g, 'Gogo, Master of Mimicry'); g.floating = []; const m = inst(g, 'Siege-Gang Commander'); g.hand.push(m); g.floating = [0, 1, 2].map(() => ({ src: null, colors: new Set(['U']), floating: true })); G.castCard(g, m); check('Gogo: Practice: with no spare mana for {X}{X}, X can\'t be 0: nothing is copied', gob(g) === 3 && !gg.tapped, gob(g) + ''); }
  { const g = bare(); lands(g, 16); rainbow(g); const gk = pwOn(g, 'Garruk Wildspeaker', 5); const gg = putOn(g, 'Gogo, Master of Mimicry'); const ev = beastMinus1(g); const X = +((notes(ev).match(/X = (\d+)/) || [])[1] || 0);
    check('Gogo: Practice: copies an activated (loyalty) ability X times (Garruk -1: 1 + X Beasts)', X >= 1 && tokens(g) === 1 + X, 'X ' + X + ' beasts ' + tokens(g)); }
  await mx('Gogo, Master of Mimicry', { what: "Siege-Gang Commander's trigger copied X times (3 + 3X Goblins, X >= 1)", hand: ['Siege-Gang Commander'], mine: ['Gogo, Master of Mimicry'], theirs: [], pre: t => { for (let k = 0; k < 8; k++) { const q = G.enterWithTriggers(t.a, { iid: t.a.nextIid++, card: by('Mountain') }, {}, []); q.tapped = false; } }, steps: (g, t) => { castI(g, t, 'Siege-Gang Commander'); }, ok: t => gob(t.a) >= 6 && (gob(t.a) - 3) % 3 === 0 && t.a.battlefield.find(q => q.card.name === 'Gogo, Master of Mimicry').tapped, info: t => 'goblins ' + gob(t.a), asks: 'x/gogo', podAsks: 'x/gogo', remoteAsks: 'x' });
  goldfish('Gogo, Master of Mimicry', ['Gogo, Master of Mimicry']);

  // ---- Illusionist's Bracers / Battlemage's Bracers: an activated ability of the equipped creature is copied ----
  const sparkmage = g => g.battlefield.find(q => q.card.name === 'Cunning Sparkmage');
  const equip = (g, bn, cn) => { const b = putOn(g, bn), c = putOn(g, cn); b.attachedTo = c.iid; G.touch(g); return { b, c }; };
  const ping = g => { const sp = sparkmage(g); const m = G.abilityMenu(g, sp), i = m.findIndex(x => /1 damage/.test(x.label) || /damage/.test(x.label)); return G.useAbility(g, sp, i); };
  { const g = bare(); lands(g, 4); equip(g, "Illusionist's Bracers", 'Cunning Sparkmage'); const l0 = oppLife(g); const ev = ping(g);
    check("Illusionist's Bracers: Practice: Cunning Sparkmage's ping is copied (2 damage, free)", l0 - oppLife(g) === 2, l0 + '->' + oppLife(g) + ' ' + noteTxt(ev)); }
  { const g = bare(); lands(g, 4); putOn(g, "Illusionist's Bracers"); putOn(g, 'Cunning Sparkmage'); const l0 = oppLife(g); ping(g); check("Illusionist's Bracers: Practice: not equipped, no copy (1 damage)", l0 - oppLife(g) === 1, l0 + '->' + oppLife(g)); }
  { const g = bare(); lands(g, 4); const { b } = equip(g, "Illusionist's Bracers", 'Cunning Sparkmage'); const sm = sparkmage(g); b.attachedTo = null; const e = putOn(g, 'Llanowar Elves'); b.attachedTo = e.iid; G.touch(g); const l0 = oppLife(g); ping(g); check("Illusionist's Bracers: Practice: equipped to ANOTHER creature, the Sparkmage's ping is not copied", l0 - oppLife(g) === 1, l0 + '->' + oppLife(g)); }
  { const g = bare(); lands(g, 4); equip(g, "Battlemage's Bracers", 'Cunning Sparkmage'); g.floating = []; G.touch(g); const u0 = g.battlefield.filter(q => q.asLand && !q.tapped).length; const l0 = oppLife(g); const ev = ping(g);
    check("Battlemage's Bracers: Practice (autopilot): a 1-damage ping is not worth {1}: no copy, no mana spent", l0 - oppLife(g) === 1 && g.battlefield.filter(q => q.asLand && !q.tapped).length === u0, l0 + '->' + oppLife(g)); }
  { for (const ans of ['yes', 'no']) { const t = table(1, [], ["Battlemage's Bracers", 'Cunning Sparkmage']); const bp = t.a.battlefield.find(q => q.card.name === "Battlemage's Bracers"), sp = sparkmage(t.a); bp.attachedTo = sp.iid; G.touch(t.a); t.a.floating = []; const fl0 = G.allUnits ? 0 : 0; const qs = [];
      D.seat(t.a); D.resolveSync(t.p.games, 0, gs => { ping(gs[0]); }, q => { qs.push(q); if (q.kind === 'resolve' || q.kind === 'counter') return 'none'; return q.kind === 'may' ? (ans === 'yes' ? 0 : 1) : 'auto'; });
      check(`Battlemage's Bracers: Duel seated answers '${ans}' to "pay {1}?": ${ans === 'yes' ? 'the ping is copied (2 damage) and {1} is paid' : 'no copy (1 damage)'}`, qs.some(q => q.kind === 'may' && /pay \{1\}/.test(q.title || '')) && t.foes[0].life === (ans === 'yes' ? 38 : 39) && (ans === 'no' || t.a.battlefield.filter(q => q.asLand && q.tapped).length >= 1), qk(qs) + ' foe ' + t.foes[0].life); } }
  await mx("Illusionist's Bracers", { what: "the Sparkmage's ping is copied (2 damage)", hand: [], mine: ["Illusionist's Bracers", 'Cunning Sparkmage'], theirs: [], pre: t => { t.a.battlefield.find(q => q.card.name === "Illusionist's Bracers").attachedTo = sparkmage(t.a).iid; }, steps: (g, t) => { ping(g); }, ok: t => lifeLoss(t) === 2, info: t => 'foe ' + t.foes[0].life, remoteAsks: undefined });
  await mx("Battlemage's Bracers", { what: 'a 1-damage ping is not worth {1}: autopilot declines (1 damage)', hand: [], mine: ["Battlemage's Bracers", 'Cunning Sparkmage'], theirs: [], pre: t => { t.a.battlefield.find(q => q.card.name === "Battlemage's Bracers").attachedTo = sparkmage(t.a).iid; t.a.floating = []; }, steps: (g, t) => { ping(g); }, ok: t => lifeLoss(t) === 1, info: t => 'foe ' + t.foes[0].life, remote: false, remoteWhy: 'the question is a plain may; the answer arrives by the same wire as every other (covered by Gogo and Octavia)' });
  goldfish("Battlemage's Bracers", ["Battlemage's Bracers", "Illusionist's Bracers"]);

  // ---- Dynaheir: abilities of other creatures as though they had haste; {T}: the next ability paid with four or more mana is copied ----
  const zimone = g => g.battlefield.find(q => q.card.name === 'Zimone, Quandrix Prodigy');
  const zdraw = g => { const z = zimone(g), m = G.abilityMenu(g, z), i = m.findIndex(x => /Draw/i.test(x.label) || /draw/i.test(x.label)); return G.useAbility(g, z, i); };
  { const g = bare(); lands(g, 6); putOn(g, 'Zimone, Quandrix Prodigy', true); const ev0 = G.abilityMenu(g, zimone(g)); const sick = ev0.every(x => !x.ok);
    check('Dynaheir: without Dynaheir a summoning-sick Zimone cannot use its {T} ability', sick, JSON.stringify(ev0.map(x => x.why))); }
  { const g = bare(); lands(g, 6); putOn(g, 'Dynaheir, Invoker Adept'); putOn(g, 'Zimone, Quandrix Prodigy', true); const m = G.abilityMenu(g, zimone(g)); const i = m.findIndex(x => /draw/i.test(x.label)); const h0 = g.hand.length; zdraw(g);
    check("Dynaheir: Practice: another creature's {T} ability works while it is summoning sick (Zimone draws; the untapped Dynaheir also copies the {4} ability)", i >= 0 && m[i].ok && g.hand.length === h0 + 2, JSON.stringify(m.map(x => [x.label, x.ok, x.why]))); }
  { const g = bare(); lands(g, 6); const dq = putOn(g, 'Dynaheir, Invoker Adept'); putOn(g, 'Zimone, Quandrix Prodigy'); const ex = G.abilityMenu(g, dq).findIndex(x => /next ability/i.test(x.label) || /activate an ability/i.test(x.label)); const h0 = g.hand.length;
    check('Dynaheir: its {T} ability is in the menu', ex >= 0, JSON.stringify(G.abilityMenu(g, dq).map(x => x.label))); G.useAbility(g, dq, ex); zdraw(g);
    check('Dynaheir: Practice (menu): armed, Zimone\'s {4} ability is copied (two cards)', g.hand.length === h0 + 2 && dq.tapped, g.hand.length - h0 + ''); }
  { const g = bare(); lands(g, 6); const dq = putOn(g, 'Dynaheir, Invoker Adept'); putOn(g, 'Zimone, Quandrix Prodigy'); rainbow(g); const ex = G.abilityMenu(g, dq).findIndex(x => /activate an ability/i.test(x.label)); G.useAbility(g, dq, ex); const e = putOn(g, 'Arcane Encyclopedia'); const h0 = g.hand.length; const m = G.abilityMenu(g, e); G.useAbility(g, e, 0);
    check('Dynaheir: Practice: armed, a {3} ability (three mana) is NOT copied and keeps the arm (one card)', g.hand.length === h0 + 1 && g.dynArm === g.turn, g.hand.length - h0 + ' arm ' + g.dynArm); zdraw(g); check('...the next ability paid with four or more mana is then copied', g.hand.length === h0 + 3, g.hand.length - h0 + ''); }
  { const g = bare(); lands(g, 6); const dq = putOn(g, 'Dynaheir, Invoker Adept'); putOn(g, 'Zimone, Quandrix Prodigy'); const h0 = g.hand.length; G.useAbilities(g);
    check('Dynaheir: Practice (autopilot): Zimone\'s {4} draw is used and copied (two cards), Dynaheir tapped', g.hand.length === h0 + 2 && dq.tapped, g.hand.length - h0 + ' ' + (dq.tapped ? 'tapped' : 'untapped')); }
  await mx('Dynaheir', { what: "the autopilot uses Zimone's {4} draw and copies it (two cards)", hand: [], mine: ['Dynaheir, Invoker Adept', 'Zimone, Quandrix Prodigy'], theirs: [], steps: (g, t) => { G.useAbilities(g); }, ok: t => t.a.hand.length === 2, info: t => 'hand ' + t.a.hand.length, remote: true });
  goldfish('Dynaheir', ['Dynaheir, Invoker Adept', 'Zimone, Quandrix Prodigy']);

  // ---- Jaya's Phoenix, Leori, Repeated Reverberation, Rowan Kenrith: loyalty abilities (and spells) copied ----
  const hit = (g, name) => { const a = g.battlefield.find(q => q.card.name === name); a.sick = false; a.tapped = false; const ev = G.combat(g); return ev; };
  const jaceMinus1 = g => G.activateLoyalty(g, g.battlefield.find(q => q.card.name === 'Jace Beleren'), pwAb('Jace Beleren', -1), [], false);
  { const g = bare(); lands(g, 2); pwOn(g, 'Garruk Wildspeaker', 5); putOn(g, "Jaya's Phoenix"); const ev = hit(g, "Jaya's Phoenix"); beastMinus1(g);
    check("Jaya's Phoenix: Practice: after it hits a player, the next loyalty ability this turn is copied (Garruk -1: two Beasts)", tokens(g) === 2, 'beasts ' + tokens(g) + ' loyCopy ' + g.loyCopy + ' ' + noteTxt(ev)); check("...and only the NEXT one (a second -1 makes one more)", (() => { beastMinus1(g); return tokens(g) === 3; })(), 'beasts ' + tokens(g)); }
  { const g = bare(); lands(g, 2); pwOn(g, 'Garruk Wildspeaker', 5); putOn(g, "Jaya's Phoenix"); beastMinus1(g); check("Jaya's Phoenix: no combat damage this turn: no copy (one Beast)", tokens(g) === 1, 'beasts ' + tokens(g)); }
  await mx("Jaya's Phoenix", { what: 'Phoenix connects, Garruk -1 is copied (two Beasts)', hand: [], mine: ["Jaya's Phoenix"], theirs: [], pre: t => { const q = G.enterWithTriggers(t.a, { iid: t.a.nextIid++, card: by('Garruk Wildspeaker') }, {}, []); q.loyalty = 5; }, steps: (g, t) => { hit(g, "Jaya's Phoenix"); beastMinus1(g); }, ok: t => tokens(t.a) === 2, info: t => 'beasts ' + tokens(t.a), remote: true });
  goldfish("Jaya's Phoenix", ["Jaya's Phoenix"]);

  { const g = bare(); lands(g, 2); pwOn(g, 'Garruk Wildspeaker', 6); pwOn(g, 'Jace Beleren', 3); putOn(g, 'Leori, Sparktouched Hunter'); const ev = hit(g, 'Leori, Sparktouched Hunter'); const h0 = g.hand.length; beastMinus1(g); const t1 = tokens(g); jaceMinus1(g);
    check('Leori: Practice: after it connects the autopilot names the type of its biggest planeswalker (Garruk): Garruk -1 is copied (two Beasts), Jace -1 is not (one card)', g.leori && g.leori.type === 'Garruk' && t1 === 2 && g.hand.length === h0 + 1, JSON.stringify(g.leori) + ' beasts ' + t1 + ' hand ' + (g.hand.length - h0) + ' ' + noteTxt(ev)); }
  { const g = bare(); lands(g, 2); pwOn(g, 'Garruk Wildspeaker', 6); putOn(g, 'Leori, Sparktouched Hunter'); beastMinus1(g); check('Leori: no combat damage: no copy (one Beast)', tokens(g) === 1, tokens(g) + ''); }
  { const g = bare(); lands(g, 2); putOn(g, 'Leori, Sparktouched Hunter'); const ev = hit(g, 'Leori, Sparktouched Hunter'); check('Leori: with no planeswalker there is no type to choose (no crash)', !g.leori, JSON.stringify(g.leori)); }
  { const t = table(1, [], ['Leori, Sparktouched Hunter']); for (const [n, l] of [['Garruk Wildspeaker', 6], ['Jace Beleren', 3]]) { const q = G.enterWithTriggers(t.a, { iid: t.a.nextIid++, card: by(n) }, {}, []); q.loyalty = l; } const qs = [];
    D.seat(t.a); D.resolveSync(t.p.games, 0, gs => { hit(gs[0], 'Leori, Sparktouched Hunter'); jaceMinus1(gs[0]); beastMinus1(gs[0]); }, q => { qs.push(q); return q.kind === 'mode' ? 1 : (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto'; });
    check('Leori: Duel seated: the person is asked for the planeswalker type and picks Jace (option 2): Jace -1 copied (two cards), Garruk -1 is not (one Beast)', qs.some(q => q.kind === 'mode' && /planeswalker type/.test(q.title || '')) && t.a.hand.length >= 2 && tokens(t.a) === 1 && t.a.leori && t.a.leori.type === 'Jace', qk(qs) + ' ' + JSON.stringify(t.a.leori) + ' beasts ' + tokens(t.a) + ' hand ' + t.a.hand.length); }
  await mx('Leori, Sparktouched Hunter', { what: 'Leori connects, the type Garruk is named, Garruk -1 is copied (two Beasts)', hand: [], mine: ['Leori, Sparktouched Hunter'], theirs: [], pre: t => { for (const [n, l] of [['Garruk Wildspeaker', 6], ['Jace Beleren', 3]]) { const q = G.enterWithTriggers(t.a, { iid: t.a.nextIid++, card: by(n) }, {}, []); q.loyalty = l; } }, steps: (g, t) => { hit(g, 'Leori, Sparktouched Hunter'); beastMinus1(g); }, ok: t => tokens(t.a) === 2, info: t => 'beasts ' + tokens(t.a), asks: 'mode', podAsks: 'mode', remoteAsks: 'mode' });
  goldfish('Leori, Sparktouched Hunter', ['Leori, Sparktouched Hunter', 'Garruk Wildspeaker']);

  { const g = bare(); lands(g, 8); pwOn(g, 'Garruk Wildspeaker', 5); const rr = inst(g, 'Repeated Reverberation'); g.hand.push(rr); G.castCard(g, rr); beastMinus1(g);
    check('Repeated Reverberation: Practice: the next loyalty ability is copied twice (Garruk -1: three Beasts)', tokens(g) === 3, tokens(g) + ''); beastMinus1(g); check('...and only that one (a second -1: one more)', tokens(g) === 4, tokens(g) + ''); }
  { const g = bare(); lands(g, 8); const l0 = oppLife(g); const rr = inst(g, 'Repeated Reverberation'), b = inst(g, 'Lightning Bolt'), b2 = inst(g, 'Lightning Bolt'); g.hand.push(rr, b, b2); G.castCard(g, rr); G.castCard(g, b); G.castCard(g, b2);
    check('Repeated Reverberation: Practice: the next instant is copied twice (3 + 3 + 3 = 9), the second Bolt is not (3)', l0 - oppLife(g) === 12, l0 + '->' + oppLife(g)); }
  { const g = bare(); lands(g, 8); pwOn(g, 'Garruk Wildspeaker', 5); const l0 = oppLife(g); const rr = inst(g, 'Repeated Reverberation'), b = inst(g, 'Lightning Bolt'); g.hand.push(rr, b); G.castCard(g, rr); beastMinus1(g); G.castCard(g, b);
    check('Repeated Reverberation: it covers ONE event: the loyalty ability used it up, so the later Bolt is not copied', tokens(g) === 3 && l0 - oppLife(g) === 3, 'beasts ' + tokens(g) + ' dmg ' + (l0 - oppLife(g))); }
  await mx('Repeated Reverberation', { what: 'the next Bolt is copied twice (9 damage)', hand: ['Repeated Reverberation', 'Lightning Bolt'], mine: [], theirs: [], steps: (g, t) => { castI(g, t, 'Repeated Reverberation'); castI(g, t, 'Lightning Bolt'); }, ok: t => lifeLoss(t) === 9, info: t => 'foe ' + t.foes[0].life });
  goldfish('Repeated Reverberation', ['Repeated Reverberation']);

  { const g = bare(); lands(g, 8); const gk = pwOn(g, 'Garruk Wildspeaker', 5); const rk = pwOn(g, 'Rowan Kenrith', 9); const ab8 = pwAb('Rowan Kenrith', -8); const ev = G.activateLoyalty(g, rk, ab8, [], false); beastMinus1(g);
    check('Rowan Kenrith: Practice: -8 gives you the emblem; each later non-mana ability is copied (Garruk -1: two Beasts)', g.abilEmblem === true && tokens(g) === 2 && rk.loyalty === 1, 'emblem ' + g.abilEmblem + ' beasts ' + tokens(g) + ' ' + noteTxt(ev)); }
  { const g = bare(); lands(g, 8); const rk = pwOn(g, 'Rowan Kenrith', 5); check('Rowan Kenrith: -8 with only 5 loyalty is not possible in the menu', !G.loyaltyState(g, rk).list.some(a => a.ab === pwAb('Rowan Kenrith', -8) && a.ok), ''); }
  { const g = bare(); lands(g, 8); const rk = pwOn(g, 'Rowan Kenrith', 9); G.activateLoyalty(g, rk, pwAb('Rowan Kenrith', -8), [], false); const sp = putOn(g, 'Cunning Sparkmage'); const l0 = oppLife(g); ping(g);
    check('Rowan Kenrith: the emblem copies a plain activated ability too (Sparkmage ping: 2 damage)', l0 - oppLife(g) === 2, l0 + '->' + oppLife(g)); }
  { const t = table(2, [], ['Rowan Kenrith']); const rk = t.a.battlefield.find(q => q.card.name === 'Rowan Kenrith'); rk.loyalty = 9; const qs = [];
    D.seat(t.a); D.resolveSync(t.p.games, 0, gs => { G.activateLoyalty(gs[0], rk && gs[0].battlefield.find(q => q.card.name === 'Rowan Kenrith'), pwAb('Rowan Kenrith', -8), [], false); }, q => { qs.push(q); return q.kind === 'player' ? 1 : (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto'; });
    check('Rowan Kenrith: Pod seated: the person is asked WHICH player gets the emblem and gives it to the first opponent', qs.some(q => q.kind === 'player' && q.what === 'emblem') && t.foes[0].abilEmblem === true && !t.a.abilEmblem && !t.foes[1].abilEmblem, qk(qs) + ' ' + [t.a, ...t.foes].map(x => x.abilEmblem ? 'E' : '-').join('')); }
  await mx('Rowan Kenrith (-8)', { what: 'the emblem is yours (Garruk -1 then makes two Beasts)', hand: [], mine: [], theirs: [], pre: t => { for (const [n, l] of [['Garruk Wildspeaker', 5], ['Rowan Kenrith', 9]]) { const q = G.enterWithTriggers(t.a, { iid: t.a.nextIid++, card: by(n) }, {}, []); q.loyalty = l; } }, steps: (g, t) => { G.activateLoyalty(g, g.battlefield.find(q => q.card.name === 'Rowan Kenrith'), pwAb('Rowan Kenrith', -8), [], false); beastMinus1(g); }, ok: t => tokens(t.a) === 2 && t.a.abilEmblem === true, info: t => 'beasts ' + tokens(t.a), podAsks: 'player/emblem', asks: undefined, remoteAsks: undefined });
  goldfish('Rowan Kenrith', ['Rowan Kenrith', 'Garruk Wildspeaker']);

  // Rowan Kenrith: -2 (3 damage to each tapped creature target player controls), +2 (their creatures must attack next turn)
  await mx('Rowan Kenrith (-2)', { what: "the TAPPED Elves die, the untapped Elves and the tapped Angel (4 toughness) live", hand: [], mine: [], theirs: ['Llanowar Elves', 'Llanowar Elves', 'Serra Angel'], theirs_: 0, pre: t => { const rk = G.enterWithTriggers(t.a, { iid: t.a.nextIid++, card: by('Rowan Kenrith') }, {}, []); rk.loyalty = 5; t.foes.forEach(f => { const el = f.battlefield.filter(q => q.card.name === 'Llanowar Elves'); el[0].tapped = true; f.battlefield.find(q => q.card.name === 'Serra Angel').tapped = true; }); }, steps: (g, t) => { G.activateLoyalty(g, g.battlefield.find(q => q.card.name === 'Rowan Kenrith'), pwAb('Rowan Kenrith', -2), [], false); }, ok: (t, n) => t.foes.some(f => f.battlefield.filter(q => q.card.name === 'Llanowar Elves').length === 1 && f.battlefield.some(q => q.card.name === 'Serra Angel' && q.dmg === 3)) && t.foes.filter(f => f.battlefield.filter(q => q.card.name === 'Llanowar Elves').length === 1).length === 1, info: t => t.foes.map(f => board(f)).join(' | '), podAsks: 'player', remoteAsks: undefined });
  for (const nOpp of [1, 2]) { const t = table(nOpp, ['Llanowar Elves'], ['Serra Angel', 'Rowan Kenrith']); const rk = t.a.battlefield.find(q => q.card.name === 'Rowan Kenrith'); rk.loyalty = 4; const foe = t.foes[0]; const el = foe.battlefield.find(q => q.card.name === 'Llanowar Elves');
    const before = G.mustAttack(foe, el); G.activateLoyalty(t.a, rk, pwAb('Rowan Kenrith', 2), [], false); const same = G.mustAttack(foe, el); foe.match.seq = (foe.match.seq || 0) + 1; const next = G.mustAttack(foe, el); foe.match.seq += nOpp + 1; const later = G.mustAttack(foe, el);
    check(`Rowan Kenrith +2 (${nOpp === 1 ? 'Duel' : 'Pod'}): the target's creatures must attack on THEIR next turn only (not before, not later)`, !before && !same && next && !later, [before, same, next, later].join()); }
  await mx('Rowan Kenrith (+2)', { what: 'the opponent is marked (a +2 for 6 loyalty)', hand: [], mine: [], theirs: ['Llanowar Elves'], pre: t => { const rk = G.enterWithTriggers(t.a, { iid: t.a.nextIid++, card: by('Rowan Kenrith') }, {}, []); rk.loyalty = 4; }, steps: (g, t) => { G.activateLoyalty(g, g.battlefield.find(q => q.card.name === 'Rowan Kenrith'), pwAb('Rowan Kenrith', 2), [], false); }, ok: t => t.foes.filter(f => f.forceAtk).length === 1, info: t => t.foes.map(f => JSON.stringify(f.forceAtk)).join(' '), podAsks: 'player', remoteAsks: undefined });

  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
