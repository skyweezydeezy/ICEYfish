// R16-05 (round 16): the last resolution-time picks move to cast / trigger time: Life from the Loam's lands, Soul's Fire's player seat in a Pod, Fluttershy's stare-down target, Rarity's toy (a cost), Comet Storm's kicks and X (separate numbers), Kogla and Apex Altisaur (fight target when the trigger goes on the stack); Starfall Invocation's returned card stays a resolution-time choice (no 'target' in its Oracle text).
// Every card: Practice, goldfish, Duel auto (both seats), Duel seated (defaults == autopilot, Cancel backs the cast out), Pod, Pod seated, Remote (seat 0 and seat 1 each get two legal choices). Labels print under VERBOSE=1.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Fluttershy', 'Rarity', "Soul's Fire", 'Starfall Invocation', 'Kogla, the Titan Ape', 'Apex Altisaur', 'Grizzly Bears', 'Mulldrifter', 'Mountain', 'Island', 'Forest', 'Plains', 'Swamp', 'Lightning Bolt', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Memnite', 'Wurmcoil Engine', 'Gigantosaurus', 'Reckless Barbarian', 'Dispatch', 'Life from the Loam', 'Palinchron', 'Comet Storm', 'Grey Host Reinforcements', 'Deadeye Navigator', 'High Tide', 'Command Tower', 'Blood Crypt', 'Peregrine Drake', 'Jace Beleren'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => { try { return find(n); } catch (e) { return null; } }).filter(Boolean));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); (ok && !process.env.VERBOSE) || console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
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
  const remChk = async (label, cfg, re) => { const R = await remote(() => { const t = mkT(cfg, 1); return { gs: t.p.games, t }; }, (gs, d) => cfg.steps(gs[0], d.t, gs), cfg.ans || (q => (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto'), [0, 1]);
    check(label + ': Remote (two devices): ' + (re ? 'a question reaches seat 0 and ' : '') + 'both devices end in the same state, no desync, no hang', R.same && !R.desync && !R.hang && (!re || R.log.some(l => re.test(l))), (R.desync || (R.hang ? 'hang' : '')) + ' ' + R.log.join(',')); };
  const V = gs => ({ a: gs[0], foes: gs.slice(1) });
  const castI = (g, t, n) => G.castCard(g, g.hand.find(x => x.card.name === n));
  const give = (g, n) => { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); q.sick = false; q.tapped = false; return q; };
  const base = (hand, mine, theirs, steps, ok, extra) => Object.assign({ hand: [hand], mine, theirs, casts: [hand], steps, ok }, extra || {});
  const cnt = (g, n) => g.battlefield.filter(q => q.card.name === n).length;
  const has = (g, n) => cnt(g, n) > 0;
  // Duel auto, seat 2: the caster is the opponent (seat 1 of the linked match), the boards are swapped; the same ok() reads it through { a: caster, foes: [seat 0] }
  function autoB(label, cfg) {
    const c2 = Object.assign({}, cfg, { mine: cfg.theirs, theirs: cfg.mine, hand: [], pre: null }), t = mkT(c2, 1), me = t.foes[0], v = { a: me, foes: [t.a], p: t.p };
    for (let k = 0; k < 6; k++) give(me, k % 2 ? 'Island' : 'Mountain'); for (const c of ['W', 'U', 'B', 'R', 'G', 'W', 'U', 'B', 'R', 'G', 'R', 'U']) me.floating.push({ src: null, colors: new Set([c]), floating: true });
    t.a.battlefield = t.a.battlefield.filter(q => !q.asLand); v.insts = {}; for (const n of cfg.hand) { v.insts[n] = { iid: me.iid || me.nextIid++, card: by(n) }; me.hand.push(v.insts[n]); if (cfg.x && cfg.x[n]) v.insts[n].extraX = cfg.x[n]; }
    me.activeTurn = true; t.a.activeTurn = false; if (cfg.pre) cfg.pre(v); cfg.steps(me, v, [me, t.a]);
    check(label + ': Duel auto (seat 2, the opponent controls it): ' + cfg.what, !!cfg.ok(v, 1), cfg.info ? cfg.info(v) : undefined);
  }
  const practice = (label, fn) => T(label + ' Practice', () => { const g = bare(); const [ok, why, d] = fn(g); check(label + ' Practice (no opponent): ' + why, ok, d); });
  const wrap = async (label, cfg) => { await mx(label, cfg); autoB(label, cfg); };
  const eachFoe = (t, f) => t.foes.every(f);
  const elves = t => t.a.battlefield.filter(q => q.card.name === 'Elf Warrior').length;
  const isC = q => G.isCreaturePerm(q);
  const pt = (g, n) => { const q = g.battlefield.find(x => x.card.name === n); return q ? G.powerOf(g, q) + '/' + G.toughnessOf(g, q) : null; };
  // Cancel: a seated person cancels the first target sheet: the cast is backed out (card in hand, state exactly as before)
  function cancelCheck(label, cfg) {
    T(label + ' Cancel', () => {
      const t = mkT(cfg, 1), before = dumpOf(t); D.seat(t.a); let cq = null;
      { const A = mkT(cfg, 1); D.seat(A.a); const ks = []; D.resolveSync(A.p.games, 0, gs => cfg.steps(gs[0], A, gs), q => { ks.push(q.kind); return (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto'; });
        const ti = ks.indexOf('target'), ri = ks.findIndex(k => k === 'resolve' || k === 'counter');
        check(label + ' Duel seated: the target sheet comes as the spell is cast, before the spell is on the stack for anyone to answer (cast-time, not resolution)', ti >= 0 && (ri < 0 || ti < ri), ks.join()); }
      const r = D.resolveSync(t.p.games, 0, gs => cfg.steps(gs[0], t, gs), q => { if (q.kind === 'target' && q.cancel) { cq = q; return 'cancel'; } return (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto'; });
      check(label + ' Duel seated: a cast-time target sheet offers Cancel and Cancel backs the cast out (the card stays in hand, nothing changed)', r === D.CANCEL && !!cq && (cfg.cancelOk ? cfg.cancelOk(t) : t.a.hand.some(x => x.card.name === cfg.hand[0])) && dumpOf(t) === before, 'result ' + String(r) + ' sheet ' + (cq ? cq.what : 'none'));
    });
  }
  // Remote with the CASTER on seat 1 (a foe can cast it): seat 1 is asked and answers its second legal option
  async function remB(label, cfg, re, answer) {
    const mkB = () => { const c2 = Object.assign({}, cfg, { mine: cfg.theirs, theirs: cfg.mine, hand: [], pre: null }), t = mkT(c2, 1), me = t.foes[0];
      for (let k = 0; k < 6; k++) give(me, k % 2 ? 'Island' : 'Mountain'); for (const c of ['W', 'U', 'B', 'R', 'G', 'W', 'U', 'B', 'R', 'G', 'R', 'U']) me.floating.push({ src: null, colors: new Set([c]), floating: true });
      t.a.battlefield = t.a.battlefield.filter(q => !q.asLand); t.insts = {}; for (const n of cfg.hand) { t.insts[n] = { iid: me.nextIid++, card: by(n) }; me.hand.push(t.insts[n]); } me.activeTurn = true; t.a.activeTurn = false; if (cfg.preB) cfg.preB(me, t); return { gs: t.p.games, t }; };
    const R = await remote(mkB, (gs, d) => cfg.steps(gs[1], d.t, [gs[1], gs[0]]), answer || (q => (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : (q.kind === 'mode' ? 0 : q.options && q.options.length > 1 ? (q.multi ? [1] : 1) : 'auto')), [0, 1]);
    check(label + ': Remote seat 1 casts (a foe casts it): seat 1 is asked and both devices end in the same state, no desync, no hang', R.same && !R.desync && !R.hang && re.test(R.log.join(',')), (R.desync || (R.hang ? 'hang' : '')) + ' ' + R.log.join(','));
  }
  async function card(label, cfg, re) {
    await wrap(label, cfg); cancelCheck(label, cfg);
    await remChk(label + ' (seat 0 casts, second legal choice)', Object.assign({}, cfg, { ans: q => (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : (q.kind === 'mode' ? 0 : q.options && q.options.length > 1 ? (q.multi ? [1] : 1) : 'auto') }), re);
    await remB(label, cfg, re);
  }
  const sw = (n, mine, theirs, what, ok, extra) => base(n, mine, theirs, (g, t0, gs) => castI(g, V(gs), n), ok, Object.assign({ what }, extra || {}));

  const foeEx = (t, n) => t.foes.reduce((k, f) => k + f.exile.filter(i => i.card.name === n).length, 0);
  const anyTapped = t => t.foes.some(f => f.battlefield.some(q => q.tapped && isC(q)));
  const ans2 = q => (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : (q.kind === 'mode' ? 0 : q.kind === 'may' ? (q.seat === 0 ? 1 : 0) : q.options && q.options.length > 1 ? (q.multi ? [1] : 1) : 'auto');

  // ---- helpers for this file ----
  const resolveQ = q => q.kind === 'resolve' || q.kind === 'counter';
  const dflt = q => resolveQ(q) ? 'none' : 'auto';
  const useAb = (name, re) => g => { const p = g.battlefield.find(q => q.card.name === name); const k = G.abilityMenu(g, p).findIndex(x => re.test(x.label)); G.useAbility(g, p, k); };
  const stared = o => o.battlefield.filter(q => q.stareSeq !== undefined).map(q => q.card.name);
  const nStared = t => t.foes.reduce((n, f) => n + stared(f).length, 0);
  const gyN = (t, n) => t.foes.reduce((k, f) => k + f.graveyard.filter(i => i.card.name === n).length, 0);
  const by0 = (g, n) => g.battlefield.find(q => q.card.name === n);
  const optBy = (q, pred) => q.options.findIndex(pred);
  // goH: a seated person answers every question with `answer`; `hook(g)` runs in the REAL pass only (not in the copies each question is asked on), right after the answer to the question that matches `re` is given: the moment a locked target can change before the spell resolves
  const goH = (t, cfg, answer, re, hook) => { const qs = []; D.seat(t.a); const orig = t.a.ask; t.a.ask = (g, d) => { const r = orig(g, d); if (g.choices && g.choices.probe === false && re.test(d.kind + '/' + (d.what || ''))) hook(g); return r; };
    D.resolveSync(t.p.games, 0, gs => cfg.steps(gs[0], t, gs), q => { qs.push(q); return answer ? answer(q) : dflt(q); }); return qs; };
  const nameOf = o => (o && o.card && o.card.name) || o && o.name || '';
  // =====================================================================================================================================
  // ===== Life from the Loam: "return up to three TARGET land cards": cast time (a 'target/landsToHand' sheet, Cancel backs the cast out); each must still be in the graveyard on resolution =====
  const yardLands = (g, ns) => ns.forEach(n => g.graveyard.push({ iid: g.nextIid++, card: by(n) }));
  const landsIn = (g, z) => g[z].filter(i => /Land/.test(i.card.type_line || '')).length;
  const loamYard = ['Command Tower', 'Blood Crypt', 'Mountain', 'Island'];
  const loam = sw('Life from the Loam', [], ['Llanowar Elves'], 'three of the four lands in the graveyard come back to hand', t => landsIn(t.a, 'hand') === 3 && landsIn(t.a, 'graveyard') === 1, { pre: t => yardLands(t.a, loamYard), preB: me => yardLands(me, loamYard), asks: 'target/landsToHand', podAsks: 'target/landsToHand', info: t => 'hand ' + landsIn(t.a, 'hand') + ' yard ' + landsIn(t.a, 'graveyard') });
  await wrap('Life from the Loam', loam); cancelCheck('Life from the Loam', loam);
  await remChk('Life from the Loam (seat 0 casts, second legal choice)', Object.assign({}, loam, { ans: ans2 }), /0:target\/landsToHand/);
  await remB('Life from the Loam', loam, /1:target\/landsToHand/);
  goldfish('Life from the Loam', ['Life from the Loam', 'Command Tower']);
  practice('Life from the Loam', g => { lands(g, 2, 'Forest'); yardLands(g, ['Mountain', 'Island']); const i = hand(g, 'Life from the Loam'); G.castCard(g, i); return [landsIn(g, 'hand') === 2 && landsIn(g, 'graveyard') === 0, 'both lands in the graveyard return (no opponent: nothing can respond, the autopilot takes them)', landsIn(g, 'hand')]; });
  T('Life from the Loam: a seated person picks only the Island and the Blood Crypt', () => {
    const t = mkT(loam, 1); const qs = go(t, Object.assign({}, loam, { answer: q => q.what === 'landsToHand' ? [optBy(q, o => nameOf(o) === 'Blood Crypt'), optBy(q, o => nameOf(o) === 'Island')] : dflt(q) }), true);
    const h = t.a.hand.filter(i => /Land/.test(i.card.type_line || '')).map(i => i.card.name).sort().join(), y = t.a.graveyard.filter(i => /Land/.test(i.card.type_line || '')).map(i => i.card.name).sort().join();
    check('Life from the Loam Duel seated: picking Blood Crypt and Island returns exactly those two (Command Tower and Mountain stay in the graveyard)', h === 'Blood Crypt,Island' && y === 'Command Tower,Mountain', h + ' | ' + y + ' ' + qk(qs));
    check('Life from the Loam Duel seated: the land sheet is a cast-time sheet (asked before the spell is on the stack for anyone to answer) and lists only the four land cards', qs.findIndex(q => q.what === 'landsToHand') >= 0 && (qs.findIndex(resolveQ) < 0 || qs.findIndex(q => q.what === 'landsToHand') < qs.findIndex(resolveQ)) && qs.find(q => q.what === 'landsToHand').options.length === 4, qk(qs));
  });
  T('Life from the Loam: a seated person picks none (up to three): nothing returns, the card is spent', () => {
    const t = mkT(loam, 1); go(t, Object.assign({}, loam, { answer: q => q.what === 'landsToHand' ? [] : dflt(q) }), true);
    check('Life from the Loam Duel seated: picking no land returns none (all four stay in the graveyard)', landsIn(t.a, 'hand') === 0 && landsIn(t.a, 'graveyard') === 4, landsIn(t.a, 'hand') + ' ' + landsIn(t.a, 'graveyard'));
  });
  T('Life from the Loam: a land leaves the graveyard after it was chosen (before it resolves): the other two still return', () => {
    const t = mkT(loam, 1); const qs0 = goH(t, loam, null, /target\/landsToHand/, g => { const k = g.graveyard.findIndex(i => i.card.name === 'Mountain'); if (k >= 0) g.graveyard.splice(k, 1); });
    check('Life from the Loam: Mountain gone after the pick (a locked target, 608.2b): Command Tower and Blood Crypt return, Mountain does not, Island is NOT taken instead', landsIn(t.a, 'hand') === 2 && t.a.hand.every(i => ['Command Tower', 'Blood Crypt'].includes(i.card.name)), t.a.hand.map(i => i.card.name).join() + ' ' + qk(qs0));
  });
  T('Life from the Loam Pod: a seated person in a pod gets the same cast-time sheet and takes their pick', () => {
    const t = mkT(loam, 2); const qs = go(t, Object.assign({}, loam, { answer: q => q.what === 'landsToHand' ? [optBy(q, o => nameOf(o) === 'Mountain')] : dflt(q) }), true);
    check('Life from the Loam Pod seated: picking only the Mountain returns only the Mountain', landsIn(t.a, 'hand') === 1 && t.a.hand.some(i => i.card.name === 'Mountain') && qs.some(q => q.what === 'landsToHand'), qk(qs));
  });
  check('coverage: Life from the Loam: every line reads ok or neutral', cov('Life from the Loam', ['ok', 'neutral']), JSON.stringify((by('Life from the Loam').a.coverage || []).map(r => r.status)));
  // =====================================================================================================================================
  // ===== Soul's Fire: "target creature you control deals damage equal to its power to any target": in a Pod the player seat is a target too, chosen as it is cast =====
  const soul = sw("Soul's Fire", ['Serra Angel'], ['Wurmcoil Engine', 'Llanowar Elves'], 'Serra Angel (power 4) kills the Llanowar Elves; Wurmcoil Engine and both players are untouched', t => gyN(t, 'Llanowar Elves') === 1 && gyN(t, 'Wurmcoil Engine') === 0 && t.foes.every(f => f.life === 40), { asks: 'target/bitten', podAsks: 'target/bitten' });
  const soulFace = sw("Soul's Fire", ['Serra Angel'], ['Wurmcoil Engine'], 'nothing worth killing: Serra Angel deals 4 to a player', t => t.foes.reduce((s, f) => s + (40 - f.life), 0) === 4 && gyN(t, 'Wurmcoil Engine') === 0, { asks: 'target/bitten', podAsks: 'player/face', info: t => t.foes.map(f => f.life).join() });
  await wrap("Soul's Fire", soul); cancelCheck("Soul's Fire", soul);
  await wrap("Soul's Fire [face]", soulFace); cancelCheck("Soul's Fire [face]", soulFace);
  await remChk("Soul's Fire (seat 0 casts, second legal choice)", Object.assign({}, soul, { ans: ans2 }), /0:target\/bitten/);
  await remB("Soul's Fire", soul, /1:target\/bitten/);
  goldfish("Soul's Fire", ["Soul's Fire", 'Mountain']);
  practice("Soul's Fire", g => { lands(g, 3, 'Mountain'); putOn(g, 'Serra Angel'); const i = hand(g, "Soul's Fire"); const ev = G.castCard(g, i) || []; return [g.damage === 4 && g.graveyard.some(x => x.card.name === "Soul's Fire") && notes(ev).includes('Serra Angel deals 4 damage'), "no opponent creature: Serra Angel (power 4) deals 4 to the practice opponent's face (damage 4 recorded, the log names it), the spell is in the graveyard", 'damage ' + g.damage + ' ' + notes(ev)]; });
  T("Soul's Fire Pod: a seated person picks the SECOND opponent as the player, as the spell is cast: that seat takes 4, the first opponent none", () => {
    const t = mkT(soulFace, 2); const qs = go(t, Object.assign({}, soulFace, { answer: q => q.kind === 'player' ? optBy(q, o => o.owner === 2) : dflt(q) }), true);
    const pi = qs.findIndex(q => q.kind === 'player' && q.what === 'face'), ri = qs.findIndex(resolveQ);
    check("Soul's Fire Pod seated: opponent 3 loses 4, opponent 2 keeps 40; the player sheet came before the spell was on the stack", t.foes[1].life === 36 && t.foes[0].life === 40 && pi >= 0 && (ri < 0 || pi < ri), t.foes.map(f => f.life) + ' ' + qk(qs));
  });
  T("Soul's Fire Pod: Cancel on the player sheet backs the whole cast out (the card stays in hand, nothing changed)", () => {
    const t = mkT(soulFace, 2), before = dumpOf(t); D.seat(t.a); let cq = null;
    const r = D.resolveSync(t.p.games, 0, gs => soulFace.steps(gs[0], t, gs), q => { if (q.kind === 'player' && q.cancel) { cq = q; return 'cancel'; } return dflt(q); });
    check("Soul's Fire Pod seated: the player sheet offers Cancel; Cancel gives the card back (Soul's Fire in hand, same state, no damage)", r === D.CANCEL && !!cq && t.a.hand.some(x => x.card.name === "Soul's Fire") && dumpOf(t) === before, String(r));
  });
  T("Soul's Fire Pod: the chosen player becomes untargetable after the pick (protection): it is skipped (608.2b), the other seat is NOT hit instead", () => {
    const t = mkT(soulFace, 2); goH(t, soulFace, q => q.kind === 'player' ? optBy(q, o => o.owner === 2) : dflt(q), /player\/face/, () => { t.foes[1].protAll = true; });
    check("Soul's Fire Pod seated: seat 3 gained protection after the pick: nobody takes damage (a pick made at resolution would have hit the first opponent)", t.foes[0].life === 40 && t.foes[1].life === 40, t.foes.map(f => f.life).join());
  });
  T("Soul's Fire: a seated person aims at the Wurmcoil Engine instead (4 damage, it survives with damage), Elves untouched", () => {
    const t = mkT(soul, 1); go(t, Object.assign({}, soul, { answer: q => q.what === 'bitten' ? optBy(q, o => nameOf(o) === 'Wurmcoil Engine') : dflt(q) }), true);
    check("Soul's Fire Duel seated: choosing the Wurmcoil Engine leaves the Elves alive", gyN(t, 'Llanowar Elves') === 0 && t.foes[0].battlefield.some(q => q.card.name === 'Llanowar Elves') && t.foes[0].battlefield.some(q => q.card.name === 'Wurmcoil Engine'), board(t.foes[0]));
  });
  check("coverage: Soul's Fire: every line reads ok or neutral", cov("Soul's Fire", ['ok', 'neutral']), JSON.stringify((by("Soul's Fire").a.coverage || []).map(r => r.status)));
  // =====================================================================================================================================
  // ===== Fluttershy: {1},{T}: counters on each creature with a tail; stare down UP TO ONE target creature: chosen as the ability is activated (Cancel backs it out) =====
  const flut = { hand: [], mine: ['Fluttershy'], theirs: ['Serra Angel', 'Llanowar Elves'], casts: [], steps: useAb('Fluttershy', /tail/i), pre: t => { t.a.activeTurn = true; }, what: 'the strongest foe creature (Serra Angel) is stared down; Fluttershy (a tail) gets a +1/+1 counter', ok: t => nStared(t) === 1 && t.foes.some(f => stared(f).includes('Serra Angel')) && by0(t.a, 'Fluttershy').counters === 1, asks: 'target/r1502Stare', podAsks: 'target/r1502Stare', info: t => staredNames(t), cancelOk: t => { const f = by0(t.a, 'Fluttershy'); return !!f && !f.tapped && !f.counters; } };
  const staredNames = t => t.foes.map(f => stared(f).join('+') || '-').join(' | ');
  await wrap('Fluttershy', flut); cancelCheck('Fluttershy', flut);
  await remChk('Fluttershy (seat 0 activates, second legal choice)', Object.assign({}, flut, { ans: ans2 }), /0:target\/r1502Stare/);
  await remB('Fluttershy', flut, /1:target\/r1502Stare/);
  goldfish('Fluttershy', ['Fluttershy', 'Island', 'Island']);
  practice('Fluttershy', g => { lands(g, 2, 'Island'); putOn(g, 'Fluttershy'); useAb('Fluttershy', /tail/i)(g); const f = by0(g, 'Fluttershy'); return [f.counters === 1 && f.tapped, 'no opponent: the counter goes on Fluttershy (a tail), nothing to stare down, nothing asked', f.counters]; });
  T('Fluttershy: a seated person stares down the Llanowar Elves instead (the sheet lists only foe creatures)', () => {
    const t = mkT(flut, 1); const qs = go(t, Object.assign({}, flut, { answer: q => q.what === 'r1502Stare' ? optBy(q, o => nameOf(o) === 'Llanowar Elves') : dflt(q) }), true);
    const sh = qs.find(q => q.what === 'r1502Stare');
    check('Fluttershy Duel seated: choosing the Elves stares down the Elves only (the Serra Angel can still attack); the sheet lists the two foe creatures', stared(t.foes[0]).join() === 'Llanowar Elves' && !!sh && sh.options.length === 2, staredNames(t));
  });
  T('Fluttershy: a seated person stares at nothing ("up to one")', () => {
    const t = mkT(flut, 1); go(t, Object.assign({}, flut, { answer: q => q.what === 'r1502Stare' ? 'none' : dflt(q) }), true);
    check('Fluttershy Duel seated: choosing no target stares down nobody, the counter still goes on', nStared(t) === 0 && by0(t.a, 'Fluttershy').counters === 1, staredNames(t));
  });
  T('Fluttershy Pod: a seated person stares down the SECOND opponent\'s creature (any foe\'s creature is a legal target)', () => {
    const t = mkT(flut, 2); go(t, Object.assign({}, flut, { answer: q => q.what === 'r1502Stare' ? optBy(q, o => nameOf(o) === 'Llanowar Elves' && o.owner === 2) : dflt(q) }), true);
    check('Fluttershy Pod seated: opponent 3\'s Elves stared down, opponent 2\'s creatures untouched', stared(t.foes[1]).join() === 'Llanowar Elves' && !stared(t.foes[0]).length, staredNames(t));
  });
  T('Fluttershy: the locked creature leaves after the pick: nothing else is stared down instead (608.2b); the counter still goes on', () => {
    const t = mkT(flut, 1); goH(t, flut, q => q.what === 'r1502Stare' ? optBy(q, o => nameOf(o) === 'Serra Angel') : dflt(q), /target\/r1502Stare/, () => { t.foes[0].battlefield = t.foes[0].battlefield.filter(x => x.card.name !== 'Serra Angel'); });
    check('Fluttershy Duel seated: Serra Angel gone after the pick: the Elves are NOT stared down (a pick made at resolution would have chosen them)', nStared(t) === 0 && by0(t.a, 'Fluttershy').counters === 1, staredNames(t));
  });
  check('coverage: Fluttershy: every line reads ok or neutral', cov('Fluttershy', ['ok', 'neutral']), JSON.stringify((by('Fluttershy').a.coverage || []).map(r => r.status)));
  // =====================================================================================================================================
  // ===== Rarity: {1},{T}, REVEAL a toy you own (a cost): another target creature gains protection from the colours of the toy: the target AND the toy are chosen as it is activated =====
  const toyCols = (g, k) => { const y = G.ponyToys(g)[k]; return [...new Set([].concat(y.coat || [], y.mane || [], y.colors || []))].sort().join(); };
  const rar = { hand: [], mine: ['Rarity', 'Memnite', 'Wurmcoil Engine'], theirs: ['Serra Angel'], casts: [], steps: useAb('Rarity', /protection/i), pre: t => { t.a.activeTurn = true; }, what: 'the best other creature (Wurmcoil Engine) gains protection from the colours of a toy, Memnite none', ok: t => { const w = by0(t.a, 'Wurmcoil Engine'), m = by0(t.a, 'Memnite'); return !!w.protColors && w.protColors.size > 0 && !m.protColors; }, asks: 'target/protect', podAsks: 'target/protect', info: t => [...(by0(t.a, 'Wurmcoil Engine').protColors || [])].join(), cancelOk: t => { const r = by0(t.a, 'Rarity'); return !!r && !r.tapped && !by0(t.a, 'Wurmcoil Engine').protColors; } };
  await wrap('Rarity', rar); cancelCheck('Rarity', rar);
  await remChk('Rarity (seat 0 activates, second legal choice)', Object.assign({}, rar, { ans: ans2 }), /0:target\/protect/);
  await remB('Rarity', rar, /1:target\/protect/);
  goldfish('Rarity', ['Rarity', 'Island', 'Island']);
  practice('Rarity', g => { lands(g, 2, 'Island'); putOn(g, 'Rarity'); putOn(g, 'Memnite'); useAb('Rarity', /protection/i)(g); const m = by0(g, 'Memnite'); return [!!m.protColors && m.protColors.size > 0, 'no opponent: Memnite (the only other creature) gains protection from the first toy\'s colours', m.protColors && [...m.protColors].join()]; });
  T('Rarity: the toy is chosen as the ability goes on the stack (a cost), right after the target, before anything resolves', () => {
    const t = mkT(rar, 1); const qs = go(t, Object.assign({}, rar, { answer: q => q.kind === 'vote' ? 1 : q.what === 'protect' ? optBy(q, o => nameOf(o) === 'Memnite') : dflt(q) }), true);
    const ti = qs.findIndex(q => q.what === 'protect'), vi = qs.findIndex(q => q.kind === 'vote'), ri = qs.findIndex(resolveQ);
    const m = by0(t.a, 'Memnite'), exp = toyCols(t.a, 1);
    check('Rarity Duel seated: target sheet then toy sheet, both before any resolve question; picking Memnite and the SECOND toy gives Memnite exactly that toy\'s colours', ti >= 0 && vi > ti && (ri < 0 || vi < ri) && !!m.protColors && [...m.protColors].sort().join() === exp && !by0(t.a, 'Wurmcoil Engine').protColors, qk(qs) + ' ' + (m.protColors && [...m.protColors].sort().join()) + ' vs ' + exp);
  });
  T('Rarity: Cancel on the TOY sheet backs the whole activation out (Rarity untapped, no protection, same state)', () => {
    const t = mkT(rar, 1), before = dumpOf(t); D.seat(t.a); let cq = null;
    const r = D.resolveSync(t.p.games, 0, gs => rar.steps(gs[0], t, gs), q => { if (q.kind === 'vote' && q.cancel) { cq = q; return 'cancel'; } return dflt(q); });
    check('Rarity Duel seated: the toy sheet offers Cancel; Cancel backs the activation out (Rarity untapped, nothing gained, state as before)', r === D.CANCEL && !!cq && rar.cancelOk(t) && dumpOf(t) === before, String(r));
  });
  T('Rarity Pod: the toy and target are asked as it is activated for a person in a Pod too; defaults == autopilot is covered above', () => {
    const t = mkT(rar, 2); const qs = go(t, rar, true);
    check('Rarity Pod seated: both sheets (target/protect, vote) reach the person in a pod, before any resolve question', qs.findIndex(q => q.what === 'protect') >= 0 && qs.findIndex(q => q.kind === 'vote') > qs.findIndex(q => q.what === 'protect'), qk(qs));
  });
  check('coverage: Rarity: every line reads ok or neutral', cov('Rarity', ['ok', 'neutral']), JSON.stringify((by('Rarity').a.coverage || []).map(r => r.status)));

  // =====================================================================================================================================
  // ===== Comet Storm: the kick count and X are two separate numbers in the lock (the mana paid is one pool: n = kicks + X); first target, extras and X are chosen as it is cast =====
  const cometCfg = base('Comet Storm', [], ['Serra Angel', 'Llanowar Elves', 'Wurmcoil Engine'], (g, t0) => { t0.ev = G.castCard(g, g.hand.find(i => i.card.name === 'Comet Storm')); }, t => gyN(t, 'Serra Angel') >= 1 && gyN(t, 'Wurmcoil Engine') === 0 && t.foes.some(f => f.life < 40), { x: { 'Comet Storm': 5 }, what: 'X=5: the autopilot kicks for the creatures it can kill and a foe loses life', asks: 'target/cometStorm', podAsks: 'target/cometStorm', info: t => t.foes.map(f => f.life + ':' + f.graveyard.map(i => i.card.name)).join(' | ') });
  const cAns = q => resolveQ(q) ? 'none' : q.kind === 'x' ? 5 : q.kind === 'protect' && /Kick/.test(JSON.stringify(q.options)) ? (/kicked 0 times/.test(JSON.stringify(q)) ? 0 : 'none') : q.what === 'cometStorm' ? [1] : q.kind === 'player' ? 1 : 'auto';
  const kickNote = t => { const m = /Comet Storm kicked (\d+)× \(X = (\d+), chosen as it was cast\)/.exec(notes(t.ev)); return m ? { k: +m[1], x: +m[2] } : null; };
  await wrap('Comet Storm', cometCfg); cancelCheck('Comet Storm', cometCfg);
  await remChk('Comet Storm (seat 0 casts, X=5, second legal choice)', Object.assign({}, cometCfg, { ans: cAns }), /0:target\/cometStorm/);
  await remB('Comet Storm', cometCfg, /1:target\/cometStorm/, cAns);
  goldfish('Comet Storm', ['Comet Storm', 'Mountain', 'Mountain']);
  practice('Comet Storm', g => { lands(g, 6, 'Mountain'); const i = hand(g, 'Comet Storm'); i.extraX = 3; const ev = G.castCard(g, i) || []; return [g.damage === 4 && g.graveyard.some(x => x.card.name === 'Comet Storm'), 'cast with no opponent creature: the first target (the practice opponent) takes X = 4 (damage 4 recorded, the spell is in the graveyard)', 'damage ' + g.damage + ' ' + notes(ev)]; });
  let pool0 = null;
  T('Comet Storm: the log and the lock carry the kick count and X separately (kicks + X = the mana paid)', () => {
    const A = mkT(cometCfg, 1); go(A, cometCfg, false); const ka = kickNote(A);
    check('Comet Storm Duel auto: the cast note reads "kicked N× (X = M, chosen as it was cast)" with N >= 1 and M >= 1', !!ka && ka.k >= 1 && ka.x >= 1, notes(A.ev));
    pool0 = ka ? ka.k + ka.x : null;
    let kq = 0; const t = mkT(cometCfg, 1); const qs = go(t, Object.assign({}, cometCfg, { answer: q => q.what === 'cometStorm' ? [t.foes[0].battlefield.filter(x => G.isCreaturePerm(x)).findIndex(x => x.card.name === 'Llanowar Elves')] : q.kind === 'protect' && /Kick/.test(JSON.stringify(q.options)) ? (kq++ === 0 ? 0 : 'none') : dflt(q) }), true); const k = kickNote(t);          // R17-05: the kick count is its own choice in the cost step: kick once
    check('Comet Storm Duel seated: kicked once (a separate question) and one extra target (Llanowar Elves): kicked 1×, X is the X chosen in its own question (not the pool less the kicks)', !!k && k.k === 1 && pool0 != null && k.x >= 1 && k.k + k.x <= pool0 && gyN(t, 'Llanowar Elves') === 1 && gyN(t, 'Serra Angel') === 0, JSON.stringify(k) + ' pool ' + pool0 + ' ' + qk(qs));
  });
  T('Comet Storm Pod: a seated person picks creatures of the SECOND opponent: they die there and the first opponent\'s board is untouched', () => {
    const t = mkT(cometCfg, 2);
    go(t, Object.assign({}, cometCfg, { answer: q => q.what === 'cometStorm' ? q.options.map((o, i) => (o.owner === 2 && (o.card.name === 'Serra Angel' || o.card.name === 'Llanowar Elves')) ? i : -1).filter(i => i >= 0) : dflt(q) }), true);
    check('Comet Storm Pod seated: opponent 3 loses Serra Angel and Llanowar Elves; opponent 2 keeps its creatures', t.foes[1].graveyard.some(i => i.card.name === 'Serra Angel') && t.foes[1].graveyard.some(i => i.card.name === 'Llanowar Elves') && !t.foes[0].graveyard.length, t.foes.map(f => f.graveyard.map(i => i.card.name)).join(' | '));
  });
  T('Comet Storm: an extra target leaves after the pick (a locked target): the others still take the locked X', () => {
    const t = mkT(cometCfg, 1); const qs = goH(t, cometCfg, null, /target\/cometStorm/, () => { t.foes[0].battlefield = t.foes[0].battlefield.filter(x => x.card.name !== 'Llanowar Elves'); });
    check('Comet Storm: Llanowar Elves gone after the pick: Serra Angel still dies, the face still takes the locked X, Wurmcoil Engine untouched', gyN(t, 'Serra Angel') === 1 && t.foes[0].life < 40 && t.foes[0].battlefield.some(x => x.card.name === 'Wurmcoil Engine') && !t.foes[0].battlefield.some(x => x.card.name === 'Elves'), t.foes[0].life + ' ' + t.foes[0].graveyard.map(i => i.card.name) + ' ' + qk(qs));
  });
  check('coverage: Comet Storm: every line reads ok or neutral', cov('Comet Storm', ['ok', 'neutral']), JSON.stringify((by('Comet Storm').a.coverage || []).map(r => r.status)));
  // =====================================================================================================================================
  // ===== Kogla, the Titan Ape and Apex Altisaur: "it fights up to one target creature you don't control": the target is chosen as the trigger goes on the stack (abilityTargets is on by default) =====
  const grn = g => { for (let k = 0; k < 4; k++) g.floating.push({ src: null, colors: new Set(['G']), floating: true }); };
  const fights = (nm, ex) => base(nm, [], ['Serra Angel', 'Llanowar Elves'], g => G.acting(g, () => G.castCard(g, g.hand.find(i => i.card.name === nm))), t => (nm === 'Apex Altisaur' ? gyN(t, 'Serra Angel') >= 1 : gyN(t, 'Serra Angel') === 1) && mineHas(t, nm) === 1, Object.assign({ what: 'the autopilot fights only what it wins: Serra Angel dies, ' + nm + ' lives' }, { asks: 'target/fought', podAsks: 'target/fought', pre: t => grn(t.a), preB: me => grn(me) }, ex || {}));
  for (const nm of ['Kogla, the Titan Ape', 'Apex Altisaur']) {
    const cfg = fights(nm), short = nm.split(',')[0];
    await wrap(nm, cfg);
    console.log('N/A   ' + nm + ' Cancel: the fight target is chosen as an enters TRIGGER goes on the stack (CR 603.3d), after the spell resolved: there is nothing to back out, a person may pick no target instead ("up to one", checked below)');
    await remChk(nm + ' (seat 0 casts, second legal choice)', Object.assign({}, cfg, { ans: ans2 }), /0:target\/fought/);
    await remB(nm, cfg, /1:target\/fought/);
    goldfish(nm, [nm, 'Forest', 'Forest']);
    practice(nm, g => { lands(g, 9, 'Forest'); const i = hand(g, nm); G.castCard(g, i); return [g.battlefield.some(q => q.card.name === nm), 'cast with no opponent creature: it enters and fights nobody (no crash, no hang)', '']; });
    T(nm + ': a seated person picks the Llanowar Elves (sheet lists both foe creatures); the trigger target is locked on the stack', () => {
      let nf = 0; const t = mkT(cfg, 1); const qs = go(t, Object.assign({}, cfg, { answer: q => q.what === 'fought' ? (nf++ === 0 ? optBy(q, o => nameOf(o) === 'Llanowar Elves') : 'none') : dflt(q) }), true); const sh = qs.find(q => q.what === 'fought');
      check(nm + ' Duel seated: choosing the Elves kills the Elves, the Serra Angel lives; the sheet lists the two foe creatures', gyN(t, 'Llanowar Elves') === 1 && gyN(t, 'Serra Angel') === 0 && !!sh && sh.options.length === 2, qk(qs));
    });
    T(nm + ': a seated person picks no target ("up to one"): it fights nothing', () => {
      const t = mkT(cfg, 1); go(t, Object.assign({}, cfg, { answer: q => q.what === 'fought' ? 'none' : dflt(q) }), true);
      check(nm + ' Duel seated: choosing none: both foe creatures live, ' + nm + ' has no damage', !t.foes[0].graveyard.length && mineHas(t, nm) === 1 && !t.a.battlefield.find(q => q.card.name === nm).dmg, t.foes[0].graveyard.length + '');
    });
    T(nm + ' Pod: a seated person picks the SECOND opponent\'s Serra Angel (any foe\'s creature is a legal target)', () => {
      let nf = 0; const t = mkT(cfg, 2); go(t, Object.assign({}, cfg, { answer: q => q.what === 'fought' ? (nf++ === 0 ? optBy(q, o => nameOf(o) === 'Serra Angel' && o.owner === 2) : 'none') : dflt(q) }), true);
      check(nm + ' Pod seated: opponent 3\'s Serra Angel dies, opponent 2\'s creatures are untouched', t.foes[1].graveyard.some(i => i.card.name === 'Serra Angel') && !t.foes[0].graveyard.length, t.foes.map(f => f.graveyard.length).join());
    });
    T(nm + ': the locked creature leaves after the pick: it fights nothing and takes no damage (608.2b)', () => {
      const t = mkT(cfg, 1); goH(t, cfg, q => q.what === 'fought' ? optBy(q, o => nameOf(o) === 'Serra Angel') : dflt(q), /target\/fought/, () => { t.foes[0].battlefield = t.foes[0].battlefield.filter(x => x.card.name !== 'Serra Angel'); });
      const me = t.a.battlefield.find(q => q.card.name === nm);
      check(nm + ' Duel seated: Serra Angel gone after the pick: the Elves are NOT fought instead, ' + nm + ' has no damage', !!me && !me.dmg && !t.foes[0].graveyard.length, (me && me.dmg) + ' ' + t.foes[0].graveyard.length);
    });
    check('coverage: ' + nm + ': no line reads gap', (by(nm).a.coverage || []).filter(x => /fights up to one target/i.test(x.text)).every(x => ['ok', 'neutral'].includes(x.status)), JSON.stringify((by(nm).a.coverage || []).map(r => r.status)));
  }
  // =====================================================================================================================================
  // ===== Starfall Invocation: "return a creature card put into your graveyard this way": NOT a target (no 'target' in the Oracle text): chosen on RESOLUTION; correct, so it stays there =====
  const starfall = { hand: ['Starfall Invocation'], mine: ['Serra Angel', 'Memnite'], theirs: ['Llanowar Elves'], casts: ['Starfall Invocation'], steps: g => G.castCard(g, g.hand.find(i => i.card.name === 'Starfall Invocation')), what: 'all creatures die, the gift is promised (the opponent draws), the best creature card (Serra Angel) returns', ok: t => mineHas(t, 'Serra Angel') === 1 && mineHas(t, 'Memnite') === 0 && foeHas(t, 'Llanowar Elves') === 0, asks: 'protect', podAsks: 'protect', info: t => board(t.a) };
  await wrap('Starfall Invocation', starfall);
  T('Starfall Invocation: the returned card is chosen when the spell RESOLVES (after the destroy), not at cast, and only creature cards put into the graveyard this way are offered', () => {
    const t = mkT(starfall, 1); const qs = go(t, Object.assign({}, starfall, { answer: q => q.kind === 'protect' ? 0 : q.what === 'graveyard' ? optBy(q, o => nameOf(o) === 'Memnite') : dflt(q) }), true);
    const gi = qs.findIndex(q => q.kind === 'target' && q.what === 'graveyard'), sheet = qs[gi];
    check('Starfall Invocation Duel seated: no target sheet exists at cast (the only "target" question is the graveyard one asked after the gift question); choosing Memnite returns Memnite, not the Angel', gi >= 0 && qs.findIndex(q => q.kind === 'protect') < gi && qs.slice(0, gi).every(q => q.kind !== 'target') && mineHas(t, 'Memnite') === 1 && mineHas(t, 'Serra Angel') === 0 && !!sheet && sheet.options.length === 2, qk(qs));
  });
  await remChk('Starfall Invocation (seat 0 casts, second legal choice)', Object.assign({}, starfall, { ans: q => resolveQ(q) ? 'none' : q.kind === 'protect' ? 0 : q.options && q.options.length > 1 ? 1 : 'auto' }), /0:target/);
  await remB('Starfall Invocation', starfall, /1:target/, q => resolveQ(q) ? 'none' : q.kind === 'protect' ? 0 : q.options && q.options.length > 1 ? 1 : 'auto');
  goldfish('Starfall Invocation', ['Starfall Invocation', 'Plains', 'Plains']);
  practice('Starfall Invocation', g => { lands(g, 5, 'Plains'); putOn(g, 'Serra Angel'); putOn(g, 'Memnite'); const i = hand(g, 'Starfall Invocation'); G.castCard(g, i); return [g.battlefield.filter(q => q.card.name === 'Serra Angel').length === 1 && !g.battlefield.some(q => q.card.name === 'Memnite'), 'no opponent: everything dies and the Angel returns (no gift to give)', board(g)]; });
  check('coverage: Starfall Invocation: every line reads ok or neutral', cov('Starfall Invocation', ['ok', 'neutral']), JSON.stringify((by('Starfall Invocation').a.coverage || []).map(r => r.status)));

  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
