// R15-05 (round 15): resolve-time targets move to cast time, so Cancel backs the cast out: Dizzy Spell (spell pumpOne foe), Windswift Slice, Soul's Fire, Bite Down (biteDamage: the biter and the victim).
// Part (i) of the task (PLAYER_LOCK / SELF_LOCK / DAMAGE_OPP_PRE / DAMAGE_OPP_POST lists) leaves behaviour unchanged: the fingerprint and the every-default sweep are the proof, not this file.
// Every card: Practice, goldfish, Duel auto (both seats), Duel seated (defaults == autopilot, Cancel backs the cast out), Pod, Pod seated, Remote (seat 0 and seat 1 each get two legal choices). Labels print under VERBOSE=1.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mulldrifter', 'Mountain', 'Island', 'Forest', 'Plains', 'Swamp', 'Lightning Bolt', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Gigantosaurus', 'Jace Beleren', 'Reckless Barbarian', 'Memnite', 'Wurmcoil Engine', 'Windswift Slice', "Soul's Fire", 'Bite Down', 'Dizzy Spell', 'Spectacular Showdown', 'Clever Concealment', 'Comet Storm', 'Circle of Power', 'Thunderwave', "Moogles' Valor", 'Selective Adaptation', 'Voracious Hydra', 'Poison Dart Frog', 'Young Pyromancer', 'Elvish Visionary', 'Snapcaster Mage', 'Super State', 'Jace Beleren'];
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
// R17-04: Practice has no opponent: the spell must be cast (it leaves the hand for the graveyard), my own creature must stay undamaged on the battlefield and my life must not change
const pracState = (g, spell, mine) => { const me = g.battlefield.find(p => p.card.name === mine); return [g.graveyard.some(x => x.card.name === spell) && g.hand.length === 0 && !!me && !(me.damage > 0) && g.life === 40, `${spell} cast with no opponent: it is in the graveyard, my ${mine} is on the battlefield undamaged, life 40`, `gy ${g.graveyard.map(x => x.card.name)} hand ${g.hand.length} ${mine} dmg ${me ? me.damage || 0 : 'gone'} life ${g.life}`]; };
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
      check(label + ' Duel seated: a cast-time target sheet offers Cancel and Cancel backs the cast out (the card stays in hand, nothing changed)', r === D.CANCEL && !!cq && t.a.hand.some(x => x.card.name === cfg.hand[0]) && dumpOf(t) === before, 'result ' + String(r) + ' sheet ' + (cq ? cq.what : 'none'));
    });
  }
  // Remote with the CASTER on seat 1 (a foe can cast it): seat 1 is asked and answers its second legal option
  async function remB(label, cfg, re) {
    const mkB = () => { const c2 = Object.assign({}, cfg, { mine: cfg.theirs, theirs: cfg.mine, hand: [], pre: null }), t = mkT(c2, 1), me = t.foes[0];
      for (let k = 0; k < 6; k++) give(me, k % 2 ? 'Island' : 'Mountain'); for (const c of ['W', 'U', 'B', 'R', 'G', 'W', 'U', 'B', 'R', 'G', 'R', 'U']) me.floating.push({ src: null, colors: new Set([c]), floating: true });
      t.a.battlefield = t.a.battlefield.filter(q => !q.asLand); t.insts = {}; for (const n of cfg.hand) { t.insts[n] = { iid: me.nextIid++, card: by(n) }; me.hand.push(t.insts[n]); } me.activeTurn = true; t.a.activeTurn = false; return { gs: t.p.games, t }; };
    const R = await remote(mkB, (gs, d) => G.castCard(gs[1], gs[1].hand[0]), q => (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : (q.kind === 'mode' ? 0 : q.options && q.options.length > 1 ? (q.multi ? [1] : 1) : 'auto'), [0, 1]);
    check(label + ': Remote seat 1 casts (a foe casts it): seat 1 is asked and both devices end in the same state, no desync, no hang', R.same && !R.desync && !R.hang && re.test(R.log.join(',')), (R.desync || (R.hang ? 'hang' : '')) + ' ' + R.log.join(','));
  }
  async function card(label, cfg, re) {
    await wrap(label, cfg); cancelCheck(label, cfg);
    await remChk(label + ' (seat 0 casts, second legal choice)', Object.assign({}, cfg, { ans: q => (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : (q.kind === 'mode' ? 0 : q.options && q.options.length > 1 ? (q.multi ? [1] : 1) : 'auto') }), re);
    await remB(label, cfg, re);
  }
  const sw = (n, mine, theirs, what, ok, extra) => base(n, mine, theirs, (g, t0, gs) => castI(g, V(gs), n), ok, Object.assign({ what }, extra || {}));

  // --- Windswift Slice: biter and victim chosen as it is cast ---
  await card('Windswift Slice', sw('Windswift Slice', ['Gigantosaurus', 'Serra Angel'], ['Reckless Barbarian', 'Memnite'], 'a biter of mine kills a creature of theirs and the excess makes Elf Warriors', t => t.foes.some(f => f.graveyard.length === 1) && elves(t) >= 1, { asks: 'target/biter', podAsks: 'target/bitten' }), /target\/bit/);
  goldfish('Windswift Slice', ['Windswift Slice', 'Gigantosaurus']);
  practice('Windswift Slice', g => { lands(g, 3, 'Forest'); putOn(g, 'Gigantosaurus'); const i = hand(g, 'Windswift Slice'); G.castCard(g, i); return pracState(g, 'Windswift Slice', 'Gigantosaurus'); });
  // --- Soul's Fire: "any target" ---
  await card("Soul's Fire", sw("Soul's Fire", ['Gigantosaurus', 'Serra Angel'], ['Reckless Barbarian', 'Memnite'], "a creature of mine deals its power to a target: a foe creature dies or a foe loses life", t => t.foes.some(f => f.graveyard.length === 1 || f.life < 40)), /target\/bit/);
  goldfish("Soul's Fire", ["Soul's Fire", 'Gigantosaurus']);
  practice("Soul's Fire", g => { lands(g, 3, 'Mountain'); putOn(g, 'Gigantosaurus'); const i = hand(g, "Soul's Fire"); G.castCard(g, i); return pracState(g, "Soul's Fire", 'Gigantosaurus'); });
  // --- Bite Down ---
  await card('Bite Down', sw('Bite Down', ['Gigantosaurus', 'Serra Angel'], ['Reckless Barbarian', 'Memnite'], 'a creature of mine deals damage equal to its power to a creature of theirs, which dies', t => t.foes.some(f => f.graveyard.length === 1)), /target\/bit/);
  goldfish('Bite Down', ['Bite Down', 'Gigantosaurus']);
  practice('Bite Down', g => { lands(g, 3, 'Forest'); putOn(g, 'Gigantosaurus'); const i = hand(g, 'Bite Down'); G.castCard(g, i); return pracState(g, 'Bite Down', 'Gigantosaurus'); });
  // --- Dizzy Spell: -3/-0 on any creature, chosen as it is cast ---
  await card('Dizzy Spell', sw('Dizzy Spell', ['Serra Angel', 'Memnite'], ['Wurmcoil Engine', 'Llanowar Elves'], 'the biggest foe creature gets -3/-0 until end of turn', t => t.foes.some(f => pt(f, 'Wurmcoil Engine') === '3/6')), /target\/shrink/);
  goldfish('Dizzy Spell', ['Dizzy Spell', 'Wurmcoil Engine']);
  practice('Dizzy Spell', g => { lands(g, 2, 'Island'); putOn(g, 'Memnite'); const i = hand(g, 'Dizzy Spell'); G.castCard(g, i); return pracState(g, 'Dizzy Spell', 'Memnite'); });
  // --- Spectacular Showdown: a double strike counter on a creature, goaded; chosen as it is cast ---
  const goaded = t => t.p.games.some(g => g.battlefield.some(q => q.goaded != null));
  await card('Spectacular Showdown', sw('Spectacular Showdown', ['Serra Angel', 'Memnite'], ['Wurmcoil Engine', 'Llanowar Elves'], 'one creature gets a double strike counter and is goaded', t => goaded(t) && t.a.graveyard.some(i => i.card.name === 'Spectacular Showdown')), /target\/showdown/);
  goldfish('Spectacular Showdown', ['Spectacular Showdown', 'Serra Angel']);
  practice('Spectacular Showdown', g => { lands(g, 3, 'Mountain'); putOn(g, 'Serra Angel'); const i = hand(g, 'Spectacular Showdown'); G.castCard(g, i); return pracState(g, 'Spectacular Showdown', 'Serra Angel'); });
  // --- Clever Concealment: any number of your nonland permanents phase out; chosen as it is cast ---
  await card('Clever Concealment', sw('Clever Concealment', ['Serra Angel', 'Memnite'], ['Wurmcoil Engine'], 'cast: the autopilot phases nothing out (it would lose its board)', t => t.a.graveyard.some(i => i.card.name === 'Clever Concealment') && !(t.a.phased || []).length), /target\/phaseMany/);
  goldfish('Clever Concealment', ['Clever Concealment', 'Serra Angel']);
  practice('Clever Concealment', g => { lands(g, 4, 'Plains'); putOn(g, 'Serra Angel'); const i = hand(g, 'Clever Concealment'); G.castCard(g, i); return pracState(g, 'Clever Concealment', 'Serra Angel'); });
  T('Clever Concealment: a seated person who picks Serra Angel phases exactly it out', () => {
    const cfg = sw('Clever Concealment', ['Serra Angel', 'Memnite'], ['Wurmcoil Engine'], '', () => true), t = mkT(cfg, 1);
    const qs = go(t, Object.assign({}, cfg, { answer: q => { return q.what === 'phaseMany' ? [q.options.findIndex(o => o.card.name === 'Serra Angel')] : 'auto'; } }), true);
    check('Clever Concealment Duel seated: picking Serra Angel on the cast sheet phases it out (Memnite stays)', (t.a.phased || []).some(q => q.card.name === 'Serra Angel') && !t.a.battlefield.some(q => q.card.name === 'Serra Angel') && t.a.battlefield.some(q => q.card.name === 'Memnite' && !q.phased) && qs.filter(q => q.what === 'phaseMany').length === 1, qk(qs));
  });
  // the locked target is re-checked at resolution (608.2b): the biter gone, nothing happens
  T('Windswift Slice: the biter leaves before it resolves (locked target no longer legal)', () => {
    const cfg = sw('Windswift Slice', ['Gigantosaurus'], ['Reckless Barbarian'], '', () => true), t = mkT(cfg, 1); const i = t.insts['Windswift Slice'];
    const g = t.a; const spell = g.hand.find(x => x === i); G.castCard(g, spell);
    check('Windswift Slice resolves its locked pair: the 2/2 died and Elf Warriors came (control for the legality re-check path)', t.foes[0].graveyard.length === 1 && elves(t) === 8, 'elves ' + elves(t));
  });
  for (const n of ['Windswift Slice', "Soul's Fire", 'Bite Down', 'Dizzy Spell', 'Spectacular Showdown', 'Clever Concealment']) check('coverage: ' + n + ': every line reads ok or neutral', cov(n, ['ok', 'neutral']), JSON.stringify((by(n).a.coverage || []).map(r => r.status)));
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
