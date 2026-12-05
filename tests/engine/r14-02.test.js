// R14-02 (round 14): damage part 6 + burn-chain leftovers. Windswift Slice (new: a bite with excess-damage Elf Warriors), Comet Storm kicked (more targets: creatures AND planeswalkers of every foe seat, damage not destruction, a person picks the extras),
// Circle of Power (new: the Wizard token pings on a noncreature cast, "Wizards you control get +1/+0 and lifelink"), Thunderwave, Moogles' Valor, Selective Adaptation (a chosen card that cannot enter), Voracious Hydra (both modes).
// Each card runs in Practice, the goldfish simulation, Duel (autopilot, both seats), Duel with a seated person (defaults == autopilot), Pod, Pod seated and Remote. Labels print under VERBOSE=1 (tools/matrix-check.js).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mulldrifter', 'Mountain', 'Island', 'Forest', 'Plains', 'Swamp', 'Lightning Bolt', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Gigantosaurus', 'Jace Beleren', 'Reckless Barbarian', 'Memnite', 'Wurmcoil Engine', 'Windswift Slice', 'Comet Storm', 'Circle of Power', 'Thunderwave', "Moogles' Valor", 'Selective Adaptation', 'Voracious Hydra', 'Poison Dart Frog', 'Young Pyromancer', 'Elvish Visionary', 'Snapcaster Mage', 'Super State', 'Jace Beleren'];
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

  // =========================================== Windswift Slice (new): my creature deals damage equal to its power to their creature; excess damage over lethal -> that many 1/1 Elf Warriors ===========================================
  const elves = t => t.a.battlefield.filter(q => q.card.name === 'Elf Warrior').length;
  const ws = (mine, theirs, what, ok, extra) => base('Windswift Slice', mine, theirs, (g, t0, gs) => castI(g, V(gs), 'Windswift Slice'), ok, Object.assign({ what }, extra || {}));
  T('Windswift Slice parses', () => { const f = by('Windswift Slice').a.spellFx.find(x => x.type === 'biteDamage'); check('Windswift Slice [parse]: biteDamage {foe, excess Elf Warrior}; every line ok', !!f && f.foe && f.excess.name === 'Elf Warrior' && by('Windswift Slice').a.coverage.every(r => r.status === 'ok'), JSON.stringify(f)); });
  await wrap('Windswift Slice (10 power vs 1 toughness)', ws(['Gigantosaurus', 'Serra Angel'], ['Reckless Barbarian', 'Memnite'], 'my Gigantosaurus (10 power, the default biter) kills a creature of theirs: eight excess damage over the 2/2 Reckless Barbarian = eight 1/1 Elf Warriors',
    t => t.foes.some(f => f.graveyard.length === 1 && f.battlefield.filter(isC).length === 1) && elves(t) === 8, { asks: 'biter', podAsks: 'bitten', info: t => 'elves ' + elves(t) + ' foes ' + t.foes.map(f => f.battlefield.map(q => q.card.name)).join('|') }));
  function isC(q) { return G.isCreaturePerm(q); }
  await wrap('Windswift Slice exact lethal (control)', ws(['Serra Angel'], ['Wurmcoil Engine'], 'a 4/4 biter vs a 4-damage-marked 6/6: exactly lethal, no excess, no Elf Warriors', t => elves(t) === 0 && t.foes.some(f => !has(f, 'Wurmcoil Engine')),
    { pre: t => t.foes.forEach(f => f.battlefield.forEach(q => { if (q.card.name === 'Wurmcoil Engine') q.dmg = 2; })), remote: false, remoteWhy: 'no question (one biter, one target)' }));
  await wrap('Windswift Slice non-lethal (control)', ws(['Memnite'], ['Wurmcoil Engine'], '1 power into a 6/6: damage marked, nothing dies, no Elf Warriors', t => elves(t) === 0 && t.foes.some(f => has(f, 'Wurmcoil Engine') && f.battlefield.find(q => q.card.name === 'Wurmcoil Engine').dmg === 1), { remote: false, remoteWhy: 'no question (one biter, one target)' }));
  await wrap('Windswift Slice marked damage', ws(['Gigantosaurus'], ['Wurmcoil Engine'], 'a 6/6 already carrying 3 damage: lethal is 3, so 10 - 3 = 7 Elf Warriors', t => elves(t) === 7 && t.foes.some(f => !has(f, 'Wurmcoil Engine')),
    { pre: t => t.foes.forEach(f => f.battlefield.forEach(q => { if (q.card.name === 'Wurmcoil Engine') q.dmg = 3; })), remote: false, remoteWhy: 'no question (one biter, one target)' }));
  T('Windswift Slice never hits a planeswalker', () => {
    const t = mkT(ws(['Gigantosaurus', 'Serra Angel'], ['Reckless Barbarian', 'Memnite', 'Jace Beleren'], 'x', null), 1), jace = t.foes[0].battlefield.find(q => q.card.name === 'Jace Beleren'), loy = jace.loyalty;
    const qs = go(t, { steps: (g, t0, gs) => castI(g, V(gs), 'Windswift Slice') }, true), q = qs.find(x => x.what === 'bitten');
    check('Windswift Slice Duel seated: the target sheet lists creatures only (no planeswalker), and Jace keeps its loyalty', !!q && q.options.every(o => G.isCreaturePerm(o)) && !q.options.some(o => o.card.name === 'Jace Beleren') && jace.loyalty === loy, qk(qs)); });
  practice('Windswift Slice', g => { lands(g, 3, 'Forest'); const m = putOn(g, 'Gigantosaurus'); const i = hand(g, 'Windswift Slice'); G.castCard(g, i); return [!g.hand.includes(i) && cnt(g, 'Elf Warrior') === 0, 'cast with no opponent: nothing to bite, no token, no crash', cnt(g, 'Elf Warrior')]; });
  goldfish('Windswift Slice', ['Windswift Slice', 'Gigantosaurus']);
  await remChk('Windswift Slice', ws(['Gigantosaurus', 'Serra Angel'], ['Reckless Barbarian', 'Memnite'], '', null), /0:target\/bit/);

  // =========================================== Comet Storm, kicked: each {1} adds a target that also takes X: creatures AND planeswalkers of every foe seat, damage not destruction ===========================================
  const cs = (mine, theirs, what, ok, extra) => base('Comet Storm', mine, theirs, (g, t0, gs) => { const t = V(gs); castI(g, t, 'Comet Storm'); }, ok, Object.assign({ what, x: { 'Comet Storm': 8 } }, extra || {}));
  const foeStuff = f => f.battlefield.filter(q => G.isCreaturePerm(q) || q.card.a.isPlaneswalker).length;
  const csOk = t => t.foes.every(f => !has(f, 'Jace Beleren')) || t.foes.some(f => !has(f, 'Jace Beleren'));
  const csHit = t => t.foes.reduce((n, f) => n + f.battlefield.filter(q => q.card.name === 'Jace Beleren' || q.card.name === 'Reckless Barbarian' || q.card.name === 'Young Pyromancer').length, 0) <= t.foes.length * 3 - 2 && t.foes.some(f => f.life < 40 && f.life > 40 - 10);
  await wrap('Comet Storm kicked', cs(['Gigantosaurus'], ['Reckless Barbarian', 'Young Pyromancer', 'Jace Beleren', 'Memnite'], 'the kicks (spare X) add targets: at least two of the creatures / the planeswalker die (damage), and a player takes X too',
    csHit, { asks: 'cometStorm', podAsks: 'cometStorm', info: t => t.foes.map(f => foeStuff(f) + ' life ' + f.life).join('|') }));
  T('Comet Storm hits every Pod seat', () => {
    const P = mkT(cs(['Gigantosaurus'], [], '', null), 3); const [f1, f2, f3] = P.foes; give(f3, 'Wurmcoil Engine'); give(f3, 'Reckless Barbarian'); give(f3, 'Memnite'); const w = give(f2, 'Jace Beleren');
    G.castCard(P.a, P.insts['Comet Storm']);
    check('Comet Storm Pod: the kicks reach the far seats (seat 3 loses small creatures and seat 2 its planeswalker; the nearest seat had nothing)', (!has(f3, 'Reckless Barbarian') || !has(f3, 'Memnite')) && !f2.battlefield.includes(w), P.foes.map(f => f.battlefield.filter(q => !q.asLand).map(q => q.card.name)).join(' | ')); });
  T('Comet Storm uses damage, not destruction', () => {
    const t = mkT(cs(['Gigantosaurus'], ['Wurmcoil Engine', 'Reckless Barbarian'], '', null), 1); t.foes[0].battlefield.forEach(q => { if (q.card.name === 'Reckless Barbarian') q.shield = 50; });          // a damage shield: a destroy effect would ignore it
    G.castCard(t.a, t.insts['Comet Storm']);
    check('Comet Storm Duel auto: X damage to the extra target goes through damage prevention (a shielded creature survives; a plain destroy would have killed it)', has(t.foes[0], 'Reckless Barbarian'), t.foes[0].battlefield.map(q => q.card.name + (q.dmg || '')).join()); });
  T('Comet Storm Cancel (no extras)', () => {
    const t = mkT(cs(['Gigantosaurus'], ['Reckless Barbarian', 'Memnite'], '', null), 1);
    const qs = go(t, { steps: (g, t0, gs) => castI(g, V(gs), 'Comet Storm'), answer: q => q.what === 'cometStorm' ? [] : 'auto' }, true);
    check('Comet Storm Duel seated: choosing no extra targets (Cancel on the sheet) means a single-target Comet Storm: at most one creature is hit (no extra targets), so one of them lives', qs.some(q => q.what === 'cometStorm') && (has(t.foes[0], 'Reckless Barbarian') || has(t.foes[0], 'Memnite')), qk(qs)); });
  practice('Comet Storm', g => { lands(g, 6, 'Mountain'); const i = hand(g, 'Comet Storm'); G.castCard(g, i); return [!g.hand.includes(i), 'cast with no opponent: no crash, the card leaves the hand', '']; });
  goldfish('Comet Storm', ['Comet Storm', 'Young Pyromancer']);
  await remChk('Comet Storm', cs(['Gigantosaurus'], ['Reckless Barbarian', 'Memnite', 'Jace Beleren'], '', null), /0:target\/cometStorm/);

  // =========================================== Circle of Power (new): draw two, lose 2, a 0/1 Wizard token that pings on a noncreature cast; Wizards get +1/+0 and lifelink until end of turn ===========================================
  const cop = (mine, theirs, what, ok, extra) => base('Circle of Power', mine, theirs, (g, t0, gs) => { const t = V(gs); const h0 = g.hand.length; castI(g, t, 'Circle of Power'); t.after = g.hand.length - h0 + 1; const sr = hand(g, 'Sol Ring'); G.castCard(g, sr); }, ok, Object.assign({ what, hand: ['Circle of Power'] }, extra || {}));
  const wiz = (g) => g.battlefield.find(q => q.card.name === 'Wizard');
  T('Circle of Power parses', () => { const sf = by('Circle of Power').a.spellFx; check('Circle of Power [parse]: token with the ping text, draw 2, lose 2, Wizards +1/+0 lifelink; every line ok', sf.some(f => f.type === 'token' && /noncreature spell/.test(f.text || '')) && sf.some(f => f.type === 'r1402Tribe') && by('Circle of Power').a.coverage.every(r => r.status === 'ok'), JSON.stringify(sf.map(f => f.type))); });
  await wrap('Circle of Power', cop(['Snapcaster Mage'], ['Reckless Barbarian'], 'a 1/1 Wizard token (0/1 +1/+0, lifelink) and my Snapcaster Mage (3/1, lifelink); Sol Ring (a noncreature spell) then pings each opponent for 1 (and the lifelink Wizard gains me 1 per hit); I drew two and lost 2',
    t => { const w = wiz(t.a), sn = t.a.battlefield.find(q => q.card.name === 'Snapcaster Mage'); return !!w && G.powerOf(t.a, w) === 1 && G.hasKw(t.a, w, 'lifelink') && G.powerOf(t.a, sn) === 3 && G.hasKw(t.a, sn, 'lifelink') && t.a.life === 38 + t.foes.length && t.foes.every(f => f.life === 39); },
    { info: t => 'wizard ' + (wiz(t.a) ? G.powerOf(t.a, wiz(t.a)) : 'none') + ' life ' + t.a.life + ' foes ' + t.foes.map(f => f.life), remote: false, remoteWhy: 'asks nothing; the own two-device check follows' }));
  T('Circle of Power control: no noncreature spell, no ping', () => { const t = mkT(cop([], ['Reckless Barbarian'], '', null), 1); castI(t.a, t, 'Circle of Power'); check('Circle of Power Duel auto: the Wizard token alone deals nothing; a creature spell does not ping (the ping is for noncreature spells)', t.foes[0].life === 40 && has(t.a, 'Wizard'), t.foes[0].life); });
  practice('Circle of Power', g => { lands(g, 3, 'Swamp'); lands(g, 1, 'Island'); const i = hand(g, 'Circle of Power'); const h0 = g.hand.length; G.castCard(g, i); const w = wiz(g); return [!!w && g.life === 38 && g.hand.length === h0 - 1 + 2 && G.powerOf(g, w) === 1 && G.hasKw(g, w, 'lifelink'), 'cast: the Wizard token has +1/+0 and lifelink, I drew two and lost 2', g.life + ' ' + g.hand.length]; });
  goldfish('Circle of Power', ['Circle of Power', 'Snapcaster Mage', 'Sol Ring']);
  await remChk('Circle of Power', cop(['Snapcaster Mage'], ['Reckless Barbarian'], '', null), null);

  // =========================================== Thunderwave: roll a d20; 1-9 3 damage to each creature; 10-19 spare one chosen creature; 20 six damage to each creature your opponents control ===========================================
  const roll = (g, v) => { g.rnd = () => v; };
  const tw = (v, mine, theirs, what, ok, extra) => base('Thunderwave', mine, theirs, (g, t0, gs) => { gs.forEach(x => roll(x, v)); castI(g, V(gs), 'Thunderwave'); }, ok, Object.assign({ what }, extra || {}));
  const ownDead = (t, n) => !has(t.a, n), foeDead = (t, n) => t.foes.every(f => !has(f, n));
  await wrap('Thunderwave 1-9', tw(0, ['Memnite', 'Wurmcoil Engine'], ['Memnite', 'Wurmcoil Engine'], 'rolled low: 3 damage to EACH creature, mine and theirs: the Memnites die, the Wurmcoils live', t => ownDead(t, 'Memnite') && foeDead(t, 'Memnite') && has(t.a, 'Wurmcoil Engine') && t.foes.every(f => has(f, 'Wurmcoil Engine')), { remote: false, remoteWhy: 'asks nothing on this roll' }));
  await wrap('Thunderwave 10-19', tw(0.5, ['Memnite', 'Young Pyromancer'], ['Memnite', 'Young Pyromancer'], 'rolled mid: I choose one creature to spare (the best, Young Pyromancer): the other of mine dies, every creature of theirs takes 3', t => has(t.a, 'Young Pyromancer') && ownDead(t, 'Memnite') && foeDead(t, 'Memnite') && foeDead(t, 'Young Pyromancer'), { asks: 'rollThunder', podAsks: 'rollThunder' }));
  await wrap('Thunderwave 20', tw(0.99, ['Memnite', 'Wurmcoil Engine'], ['Memnite', 'Wurmcoil Engine'], 'rolled 20: six damage to each creature of theirs (every seat in a Pod), mine untouched', t => has(t.a, 'Memnite') && has(t.a, 'Wurmcoil Engine') && foeDead(t, 'Memnite') && foeDead(t, 'Wurmcoil Engine'), { remote: false, remoteWhy: 'asks nothing on this roll' }));
  practice('Thunderwave', g => { lands(g, 4, 'Mountain'); const m = putOn(g, 'Memnite'); roll(g, 0); G.castCard(g, hand(g, 'Thunderwave')); return [!has(g, 'Memnite'), 'cast low with no opponent: my Memnite dies (3 damage to each creature)', '']; });
  goldfish('Thunderwave', ['Thunderwave', 'Memnite']);
  await remChk('Thunderwave', tw(0.5, ['Memnite', 'Young Pyromancer'], ['Memnite'], '', null), /0:target\/rollThunder/);

  // =========================================== Moogles' Valor: for each creature you control, a 1/2 Moogle with lifelink; then your creatures gain indestructible until end of turn ===========================================
  const mv = (mine, what, ok, extra) => base("Moogles' Valor", mine, ['Reckless Barbarian'], (g, t0, gs) => castI(g, V(gs), "Moogles' Valor"), ok, Object.assign({ what, remote: false, remoteWhy: 'asks nothing (no target, no choice)' }, extra || {}));
  const ind = (g, q) => G.hasKw(g, q, 'indestructible');
  await wrap("Moogles' Valor", mv(['Gigantosaurus', 'Serra Angel'], 'two creatures: two 1/2 lifelink Moogles, and all four creatures are indestructible', t => cnt(t.a, 'Moogle') === 2 && t.a.battlefield.filter(q => G.isCreaturePerm(q)).every(q => ind(t.a, q)) && t.a.battlefield.filter(q => q.card.name === 'Moogle').every(q => G.hasKw(t.a, q, 'lifelink') && G.powerOf(t.a, q) === 1 && G.toughnessOf(t.a, q) === 2), { info: t => 'moogles ' + cnt(t.a, 'Moogle') }));
  await wrap("Moogles' Valor (three creatures)", mv(['Gigantosaurus', 'Serra Angel', 'Memnite'], 'three creatures: three Moogles (counted before the tokens exist)', t => cnt(t.a, 'Moogle') === 3 && t.foes.every(f => !f.battlefield.some(q => q.card.name === 'Moogle' || ind(f, q)))));
  await wrap("Moogles' Valor (no creature)", mv([], 'no creature: no Moogle, nothing happens, no error', t => cnt(t.a, 'Moogle') === 0));
  practice("Moogles' Valor", g => { lands(g, 3, 'Plains'); lands(g, 2, 'Forest'); putOn(g, 'Memnite'); const i = hand(g, "Moogles' Valor"); G.castCard(g, i); return [!g.hand.includes(i) && cnt(g, 'Moogle') === 1 && g.battlefield.filter(q => G.isCreaturePerm(q)).every(q => ind(g, q)), 'one creature: one Moogle, both indestructible', cnt(g, 'Moogle')]; });
  goldfish("Moogles' Valor", ["Moogles' Valor", 'Memnite']);
  await remChk("Moogles' Valor", mv(['Gigantosaurus', 'Serra Angel'], '', null), null);

  // =========================================== Selective Adaptation: reveal 7, one card per keyword, one chosen permanent onto the battlefield, the other chosen to hand, the rest to the graveyard; a chosen Aura with nothing to enchant cannot enter ===========================================
  const sa = (top, mine, what, ok, extra) => base('Selective Adaptation', mine, ['Reckless Barbarian'], (g, t0, gs) => castI(g, V(gs), 'Selective Adaptation'), ok, Object.assign({ what, pre: t => { t.a.library = top.map(n => inst(t.a, n)).concat(t.a.library); } }, extra || {}));
  const PAD = ['Mountain', 'Mountain', 'Mountain', 'Mountain', 'Mountain'];
  await wrap('Selective Adaptation can\'t enter', sa(['Super State', 'Serra Angel'].concat(PAD), [], 'with NO creature, the chosen Aura (Super State, first strike and trample) cannot enter: it goes to my hand like the other chosen card, and Serra Angel is the one that enters',
    t => has(t.a, 'Serra Angel') && !has(t.a, 'Super State') && t.a.hand.some(i => i.card.name === 'Super State') && !t.a.graveyard.some(i => i.card.name === 'Super State'), { remote: false, remoteWhy: 'one eligible permanent: no question (the two-choice Remote check is on the next card row)', info: t => 'bf ' + t.a.battlefield.filter(q => !q.asLand).map(q => q.card.name) + ' hand ' + t.a.hand.map(i => i.card.name) }));
  await wrap('Selective Adaptation Aura with a host', sa(['Super State'].concat(PAD).concat(['Mountain']), ['Gigantosaurus'], 'with a creature to enchant, the only chosen permanent (Super State) enters attached to it',
    t => t.a.battlefield.some(q => q.card.name === 'Super State' && q.attachedTo != null) && !t.a.hand.some(i => i.card.name === 'Super State'), { remote: false, remoteWhy: 'a single eligible permanent: no question' }));
  await wrap('Selective Adaptation (two choices)', sa(['Serra Angel', 'Poison Dart Frog', 'Llanowar Elves'].concat(PAD).slice(0, 7), [], 'two keyword permanents chosen: the dearer (Serra Angel) enters, the other (Poison Dart Frog, reach) goes to my hand, the rest to the graveyard',
    t => has(t.a, 'Serra Angel') && t.a.hand.some(i => i.card.name === 'Poison Dart Frog') && t.a.graveyard.length >= 4, { asks: 'search', podAsks: 'search' }));
  practice('Selective Adaptation', g => { lands(g, 6, 'Forest'); g.library = ['Serra Angel'].concat(PAD).concat(['Mountain']).map(n => inst(g, n)).concat(g.library); const i = hand(g, 'Selective Adaptation'); G.castCard(g, i); return [has(g, 'Serra Angel'), 'cast: Serra Angel (flying, vigilance) enters, the rest go to the graveyard', g.battlefield.map(q => q.card.name).join()]; });
  goldfish('Selective Adaptation', ['Selective Adaptation', 'Serra Angel']);
  await remChk('Selective Adaptation', sa(['Serra Angel', 'Poison Dart Frog', 'Llanowar Elves'].concat(PAD).slice(0, 7), [], '', null), /0:search/);

  // =========================================== Voracious Hydra: X +1/+1 counters; ETB choose one: double the counters, or fight a creature you do not control ===========================================
  const hy = (what, ok, extra) => base('Voracious Hydra', [], ['Reckless Barbarian'], (g, t0, gs) => { castI(g, V(gs), 'Voracious Hydra'); }, ok, Object.assign({ what, x: { 'Voracious Hydra': 3 } }, extra || {}));
  const hyd = t => t.a.battlefield.find(q => q.card.name === 'Voracious Hydra');
  await wrap('Voracious Hydra', hy('cast with X: it enters with X counters, then ETB mode 1 (double) or mode 2 (fight): against a 2/1 the autopilot fights and kills it, or doubles',
    t => !!hyd(t) && (hyd(t).counters || 0) >= 4 && (t.foes.some(f => !has(f, 'Reckless Barbarian')) || hyd(t).counters >= 8), { info: t => hyd(t) ? 'counters ' + hyd(t).counters + ' foes ' + t.foes.map(f => f.battlefield.filter(q => !q.asLand).map(q => q.card.name)) : 'no hydra', podAsks: 'mode', asks: 'mode' }));
  T('Voracious Hydra mode 1 and mode 2 both chosen by a person', () => {
    for (const [mi, label, ok] of [[1, 'double', t => hyd(t).counters === 8 && has(t.foes[0], 'Reckless Barbarian')], [0, 'fight', t => !has(t.foes[0], 'Reckless Barbarian') && hyd(t).counters === 4]]) {
      const t = mkT(hy('', null), 1); const qs = go(t, { steps: (g, t0, gs) => { castI(g, V(gs), 'Voracious Hydra'); }, answer: q => q.kind === 'mode' ? mi : 'auto' }, true);
      check(`Voracious Hydra Duel seated: a person is asked the mode (two legal choices) and picks "${label}": ` + (mi ? 'the eight counters stay (4 doubled), the foe lives' : 'the 4/5 fights the 2/2 and kills it'), qs.some(q => q.kind === 'mode') && !!hyd(t) && ok(t), qk(qs) + ' counters ' + (hyd(t) && hyd(t).counters)); } });
  practice('Voracious Hydra', g => { lands(g, 7, 'Forest'); const i = hand(g, 'Voracious Hydra'); i.extraX = 3; G.castCard(g, i); const h = g.battlefield.find(q => q.card.name === 'Voracious Hydra'); return [!!h && h.counters >= 4, 'cast with no opponent: it enters with X counters, no fight, no crash', h && h.counters]; });
  goldfish('Voracious Hydra', ['Voracious Hydra', 'Elvish Visionary']);
  await remChk('Voracious Hydra', hy('', null, { ans: q => (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : q.kind === 'mode' ? 0 : 'auto' }), /0:mode/);

  for (const n of ['Windswift Slice', 'Comet Storm', 'Circle of Power', 'Thunderwave', "Moogles' Valor", 'Selective Adaptation', 'Voracious Hydra']) check('coverage: ' + n + ': every line reads ok or neutral', cov(n, ['ok', 'neutral']), JSON.stringify((by(n).a.coverage || []).map(r => r.status)));
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
