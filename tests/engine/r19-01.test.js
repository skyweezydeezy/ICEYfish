// r19-01: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/r19-01.test.js
const X = require('./ct51-lib.js')(["Set Phasers to . . .", "Shuttle Crew", "Saavik, Stoic Student", "Common Goal", "Crystalline Entity", "Plasma Cascade", "Dr. Leonard \"Bones\" McCoy", "Phlox, Unorthodox Doctor"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
const nm = (g, n) => g.battlefield.find(p => p.card.name === n), dmg = p => (p ? p.dmg || 0 : 0), gone = (os, n) => os.filter(o => !nm(o, n)).length;          // R19-01 helpers
// the caster g gets lands and an Elves; the opponent o two creatures (two legal targets); the card's SPEC.board adds more
const board = (g, o, card) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); if (card && SPEC[card] && SPEC[card].board) SPEC[card].board(g, o); g.activeTurn = true; };
const podBoard = (gs, card) => { gs.forEach((x, i) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(x, 2, b)); x.activeTurn = i === 0; }); putOn(gs[0], 'Llanowar Elves'); for (const o of gs.slice(1)) { putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); if (SPEC[card] && SPEC[card].board) SPEC[card].board(gs[0], o); } };          // R19-01: the caster (seat 0) has Elves; EVERY opponent has an Angel and a Wurmcoil Engine
const mkRemote = (card, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; board(gs[s], gs[1 - s], card); gs[1 - s].activeTurn = false; return { gs }; };          // (cast() puts its own copy in hand: a second one here would sit in hand and skew every hand count)
const REMOTE = [];
// Remote (Play a friend): the decide() sheets of a seated seat reach its device; both devices end the same, and the per-device log names '<seat>:<kind>'
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const shown = { 0: [], 1: [] }, wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async qq => {
    if (k === 0) log.push(qq.seat + ':' + qq.kind);
    if (qq.seat === k) shown[k].push({ kind: qq.kind, names: (qq.options || []).map(o => String(o && o.card ? o.card.name : o && o.name || o)) });          // only the asking device presents the sheet
    if (qq.seat === k) { const pick = answer(qq); give(qq.seat, { sig: qq.sig, pick }); return pick; }
    const a = await take(qq.seat); if (a.sig !== qq.sig) { out.desync = out.desync || qq.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, shown, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}

// ---- Set Phasers to . . .: probe kinds [mode, target], first mode with 0 options, cast-time true; type Instant
{
  const C = "Set Phasers to . . .", Slgpu8e = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    pre: g => { putOn(g, 'Llanowar Elves'); },
    board: (g, o) => { nm(o, 'Serra Angel').attacking = true; nm(o, 'Wurmcoil Engine').attacking = true; },
    expect: (g, os, mode) => {          // Kill mode: 3 damage to the opponents' attacking Serra Angel (no kill: toughness 4); Stun mode: tapped + a stun counter. Practice has no opponent: Stun on your own creature, Kill has no attacker
      if (!X.inGy(g, C)) return false;
      if (mode === 'practice') { const e = nm(g, 'Llanowar Elves'); return !!e && e.tapped && e.stun === 1; }
      const hit = os.reduce((t, o) => t + (dmg(nm(o, 'Serra Angel')) === 3 ? 1 : 0) + (dmg(nm(o, 'Wurmcoil Engine')) === 3 ? 1 : 0), 0), st = os.reduce((t, o) => t + o.battlefield.filter(q => q.stun > 0 && q.tapped).length, 0);
      if (mode === 'remote') return (hit === 1 && st === 0) || (hit === 0 && st === 1);          // seat 0 and seat 1 pick different modes
      return hit === 1 && st === 0;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].pre) SPEC[C].pre(g); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Slgpu8e.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Slgpu8e.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Slgpu8e.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const SEQ0 = ["target"];
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 0 && qq.cancel && qq.kind === "target") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel: the target pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); podBoard(gs, C); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Slgpu8e.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); podBoard(gs, C); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["target"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Slgpu8e.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Shuttle Crew: probe kinds [none]; type Creature — Human Officer
{
  const C = "Shuttle Crew", Sslfp67 = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    pre: g => { putOn(g, 'Llanowar Elves'); },
    board: (g, o) => { nm(o, 'Serra Angel').tapped = true; nm(o, 'Wurmcoil Engine').tapped = true; },
    expect: (g, os, mode) => {          // 4 damage to a tapped creature an opponent controls: the autopilot kills the Angel (toughness 4); a person may pick the Wurmcoil Engine (damaged 4, survives)
      if (!nm(g, C)) return false;
      if (mode === 'practice') return dmg(nm(g, 'Llanowar Elves')) === 0 && !g.graveyard.some(i => i.card.name === 'Llanowar Elves');          // no opponent, no target: nothing of yours is hit
      const k = gone(os, 'Serra Angel'), w = os.filter(o => dmg(nm(o, 'Wurmcoil Engine')) === 4).length;
      return k + w === 1 && (mode === 'remote' || k === 1);
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].pre) SPEC[C].pre(g); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sslfp67.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sslfp67.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sslfp67.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the target is picked as the ETB trigger goes on the stack, after the creature spell has resolved: a triggered ability is not a cast, so the engine offers no Cancel (the sheet was observed: target, cancel=false); the pick is made then, not at resolution');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); podBoard(gs, C); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sslfp67.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); podBoard(gs, C); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["target"];          // the question kinds a seat is asked: the target of the enters trigger, picked as the trigger goes on the stack
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sslfp67.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Saavik, Stoic Student: probe kinds [none]; type Legendary Creature — Vulcan Advisor
{
  const C = "Saavik, Stoic Student", S3gi8f1 = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    pre: g => { putOn(g, 'Llanowar Elves'); },
    board: (g, o) => { nm(o, 'Serra Angel').attacking = true; nm(o, 'Wurmcoil Engine').attacking = true; },
    expect: (g, os, mode) => {          // X = creature types among your non-Borg creatures: Saavik (Vulcan Advisor) + Llanowar Elves (Elf Druid) = 4: the attacking Angel dies, or the Wurmcoil Engine is dealt 4
      if (!nm(g, C)) return false;
      if (mode === 'practice') return dmg(nm(g, 'Llanowar Elves')) === 0 && !!nm(g, 'Llanowar Elves');
      const k = gone(os, 'Serra Angel'), w = os.filter(o => dmg(nm(o, 'Wurmcoil Engine')) === 4).length;
      return k + w === 1 && (mode === 'remote' || k === 1);
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].pre) SPEC[C].pre(g); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S3gi8f1.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S3gi8f1.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S3gi8f1.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the target is picked as the ETB trigger goes on the stack, after the creature spell has resolved: a triggered ability is not a cast, so the engine offers no Cancel (the sheet was observed: target, cancel=false); the pick is made then, not at resolution');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); podBoard(gs, C); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S3gi8f1.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); podBoard(gs, C); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["target"];          // the question kinds a seat is asked: the target of the enters trigger, picked as the trigger goes on the stack
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => S3gi8f1.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Common Goal: probe kinds [target], steps target > target, first target with 2 options, cast-time true; type Sorcery
{
  const C = "Common Goal", S9pkx4x = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    pre: g => { putOn(g, 'Llanowar Elves'); putOn(g, 'Serra Angel'); },
    board: (g, o) => { if (!nm(g, 'Serra Angel')) putOn(g, 'Serra Angel'); },
    expect: (g, os, mode) => {          // your Serra Angel (4) and Llanowar Elves (1) each deal damage equal to their power to ONE creature an opponent controls: 5 kills the Angel (4) or leaves the Wurmcoil Engine (6) with 5
      if (!X.inGy(g, C)) return false;
      const mine = g.battlefield.filter(q => X.isC(q)).every(q => dmg(q) === 0);          // never your own creatures
      if (mode === 'practice') return mine;
      const k = gone(os, 'Serra Angel'), w = os.filter(o => dmg(nm(o, 'Wurmcoil Engine')) === 5).length;
      if (mode === 'remote') { const a = os.reduce((t, o) => t + (nm(o, 'Serra Angel') ? dmg(nm(o, 'Serra Angel')) : 4), 0), b = os.reduce((t, o) => t + dmg(nm(o, 'Wurmcoil Engine')), 0); return mine && (a > 0) !== (b > 0) && [1, 4, 5].includes(a + b); }          // a person may pick only one of the two sources (1, 4 or 5 damage) and either creature
      return mine && k + w === 1 && k === 1;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].pre) SPEC[C].pre(g); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S9pkx4x.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S9pkx4x.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S9pkx4x.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] sequence: the questions arrive in the order target > target`, qs.map(x => x.d.kind).filter(k => !['priority', 'pay', 'resolve'].includes(k)).join('>') === "target>target", qs.map(x => x.d.kind).join('>'));
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const SEQ0 = ["target","target"];
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 0 && qq.cancel && qq.kind === "target") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 1: the target pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 1 && qq.cancel && qq.kind === "target") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 2: the target pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); podBoard(gs, C); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S9pkx4x.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); podBoard(gs, C); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["target","target"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 1 (target): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => S9pkx4x.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s} step 1 target]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 1 target] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 2 (target): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 1 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => S9pkx4x.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s} step 2 target]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 2 target] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Crystalline Entity: probe kinds [none]; type Artifact Creature — Elemental
{
  const C = "Crystalline Entity", Sio1gps = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    pre: g => { putOn(g, 'Llanowar Elves'); },
    board: null,
    expect: (g, os, mode) => {          // cast: destroy all nonartifact creatures (your Elves, their Angel); artifact creatures (Wurmcoil Engine) and the Entity stay
      if (!nm(g, C) || nm(g, 'Llanowar Elves')) return false;
      return os.every(o => !nm(o, 'Serra Angel') && !!nm(o, 'Wurmcoil Engine'));
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].pre) SPEC[C].pre(g); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sio1gps.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sio1gps.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sio1gps.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'Crystalline Entity has no target and no choice: it is cast for {8} (only the pay sheet, which Cancel backs out of) and its enters trigger destroys every nonartifact creature');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); podBoard(gs, C); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sio1gps.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); podBoard(gs, C); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the probe found no question for this card (no seat is asked anything: state only). TODO confirm: a remote duel plays the same cast on both devices.");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Plasma Cascade: probe kinds [target], steps target > discard, hidden discard, first target with 2 options, cast-time true; type Instant
{
  const C = "Plasma Cascade", Sb68rz1 = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    pre: g => { g.hand.push(X.inst(g, 'Memnite')); g.library.unshift(X.inst(g, 'Sol Ring')); },
    board: (g, o) => { g.hand.push(X.inst(g, 'Memnite')); g.library.unshift(X.inst(g, 'Sol Ring')); },
    expect: (g, os, mode) => {          // 3 damage to any target (an opponent's face or a creature), then you may discard a card and, only if you do, draw one
      if (!X.inGy(g, C)) return false;
      const hitFace = os.some(o => o.life === 37 || o.life === (o.opts && o.opts.life ? o.opts.life - 3 : -1)), hitCreature = os.some(o => o.battlefield.some(q => dmg(q) === 3));
      const disc = X.inGy(g, 'Memnite'), drew = g.hand.some(i => i.card.name === 'Sol Ring');
      const dealt = mode === 'practice' ? true : hitFace || hitCreature || os.some(o => o.life < 40);
      return dealt && disc === drew;          // a discard is always paired with a draw (and a draw never happens without the discard)
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].pre) SPEC[C].pre(g); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sb68rz1.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sb68rz1.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sb68rz1.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] sequence: the questions arrive in the order target > discard`, qs.map(x => x.d.kind).filter(k => !['priority', 'pay', 'resolve'].includes(k)).join('>') === "target>discard", qs.map(x => x.d.kind).join('>'));
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const SEQ0 = ["target","discard"];
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 0 && qq.cancel && qq.kind === "target") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 1: the target pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); podBoard(gs, C); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sb68rz1.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); podBoard(gs, C); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["target","discard"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 1 (target): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sb68rz1.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s} step 1 target]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 1 target] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 2 (discard): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 1 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sb68rz1.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':discard');
      check(`${C} [Remote s${s} step 2 discard]: a question reaches seat ${s} (${s}:discard), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 2 discard] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // hidden information (discard): only the asking device presents the sheet
    try {
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => (qq.kind === "discard" ? 0 : 'auto'));
      const mine = r.shown[s].filter(x => x.kind === "discard"), other = r.shown[1 - s].filter(x => x.kind === "discard");
      check(`${C} [Remote hidden s${s}] discard: the asking device shows the sheet with ${mine.length ? mine[0].names.length : 0} card names, the other device shows none (${s}:discard)`, r.same && !r.desync && !r.hang && mine.length > 0 && mine[0].names.length > 0 && other.length === 0 && r.log.includes(s + ':discard'), r.log.join(' ') + ' | sheet ' + mine.map(x => x.names.join(',')).join(';').slice(0, 80) + ' | other device ' + other.length);
    } catch (e) { check(`${C} [Remote hidden s${s}] discard (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Dr. Leonard "Bones" McCoy: probe kinds [mode], first mode with 0 options, cast-time false; type Legendary Creature — Human Doctor
{
  const C = "Dr. Leonard \"Bones\" McCoy", Shkpaao = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    pre: g => { g.graveyard.push(X.inst(g, 'Phlox, Unorthodox Doctor'), X.inst(g, 'Memnite'), X.inst(g, 'Sol Ring')); },
    board: (g, o) => { g.graveyard.push(X.inst(g, 'Phlox, Unorthodox Doctor'), X.inst(g, 'Memnite'), X.inst(g, 'Sol Ring')); },
    expect: (g, os, mode) => {          // mode 1: a non-Doctor permanent card (Memnite or Sol Ring) goes to your hand; Phlox (a Doctor) stays
      if (!nm(g, 'Dr. Leonard \"Bones\" McCoy')) return false;
      const m = g.hand.some(i => i.card.name === 'Memnite'), r = g.hand.some(i => i.card.name === 'Sol Ring');
      return m !== r && g.graveyard.some(i => i.card.name === 'Phlox, Unorthodox Doctor') && !g.hand.some(i => i.card.name === 'Phlox, Unorthodox Doctor');
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].pre) SPEC[C].pre(g); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Shkpaao.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Shkpaao.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Shkpaao.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'KNOWN ISSUE (R19-03 owns modal abilities): the enters trigger is not a cast, so there is no Cancel; its target (the graveyard card) is picked as the ability resolves, not as it goes on the stack, until modal abilities lock their modes and targets');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); podBoard(gs, C); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Shkpaao.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); podBoard(gs, C); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["target"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Shkpaao.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ==== R19-01 wargame checks: the edge cases of each card (labelled with the matrix mode they extend) ====
{
  const tg = (g, f) => { const o = g.opp; f(o); };
  { const C = "Set Phasers to . . .";
    T(`${C} extra`, () => {
      { const s = duel(); board(s.a, s.b, C); nm(s.b, 'Serra Angel').attacking = false; nm(s.b, 'Wurmcoil Engine').attacking = false; cast(s.a, C);
        check(`${C} [Duel auto a]: no attacking creature: the Kill mode cannot be chosen (700.2a), the autopilot takes Stun (a creature tapped with a stun counter, nothing damaged)`, X.inGy(s.a, C) && s.b.battlefield.filter(q => q.stun > 0 && q.tapped).length === 1 && dmg(nm(s.b, 'Serra Angel')) === 0 && dmg(nm(s.b, 'Wurmcoil Engine')) === 0); }
      { const s = duel(); board(s.a, s.b, C); nm(s.b, 'Serra Angel').attacking = false; nm(s.b, 'Wurmcoil Engine').attacking = false; let modes = null; X.seated(s.a, (d, q) => { if (d.kind === 'mode' && !modes) modes = (d.options || []).length; }, () => cast(s.a, C));
        check(`${C} [Duel seated]: outside combat the person is offered one mode (Stun): the Kill mode has no attacking creature to target`, modes === 1, 'modes ' + modes); }
      { const gs = pod(); podBoard(gs, C); gs.slice(1).forEach(o => { nm(o, 'Serra Angel').attacking = false; nm(o, 'Wurmcoil Engine').attacking = false; }); nm(gs[2], 'Serra Angel').attacking = true; cast(gs[0], C);
        check(`${C} [Pod]: only the FARTHEST opponent (seat 2) has an attacker: it is the one hit for 3, the nearest and the last seat are untouched`, dmg(nm(gs[2], 'Serra Angel')) === 3 && dmg(nm(gs[1], 'Serra Angel')) === 0 && dmg(nm(gs[3], 'Serra Angel')) === 0 && gs.every(x => dmg(nm(x, 'Wurmcoil Engine')) === 0)); }
    });
  }
  { const C = "Shuttle Crew";
    T(`${C} extra`, () => {
      { const s = duel(); board(s.a, s.b, C); nm(s.b, 'Serra Angel').tapped = false; nm(s.b, 'Wurmcoil Engine').tapped = false; cast(s.a, C);
        check(`${C} [Duel auto a]: no tapped creature an opponent controls: no target, nothing is hit (your own tapped creature is not a legal target either)`, !!nm(s.a, C) && !!nm(s.b, 'Serra Angel') && dmg(nm(s.b, 'Serra Angel')) === 0 && dmg(nm(s.b, 'Wurmcoil Engine')) === 0); }
      { const s = duel(); board(s.a, s.b, C); nm(s.a, 'Llanowar Elves').tapped = true; let names = null; X.seated(s.a, (d, q) => { if (d.kind === 'target' && !names) names = (d.options || []).map(o => o.card.name); }, () => cast(s.a, C));
        check(`${C} [Duel seated]: the target sheet lists only the opponent's tapped creatures (Serra Angel, Wurmcoil Engine), never your own tapped Llanowar Elves`, !!names && names.length === 2 && !names.includes('Llanowar Elves'), String(names)); }
      { const gs = pod(); podBoard(gs, C); gs.slice(1).forEach(o => { nm(o, 'Serra Angel').tapped = false; nm(o, 'Wurmcoil Engine').tapped = false; }); nm(gs[3], 'Serra Angel').tapped = true; cast(gs[0], C);
        check(`${C} [Pod]: only the LAST opponent (seat 3) has a tapped creature: its Angel takes 4 and dies, the other seats are untouched`, !nm(gs[3], 'Serra Angel') && !!nm(gs[1], 'Serra Angel') && !!nm(gs[2], 'Serra Angel')); }
    });
  }
  { const C = "Saavik, Stoic Student";
    T(`${C} extra`, () => {
      { const s = duel(); board(s.a, s.b, C); putOn(s.a, 'Memnite'); nm(s.b, 'Serra Angel').attacking = false; nm(s.b, 'Wurmcoil Engine').attacking = false; nm(s.b, 'Wurmcoil Engine').blocking = nm(s.a, 'Llanowar Elves'); cast(s.a, C);
        check(`${C} [Duel auto a]: a BLOCKING creature is a legal target; X = Vulcan, Advisor, Elf, Druid, Construct = 5 creature types: the blocking Wurmcoil Engine is dealt 5`, dmg(nm(s.b, 'Wurmcoil Engine')) === 5 && dmg(nm(s.b, 'Serra Angel')) === 0); }
      { const s = duel(); board(s.a, s.b, C); nm(s.b, 'Serra Angel').attacking = false; nm(s.b, 'Wurmcoil Engine').attacking = false; cast(s.a, C);
        check(`${C} [Duel auto b]: no attacking or blocking creature: nothing is hit, Saavik stays`, !!nm(s.a, C) && dmg(nm(s.b, 'Serra Angel')) === 0 && dmg(nm(s.b, 'Wurmcoil Engine')) === 0); }
      { const gs = pod(); podBoard(gs, C); gs.slice(1).forEach(o => { nm(o, 'Serra Angel').attacking = false; nm(o, 'Wurmcoil Engine').attacking = false; }); nm(gs[2], 'Serra Angel').attacking = true; cast(gs[0], C);
        check(`${C} [Pod]: only the farthest opponent (seat 2) has an attacker: its Angel is dealt 4 and dies, the other seats are untouched`, !nm(gs[2], 'Serra Angel') && !!nm(gs[1], 'Serra Angel') && !!nm(gs[3], 'Serra Angel')); }
    });
  }
  { const C = "Common Goal";
    T(`${C} extra`, () => {
      { const s = duel(); board(s.a, s.b, C); let removed = false; X.seated(s.a, (d, q) => { if (d.kind === 'resolve' && !removed) { removed = true; const a = nm(s.b, 'Serra Angel'); if (a) s.b.battlefield.splice(s.b.battlefield.indexOf(a), 1); } }, () => cast(s.a, C));
        check(`${C} [Duel seated]: the chosen creature of theirs leaves before the spell resolves: it does nothing (608.2b), your creatures are not damaged`, removed && X.inGy(s.a, C) && dmg(nm(s.b, 'Wurmcoil Engine')) === 0 && s.a.battlefield.every(q => dmg(q) === 0)); }
      { const s = duel(); board(s.a, s.b, C); s.b.battlefield.length = 0; cast(s.a, C);
        check(`${C} [Duel auto a]: the opponent has no creature: no target, no damage to your own creatures`, s.a.battlefield.every(q => dmg(q) === 0)); }
      { const gs = pod(); podBoard(gs, C); gs.slice(1).forEach(o => { o.battlefield = o.battlefield.filter(q => !X.isC(q)); }); putOn(gs[2], 'Serra Angel'); cast(gs[0], C);
        check(`${C} [Pod]: only the farthest opponent (seat 2) has a creature: your Angel and Elves kill it there`, !nm(gs[2], 'Serra Angel') && gs.slice(0, 1).every(x => x.battlefield.every(q => dmg(q) === 0))); }
    });
  }
  { const C = "Crystalline Entity";
    T(`${C} extra`, () => {
      { const s = duel(); board(s.a, s.b, C); putOn(s.a, C);
        check(`${C} [Duel auto a]: put onto the battlefield (not cast): "if you cast it" is false, nothing is destroyed`, !!nm(s.a, 'Llanowar Elves') && !!nm(s.b, 'Serra Angel') && !!nm(s.b, 'Wurmcoil Engine')); }
    });
  }
  { const C = "Plasma Cascade";
    T(`${C} extra`, () => {
      { const s = duel(); board(s.a, s.b, C); const lib = s.a.library.length; X.seated(s.a, (d, q) => { if (d.kind === 'discard') return null; }, () => cast(s.a, C));
        check(`${C} [Duel seated]: declining the discard draws nothing (the draw is only "if you do"): Memnite stays in hand, Sol Ring stays in the library`, s.a.hand.some(i => i.card.name === 'Memnite') && !s.a.hand.some(i => i.card.name === 'Sol Ring') && s.a.library.length === lib && X.inGy(s.a, C)); }
      { const s = duel(); board(s.a, s.b, C); s.a.hand.length = 0; const lib = s.a.library.length; cast(s.a, C);
        check(`${C} [Duel auto a]: with no card in hand there is nothing to discard and nothing is drawn`, s.a.library.length === lib && !s.a.hand.length && X.inGy(s.a, C)); }
    });
  }
  { const C = "Dr. Leonard \"Bones\" McCoy";
    T(`${C} extra`, () => {
      { const s = duel(); board(s.a, s.b, C); let names = null; X.seated(s.a, (d, q) => { if (d.kind === 'target' && !names) names = (d.options || []).map(o => o.card.name); }, () => cast(s.a, C));
        check(`${C} [Duel seated]: the graveyard sheet lists the non-Doctor permanent cards (Memnite, Sol Ring) and never the Doctor (Phlox)`, !!names && names.length === 2 && !names.includes('Phlox, Unorthodox Doctor'), String(names)); }
      { const s = duel(); board(s.a, s.b, C); s.a.graveyard.length = 0; s.a.graveyard.push(X.inst(s.a, 'Phlox, Unorthodox Doctor')); cast(s.a, C);
        check(`${C} [Duel auto a]: only a Doctor in the graveyard: no legal target, nothing returns`, !s.a.hand.length && s.a.graveyard.some(i => i.card.name === 'Phlox, Unorthodox Doctor') && !!nm(s.a, C)); }
    });
  }
}
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
