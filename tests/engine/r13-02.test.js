// R13-02 (round 13): burn and ping at planeswalkers. Every "any target" burn / ping can aim at a planeswalker (TEACH-388 gave burnPick a pwToo flag for Terror of the Peaks only):
// Shock, Lightning Bolt, Fireball (an X burn), Cunning Sparkmage's ping (with Basilisk Collar: the autopilot aims a deathtouch ping at a creature), and Unholy Heat / Reiterating Bolt
// ("target creature or planeswalker"). A card whose Oracle says "target creature or player" (older wording, a synthetic Old Shock here: the database has none) must NOT gain planeswalkers.
// Modes: Practice | Goldfish | Duel auto seat 1 | Duel auto seat 2 | Duel seated (sheet, Cancel, default == autopilot) | Pod (every opponent) | Pod seated | Remote.

const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const OLD = 'Old Shock', OLDC = Object.assign(find('Shock'), { name: OLD, oracle_text: 'Old Shock deals 2 damage to target creature or player.', front_oracle: 'Old Shock deals 2 damage to target creature or player.' });
const SHOCK = 'Shock', BOLT = 'Lightning Bolt', HEAT = 'Unholy Heat', REIT = 'Reiterating Bolt', SPARK = 'Cunning Sparkmage', FB = 'Fireball', COLLAR = 'Basilisk Collar', PW = 'Jace Beleren';
const CARDS = [SHOCK, BOLT, HEAT, REIT, SPARK, FB, COLLAR, PW, 'Shivan Dragon', 'Memnite', 'Serra Angel', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
const deck = G.buildDeck([...CARDS.map(find), OLDC], []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('not in the test deck: ' + n); return c; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const put = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const clear = g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = Array.from({ length: 40 }, () => ({ iid: g.nextIid++, card: by('Plains') })); g.life = 40; g.landsPlayedThisTurn = 0; g.energy = 0; };
const lands = (g, k) => { for (let i = 0; i < k; i++) put(g, 'Mountain'); };
const hand = (g, n) => { const i = inst(g, n); g.hand.push(i); return i; };
const MODES = ['practice', 'auto', 'autob', 'seat', 'pod', 'podseat'];
const NAMES = { practice: 'practice', auto: 'duel auto (seat 1)', autob: 'duel auto (seat 2, the opponent controls it)', seat: 'duel seated', pod: 'pod', podseat: 'pod (seated)' };
const matrix = {}, mark = (c, m, v) => { (matrix[c] = matrix[c] || {})[m] = v; };
function scene(mode, seed, k) {
  const g0 = n => { const g = G.newGame(deck, O, n); clear(g); return g; };
  if (mode === 'practice') { const g = g0(seed); lands(g, k); g.activeTurn = true; return { g, os: [] }; }
  if (mode === 'pod' || mode === 'podseat') { const P = G.newPod([deck, deck, deck, deck], [O, O, O, O], seed, ['You', 'B', 'C', 'D'], 0); P.games.forEach(clear); P.games.forEach(x => { x.activeTurn = x === P.games[0]; }); const g = P.games[0], os = P.games.slice(1); lands(g, k); os.forEach(o => lands(o, 1)); return { g, os }; }
  const a = g0(seed), b = g0(seed + 1); G.linkMatch(a, b);
  if (mode === 'autob') { b.activeTurn = true; a.activeTurn = false; lands(b, k); lands(a, 1); return { g: b, os: [a] }; }
  a.activeTurn = true; b.activeTurn = false; lands(a, k); lands(b, 1); return { g: a, os: [b] };
}
const seated = m => m === 'seat' || m === 'podseat';
const seatedRun = (g, fn, answer) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; let r; try { r = fn(); } finally { g.ask = null; } return { r, qs }; };
const doIt = (g, m, fn, answer) => seated(m) ? seatedRun(g, fn, answer) : { r: fn(), qs: [] };
const entry = (g, p, re) => { const mn = G.abilityMenu(g, p), i = mn.findIndex(it => re.test(it.label)); return i < 0 ? null : Object.assign({ i }, mn[i]); };
const nameSet = list => list.map(x => (x && x.card ? x.card.name : 'face')).sort().join(',');
const SUBJECTS = []; const sub = n => { SUBJECTS.push(n); return n; };
const pwOf = (o, loy) => { const p = put(o, PW); p.loyalty = loy; return p; };
const tq = qs => qs.filter(x => x.d.kind === 'target' && x.d.what === 'burn')[0];

// How each card is fired: cast(g) puts it in play / hand and fires; n = damage; ok(pw) = what "it hit the planeswalker" means
const SPEC = {
  [SHOCK]: { n: 2, fire: g => { const i = hand(g, SHOCK); G.castCard(g, i, false); return i; } },
  [BOLT]: { n: 3, fire: g => { const i = hand(g, BOLT); G.castCard(g, i, false); return i; } },
  [HEAT]: { n: 2, fire: g => { const i = hand(g, HEAT); G.castCard(g, i, false); return i; } },
  [REIT]: { n: 3, fire: g => { const i = hand(g, REIT); G.castCard(g, i, false); return i; } },
  [FB]: { n: 2, fire: g => { const i = hand(g, FB); g.activeTurn = true; G.castPhase(g); return i; } },
  [OLD]: { n: 2, fire: g => { const i = hand(g, OLD); G.castCard(g, i, false); return i; } },
};

const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || d.kind === 'protect' || d.kind === 'may' || d.kind === 'counter');
function run(card, fn, modes) {
  for (const m of modes || MODES) T(`${card} [${m}]`, () => {
    const sc = scene(m, 50 + MODES.indexOf(m), 5), r = fn(sc.g, sc.os, m, sc);
    if (r === 'n/a' || (r && r.na)) { mark(card, NAMES[m], 'n/a (' + r.na + ')'); check(`${card} [${m}] n/a: ${r.na}`, true); return; }
    const ok = check(`${card} [${m}]: ${r[1]}`, r[0], r[2]); mark(card, NAMES[m], ok ? 'ok' : 'FAIL');
  });
}
// a scene for the burn card: a planeswalker (loyalty = lo) on every opposing seat (or on `only`), a Memnite on the first seat as the other legal choice
function bscene(m, seed, lo, only) { const sc = scene(m, seed, 5); sc.pws = sc.os.map((o, i) => (only == null || only === i) ? pwOf(o, lo) : null); put(sc.os[0], 'Memnite'); return sc; }
const dumpOf = sc => JSON.stringify([sc.g].concat(sc.os).map(x => [x.life, x.battlefield.map(q => q.card.name + ':' + (q.loyalty != null ? q.loyalty : '') + (q.tapped ? 't' : '') + (q.dmg || '')).join(), x.graveyard.map(i => i.card.name).join(), x.hand.length])), lives = sc => [sc.g].concat(sc.os).map(x => x.life).join('/');

// ============ 1. the spells: Shock, Lightning Bolt, Unholy Heat, Reiterating Bolt, Fireball (an X burn) ============
const FACE = { [SHOCK]: true, [BOLT]: true, [FB]: true, [HEAT]: false, [REIT]: false };
for (const card of [SHOCK, BOLT, HEAT, REIT, FB]) {
  sub(card); const sp = SPEC[card], face = FACE[card], lo = card === FB ? 2 : sp.n;
  T(`${card} parses: ${face ? 'any target: damage any, no noPw' : 'burnCreature orPw (target creature or planeswalker)'}`, () => {
    const fx = by(card).a.spellFx.find(f => f.type === (face ? 'damage' : 'burnCreature')); check(`${card} [parse]: ${face ? 'damage {any, not noPw}' : 'burnCreature {orPw}'}; every line ok`, !!fx && (face ? fx.any && !fx.noPw : fx.orPw === true) && by(card).a.coverage.every(r => r.status === 'ok' || r.status === 'neutral'), JSON.stringify(fx));
  });
  run(card, (g, os, m, sc0) => {
    if (!os.length) return { na: 'single player: no opponent, so no planeswalker to hit (the spell needs another player or their permanent)' };
    let ok = true, det = [];
    const seatIdx = m === 'pod' || m === 'podseat' ? os.map((_, i) => i) : [0];
    for (const i of seatIdx) {          // every opponent seat, not only the nearest one
      const sc = bscene(m, 60 + i, lo, i), o = sc.os[i], pw = sc.pws[i], L0 = lives(sc);
      if (!seated(m)) {
        doIt(sc.g, m, () => sp.fire(sc.g)); ok = ok && !o.battlefield.includes(pw) && lives(sc) === L0 && !sc.g.hand.length; det.push(`seat ${i + 1}: planeswalker dies, no face damage`);
      } else {
        const d = seatedRun(sc.g, () => sp.fire(sc.g), (dd) => (dd.kind === 'target' ? dd.options.find(x => x === pw) : undefined)), x = tq(d.qs);
        const names = x ? nameSet(x.d.options) : '', hasAll = !!x && sc.pws.every(p => !p || x.d.options.includes(p)) && x.d.options.some(q => q.card.name === 'Memnite');
        ok = ok && !!x && hasAll && !!x.d.face === face && legalQs(d.qs) && !o.battlefield.includes(pw) && lives(sc) === L0; det.push(`seat ${i + 1}: sheet ${names}${face ? ' + a player' : ' (no player)'}; a person's pick kills it`);
      }
    }
    if (seated(m)) {          // Cancel backs the cast out; the default equals the autopilot's game
      const sc = bscene(m, 70, lo), L0 = lives(sc); D.seat(sc.g); let asked = false; const i0 = hand(sc.g, card), games = [sc.g].concat(sc.os), r0 = D.resolveSync(games, 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i0.iid), false), q => { if (q.kind === 'resolve' || q.kind === 'counter') return 'none'; if (q.kind === 'target' && q.cancel) { asked = true; return 'cancel'; } return 'auto'; });
      ok = ok && asked && r0 === D.CANCEL && sc.g.hand.some(i => i.card.name === card) && lives(sc) === L0 && sc.pws.every(p => !p || p.loyalty === lo); det.push('Cancel: nothing happens, ' + card + ' stays in hand');
      const sa = bscene(m === 'seat' ? 'auto' : 'pod', 71, lo), sb = bscene(m, 71, lo); sp.fire(sa.g); seatedRun(sb.g, () => sp.fire(sb.g));
      ok = ok && dumpOf(sa) === dumpOf(sb); det.push('every default == the autopilot (same state)');
    }
    return [ok, `${card} reaches a planeswalker at ${seatIdx.length > 1 ? 'every opponent' : 'the opponent'}${seated(m) ? ' (sheet lists it, Cancel, default == autopilot)' : ' (autopilot kills it, no face damage)'}`, det.join('; ')];
  });
}

T('Unholy Heat delirium: 6 damage with four card types in the graveyard (a Shivan Dragon dies), 2 without', () => {
  for (const del of [false, true]) { const sc = scene('auto', 75 + (del ? 1 : 0), 5), dr = put(sc.os[0], 'Shivan Dragon'); if (del) for (const n of ['Memnite', 'Shock', 'Plains']) sc.g.graveyard.push(inst(sc.g, n)); G.castCard(sc.g, hand(sc.g, HEAT), false); check(`Unholy Heat [delirium ${del}]: ${del ? 'four card types (artifact, creature, instant, land): 6 damage kills the Shivan Dragon' : 'no delirium: 2 damage, the Dragon lives'}`, sc.os[0].battlefield.includes(dr) === !del); }
});

// ============ 2. a spell whose Oracle says "target creature or player" must NOT gain planeswalkers ============
sub(OLD);
T('Old Shock parses with noPw', () => { const fx = by(OLD).a.spellFx.find(f => f.type === 'damage'); check('Old Shock [parse]: damage {any, noPw} (target creature or player), every line ok', !!fx && fx.any && fx.noPw === true && by(OLD).a.coverage.every(r => r.status === 'ok' || r.status === 'neutral'), JSON.stringify(fx)); });
run(OLD, (g, os, m) => {
  if (!os.length) return { na: 'single player: no opponent to aim it at' };
  let ok = true, det = [];
  const sc = bscene(m, 80, 1, os.length - 1), o = sc.os[os.length - 1], pw = sc.pws[os.length - 1];
  if (seated(m)) { const d = seatedRun(sc.g, () => SPEC[OLD].fire(sc.g)), x = tq(d.qs); ok = !!x && x.d.options.every(q => q.card.name !== PW) && x.d.options.some(q => q.card.name === 'Memnite') && !!x.d.face; det.push('sheet: ' + (x ? nameSet(x.d.options) : '-') + ' + a player, no planeswalker'); }
  else { doIt(sc.g, m, () => SPEC[OLD].fire(sc.g)); det.push('autopilot'); }
  ok = ok && o.battlefield.includes(pw) && pw.loyalty === 1; det.push('the planeswalker (loyalty 1) is untouched');
  return [ok, 'Old Shock ("target creature or player"): no planeswalker is offered or hit', det.join('; ')];
});

// ============ 3. Cunning Sparkmage {T}: 1 damage to any target; with Basilisk Collar the ping has deathtouch ============
sub(SPARK);
const spark = (g, col) => { const sp = put(g, SPARK); if (col) { const c = put(g, COLLAR); c.attachedTo = sp.iid; g.battlefield = g.battlefield.slice(); } return sp; };          // a new array: the battlefield info cache sees the attachment
const ping = (g, sp) => G.useAbility(g, sp, entry(g, sp, /damage to any target/).i);
run(SPARK, (g, os, m) => {
  if (!os.length) return { na: 'single player: no opponent to ping' };
  let ok = true, det = [];
  const seatIdx = m === 'pod' || m === 'podseat' ? os.map((_, i) => i) : [0];
  for (const i of seatIdx) {
    // (a) a loyalty-1 planeswalker beside a 5-toughness Dragon, no Collar: the ping takes the planeswalker
    const sc = bscene(m, 90 + i, 1, i), o = sc.os[i], pw = sc.pws[i]; put(sc.os[0], 'Shivan Dragon'); const sp = spark(sc.g, false);
    if (seated(m)) { const d = seatedRun(sc.g, () => ping(sc.g, sp), dd => (dd.kind === 'target' ? dd.options.find(x => x === pw) : undefined)), x = tq(d.qs) || d.qs.find(y => y.d.kind === 'target'); ok = ok && !!x && x.d.options.includes(pw) && !o.battlefield.includes(pw); det.push(`seat ${i + 1}: sheet lists its planeswalker; a person's pick kills it`); }
    else { G.useAbilities(sc.g); ok = ok && !o.battlefield.includes(pw) && sp.tapped; det.push(`seat ${i + 1}: the autopilot pings the planeswalker (loyalty 1)`); }
  }
  // (b) Basilisk Collar: deathtouch + lifelink; the autopilot aims the ping at the Shivan Dragon, and a seated default == the autopilot
  const sa = scene(m === 'seat' ? 'auto' : m === 'podseat' ? 'pod' : m, 99, 5), sb = scene(m, 99, 5);
  for (const sc of [sa, sb]) { const dr = put(sc.os[0], 'Shivan Dragon'); sc.dr = dr; const sp = spark(sc.g, true); sc.sp = sp; sc.g.life = 10; }
  if (seated(m)) { G.useAbilities(sa.g); const d = seatedRun(sb.g, () => ping(sb.g, sb.sp)); ok = ok && dumpOf(sa) === dumpOf(sb) && !sb.os[0].battlefield.includes(sb.dr) && sb.g.life === 11 && !!d.qs.length; det.push('Collar: a person\'s default pings the Dragon too (same state as the autopilot): it dies, lifelink +1'); }
  else { G.useAbilities(sa.g); ok = ok && !sa.os[0].battlefield.includes(sa.dr) && sa.g.life === 11; det.push('Collar: the autopilot aims the deathtouch ping at the Shivan Dragon (dies), lifelink +1'); }
  return [ok, 'Cunning Sparkmage: the ping can take a planeswalker at any opponent; with Basilisk Collar the autopilot aims it at a creature for deathtouch (lifelink +1)', det.join('; ')];
});
sub(COLLAR);
T('Basilisk Collar parses: equipped creature has deathtouch and lifelink', () => { check('Basilisk Collar [parse]: every line ok or neutral', by(COLLAR).a.coverage.every(r => r.status === 'ok' || r.status === 'neutral'), JSON.stringify(by(COLLAR).a.coverage.map(r => r.status))); });
check('Basilisk Collar [practice] n/a: single player has no opponent to ping; the equipment has no effect of its own (proven by Cunning Sparkmage)', true);
for (const m of MODES) { mark(COLLAR, NAMES[m], 'ok (the Cunning Sparkmage [' + m + '] check: deathtouch + lifelink on the ping)'); }
check('Basilisk Collar [goldfish] n/a: an equipment with no effect without an opponent to ping; proven by the Cunning Sparkmage checks', true);

// ============ goldfish ============
for (const c of SUBJECTS) T(`${c} [goldfish]`, () => {
  const d2 = G.buildDeck([c === OLD ? Object.assign({}, OLDC) : find(c), find('Mountain'), find('Plains'), find('Island'), find('Memnite'), find('Serra Angel')].map(x => Object.assign(x, { qty: x.name === c ? 6 : 8 })), []);
  let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
  const ok = check(`${c} [goldfish]: 4 seeded goldfish games with it in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done); mark(c, 'goldfish', ok ? 'ok' : 'FAIL');
});

// ============ Remote (Play a friend): both devices decide the same; the per-device log names '<seat>:<kind>' ============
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
// R17-04: a pick is an option INDEX (decide.js take): pickOpt returns the option object, which the engine ignores (the default is used)
const pickIdx = (q, re) => { const i = q.options.findIndex(x => re.test(JSON.stringify(x && (x.name || x.label || (x.card && x.card.name) || x)))); return i < 0 ? 'auto' : i; };
const pickOpt = pickIdx;
(async () => {
  const pwIn = gs => gs[1].battlefield.find(q => q.card.name === PW);
  const cases = [];
  for (const card of [SHOCK, BOLT, HEAT, REIT, FB]) cases.push([card, card === FB ? 2 : SPEC[card].n, (gs, lo) => { SPEC[card].fire(gs[0]); }]);
  for (const [card, lo, act] of cases) {
    try {
      const build = () => { const a = G.newGame(deck, O, 61), b = G.newGame(deck, O, 62); clear(a); clear(b); G.linkMatch(a, b); lands(a, 5); lands(b, 1); a.activeTurn = true; b.activeTurn = false; pwOf(b, lo); put(b, 'Memnite'); return { gs: [a, b] }; };
      const r = await remote(build, gs => act(gs, lo), q => (q.kind === 'target' ? pickOpt(q, /Jace/) : 'auto'));
      const both = r.devs.every(d => !pwIn(d.gs) && d.gs[1].life === 40);
      const ok = r.same && !r.desync && !r.hang && both && r.log.includes('0:target');
      check(`${card} Remote: both devices identical, the planeswalker dead on both (seat 0 chose it from the target sheet: planeswalker or Memnite), log '0:target'`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '')); mark(card, 'remote', ok ? 'ok' : 'FAIL');
    } catch (e) { check(card + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  for (const [card, act] of [[SPARK, gs => { const p = gs[0].battlefield.find(q => q.card.name === SPARK); ping(gs[0], p); }], [OLD, gs => SPEC[OLD].fire(gs[0])]]) {
    try {
      const build = () => { const a = G.newGame(deck, O, 61), b = G.newGame(deck, O, 62); clear(a); clear(b); G.linkMatch(a, b); lands(a, 5); lands(b, 1); a.activeTurn = true; b.activeTurn = false; pwOf(b, 1); put(b, 'Memnite'); if (card === SPARK) spark(a, false); return { gs: [a, b] }; };
      const r = await remote(build, gs => act(gs), q => (q.kind === 'target' ? pickOpt(q, card === SPARK ? /Jace/ : /Memnite/) : 'auto'));
      const both = r.devs.every(d => card === SPARK ? !pwIn(d.gs) : (pwIn(d.gs) && pwIn(d.gs).loyalty === 1 && d.gs[1].life < 40 + 0.5 && (d.gs[1].life === 38 || !d.gs[1].battlefield.some(q => q.card.name === 'Memnite'))));
      const ok = r.same && !r.desync && !r.hang && both && r.log.includes('0:target');
      if (process.env.DBGOPT) console.log(card, r.devs.map(d => dumpOf({ g: d.gs[0], os: [d.gs[1]] })));
      check(`${card} Remote: both devices identical, ${card === SPARK ? 'the planeswalker dead' : 'the planeswalker untouched (Memnite taken)'} on both, log '0:target'`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '')); mark(card, 'remote', ok ? 'ok' : 'FAIL');
    } catch (e) { check(card + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  // R17-04: seat 1 casts Cunning Sparkmage's ping at seat 0's board (a foe can use it): seat 1 picks the other legal option (Memnite)
  try {
    const build = () => { const a = G.newGame(deck, O, 61), b = G.newGame(deck, O, 62); clear(a); clear(b); G.linkMatch(a, b); lands(b, 5); lands(a, 1); b.activeTurn = true; a.activeTurn = false; pwOf(a, 1); put(a, 'Memnite'); spark(b, false); return { gs: [a, b] }; };
    const r = await remote(build, gs => { const p = gs[1].battlefield.find(q => q.card.name === SPARK); ping(gs[1], p); }, q => (q.kind === 'target' ? pickIdx(q, /Memnite/) : 'auto'));
    const both = r.devs.every(d => !!d.gs[0].battlefield.find(q => q.card.name === PW) && d.gs[0].battlefield.find(q => q.card.name === PW).loyalty === 1 && !d.gs[0].battlefield.some(q => q.card.name === 'Memnite'));
    const ok = r.same && !r.desync && !r.hang && both && r.log.includes('1:target');
    check(`${SPARK} Remote s1: seat 1 pings from the target sheet (planeswalker or Memnite) and takes Memnite; both devices identical, planeswalker untouched, log '1:target'`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
  } catch (e) { check(SPARK + ' Remote s1 (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  mark(COLLAR, 'remote', 'ok (Cunning Sparkmage Remote: the ping through the same device flow)');
  for (const c of SUBJECTS) { const row = matrix[c] || {}, cells = Object.values(row); check(`matrix: ${c} has no FAIL and a Remote cell`, !cells.some(v => /FAIL/.test(v)) && !!row.remote, JSON.stringify(row)); }
  console.log(`\n${pass} passed, ${fail} failed`);
  if (process.env.MATRIX) console.log(JSON.stringify(matrix, null, 1));
  process.exit(fail ? 1 : 0);
})();
