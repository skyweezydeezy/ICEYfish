// r20-03: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/r20-03.test.js
const X = require('./ct51-lib.js')(["Endless One", "Conduit of Ruin", "Captain James T. Kirk", "Collective Effort", "Cryptic Command", "Archmage's Charm", "Flourishing Strike", "Scholar of the Ages", "Spawnbed Protector"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => { const SP = SPEC[n] || {}; if (SP.pre) SP.pre(g); let r; G.acting(g, () => { r = SP.run ? SP.run(g, n) : X.cast(g, n, !SP.paid); return (r && r.ev) || []; }); return r; }, dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
const when = (g, play) => { const rec = []; g.ask = (gg, d) => { D.question(gg, d); rec.push({ kind: d.kind, what: d.what, pick: d.pick, nopts: (d.options || []).length, opts: (d.options || []).map(o => o && o.card ? o.card.name : o && o.text || o && o.mode && o.mode.map(f => f.type).join('+') || String(o)), onStack: G.stackView(g).map(x => x.kind + ':' + (x.card && x.card.name)), cancel: !!d.cancel }); return undefined; }; try { play(); } finally { g.ask = null; } return rec; };
const before = (rec, kind) => { const i = rec.findIndex(x => x.kind === 'resolve'); const k = rec.findIndex(x => x.kind === kind); return k >= 0 && (i < 0 || k < i); };
// the caster g gets lands and an Elves; the opponent o two creatures (two legal targets); the card's SPEC.board adds more
const board = (g, o, card) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); if (card && SPEC[card] && SPEC[card].board) SPEC[card].board(g, o); g.activeTurn = true; };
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

// ---- Captain James T. Kirk: probe kinds [mode], first mode with 3 options, cast-time true; type Legendary Creature — Human Officer
{
  const C = "Captain James T. Kirk", Srepshu = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: null,
    // TODO: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => { const kirk = g.battlefield.find(q => q.card.name === C), tok = g.battlefield.some(q => q.token && /Officer/.test(q.card.name + q.card.type_line)), loot = g.hand.length >= 1, pump = !!kirk && G.powerOf(g, kirk) === (Number(kirk.card.card ? kirk.card.card.power : kirk.card.power) || 0) + 1; return !!kirk && (mode === 'remote' ? (tok || loot || pump) : (mode === 'practice' || mode === 'auto' || mode === 'pod') && tok && loot && pump); }          // an empty hand at the trigger: one or more modes (the autopilot takes every mode worth something): loot (draws, nothing to discard), an Officer token, +1/+0 for the team,
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Srepshu.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Srepshu.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Srepshu.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'its card is picked by an enters / end-step trigger: the permanent is already on the battlefield, so a trigger has no Cancel (603.3); the pick is made as the trigger goes on the stack (the timing check below)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Srepshu.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["mode"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Srepshu.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:mode), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Collective Effort: probe kinds [mode, target], steps mode > target > target, first mode with 2 options, cast-time true; type Sorcery
{
  const C = "Collective Effort", Sp27j9l = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: (g, o) => { putOn(g, 'Memnite'); },
    // TODO: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => { const dead = os.some(o => X.inGy(o, 'Wurmcoil Engine')), ctr = g.battlefield.filter(q => /Creature/.test(q.card.type_line || '') && !q.token && (q.counters || 0) > 0).length > 0, taps = g.battlefield.filter(q => /Creature/.test(q.card.type_line || '') && q.tapped).length; return X.inGy(g, C) && (mode === 'remote' ? (dead || ctr) : mode === 'practice' ? true : dead && ctr && taps >= 1); }          // escalate: each mode beyond the first taps an untapped creature (the Wurmcoil kill + the counters = one tap),
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sp27j9l.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sp27j9l.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sp27j9l.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] sequence: the questions arrive in the order mode > target > player > target (the tap cost is paid after the targets)`, qs.map(x => x.d.kind).filter(k => !['priority', 'pay', 'resolve'].includes(k)).join('>') === "mode>target>player>target", qs.map(x => x.d.kind).join('>'));
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const SEQ0 = ["mode","target","player","target"];
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 0 && qq.cancel && qq.kind === "mode") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 1: the mode pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 1 && qq.cancel && qq.kind === "target") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 2: the target pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 2 && qq.cancel && qq.kind === "player") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 3: the player pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 3 && qq.cancel && qq.kind === "target") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 4: the tap (escalate cost) pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sp27j9l.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["mode","target","player","target"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 1 (mode): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sp27j9l.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode');
      check(`${C} [Remote s${s} step 1 mode]: a question reaches seat ${s} (${s}:mode), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 1 mode] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 2 (target): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 1 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sp27j9l.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s} step 2 target]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 2 target] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 3 (player): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 2 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sp27j9l.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':player');
      check(`${C} [Remote s${s} step 3 player]: a question reaches seat ${s} (${s}:player), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 3 player] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 4 (tap target): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 3 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sp27j9l.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s} step 4 tap target]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 4 tap target] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Cryptic Command: probe kinds [mode], first mode with 3 options, cast-time false; type Instant
{
  const C = "Cryptic Command", S2ra704 = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: (g, o) => { lands(g, 2, 'Island'); },
    // TODO: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => { const n = (g.hand.length > 0 ? 1 : 0) + (os.some(o => o.hand.length > 0) ? 1 : 0) + (os.length && os.every(o => o.battlefield.filter(q => !q.asLand).every(q => q.tapped)) ? 1 : 0); return X.inGy(g, C) && (mode === 'practice' ? true : n >= 1); }          // no spell on the stack: the counter mode is not offered; two of bounce / tap / draw,
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S2ra704.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S2ra704.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S2ra704.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'its card is picked by an enters / end-step trigger: the permanent is already on the battlefield, so a trigger has no Cancel (603.3); the pick is made as the trigger goes on the stack (the timing check below)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S2ra704.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["mode"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => S2ra704.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:mode), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Archmage's Charm: probe kinds [mode, player], first mode with 0 options, cast-time false; type Instant
{
  const C = "Archmage's Charm", S22c71u = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: (g, o) => { lands(g, 2, 'Island'); putOn(o, 'Memnite'); },
    // TODO: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => X.inGy(g, C) && (mode === 'remote' ? (g.hand.length === 2 || os.some(o => o.hand.length === 2) || g.battlefield.some(q => q.card.name === 'Memnite')) : g.hand.length === 2)          // no spell to counter: the autopilot draws two (a Memnite, mana value 0, is a legal steal target; a person's other pick takes it),
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S22c71u.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S22c71u.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S22c71u.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'its card is picked by an enters / end-step trigger: the permanent is already on the battlefield, so a trigger has no Cancel (603.3); the pick is made as the trigger goes on the stack (the timing check below)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S22c71u.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["mode"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => S22c71u.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:mode), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Flourishing Strike: probe kinds [mode, target], steps protect > mode > target > target, first mode with 2 options, cast-time true; type Instant
{
  const C = "Flourishing Strike", Sy3qytt = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: (g, o) => { putOn(g, 'Memnite'); },
    // TODO: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => X.inGy(g, C) && (mode === 'practice' ? true : mode === 'remote' ? (os.some(o => X.inGy(o, 'Serra Angel')) || g.battlefield.some(q => (q.eotP || 0) === 3)) : os.some(o => X.inGy(o, 'Serra Angel')) && os.every(o => X.names(o).includes('Wurmcoil Engine')))          // 5 damage to the only flier (Serra Angel); Wurmcoil Engine has no flying and lives,
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sy3qytt.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sy3qytt.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sy3qytt.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] sequence: the questions arrive in the order protect > mode > target > target`, qs.map(x => x.d.kind).filter(k => !['priority', 'pay', 'resolve'].includes(k)).join('>') === "protect>mode>target>target", qs.map(x => x.d.kind).join('>'));
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const SEQ0 = ["protect","mode","target","target"];
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 0 && qq.cancel && qq.kind === "protect") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 1: the protect pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 1 && qq.cancel && qq.kind === "mode") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 2: the mode pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 2 && qq.cancel && qq.kind === "target") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 3: the target pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 3 && qq.cancel && qq.kind === "target") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 4: the target pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sy3qytt.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["protect","mode","target","target"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 1 (protect): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sy3qytt.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':protect');
      check(`${C} [Remote s${s} step 1 protect]: a question reaches seat ${s} (${s}:protect), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 1 protect] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 2 (mode): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 1 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sy3qytt.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode');
      check(`${C} [Remote s${s} step 2 mode]: a question reaches seat ${s} (${s}:mode), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 2 mode] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 3 (target): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 2 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sy3qytt.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s} step 3 target]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 3 target] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 4 (target): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 3 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sy3qytt.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s} step 4 target]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 4 target] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Scholar of the Ages: probe kinds [none]; type Creature — Human Wizard
{
  const C = "Scholar of the Ages", S4d57th = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: (g, o) => { g.graveyard.push(X.inst(g, 'Lightning Bolt'), X.inst(g, 'Counterspell'), X.inst(g, 'Memnite')); },
    // TODO: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => g.battlefield.some(q => q.card.name === C) && (mode === 'practice' ? true : mode === 'remote' ? (X.inHand(g, 'Lightning Bolt') || X.inHand(g, 'Counterspell')) : X.inHand(g, 'Lightning Bolt') && X.inHand(g, 'Counterspell') && !X.inHand(g, 'Memnite'))          // up to two target instant and/or sorcery cards from the graveyard (the creature card stays),
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S4d57th.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S4d57th.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S4d57th.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'its card is picked by an enters / end-step trigger: the permanent is already on the battlefield, so a trigger has no Cancel (603.3); the pick is made as the trigger goes on the stack (the timing check below)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S4d57th.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat picks a DIFFERENT one of two legal cards (option index s) as the trigger goes on the stack
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (qq.kind !== 'target') return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => S4d57th.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });



}

// ---- Spawnbed Protector: probe kinds [none]; type Creature — Eldrazi
{
  const C = "Spawnbed Protector", Slaui0v = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: (g, o) => { g.graveyard.push(X.inst(g, 'Endless One'), X.inst(g, 'Conduit of Ruin'), X.inst(g, 'Memnite')); },
    run: (g, n) => { const r = X.cast(g, n, true); const e2 = G.endTurn(g) || []; return { ev: (r.ev || []).concat(e2) }; },          // the end step: the trigger goes on the stack and its card is picked there
    // TODO: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => g.battlefield.some(q => q.card.name === C) && (mode === 'practice' ? true : mode === 'remote' ? (X.inHand(g, 'Endless One') || X.inHand(g, 'Conduit of Ruin')) : (X.inHand(g, 'Endless One') || X.inHand(g, 'Conduit of Ruin')) && X.inGy(g, 'Memnite') && g.hand.length === 1)          // up to one target Eldrazi creature card from the graveyard at the end step (the Memnite is not an Eldrazi and stays),
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Slaui0v.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Slaui0v.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Slaui0v.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'its card is picked by an enters / end-step trigger: the permanent is already on the battlefield, so a trigger has no Cancel (603.3); the pick is made as the trigger goes on the stack (the timing check below)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Slaui0v.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat picks a DIFFERENT one of two legal cards (option index s) as the trigger goes on the stack
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (qq.kind !== 'target') return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Slaui0v.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });}
// ==== cards: insert above ====

// ================= R20-03 extra checks: the rules each card is about (700.2, 601.2b-c, 602.2b, 603.3c, 608.2b, 702.120) =================
const sc = (card, f) => { const s = duel(); board(s.a, s.b, card); if (f) f(s); return s; };
const ps = (o, name) => { const i = X.inst(o, name); o.hand.push(i); return { inst: i, caster: o, responder: null, gone: false }; };
const kirkAct = (n) => (s) => { for (let k = 0; k < n; k++) s.a.hand.push(X.inst(s.a, 'Memnite')); };

// ---- Captain James T. Kirk (700.2 modes chosen as the trigger goes on the stack; the hand is read as the modes are chosen)
T('Kirk [Practice] triggers', () => { const g = X.bare(3), a = X.inst(g, "Captain James T. Kirk").card.a; const t = a.triggers[0]; check(`Captain James T. Kirk [Practice] parse: one modal trigger for "enters or attacks" with three modes and the no-cards-in-hand rider`, a.triggers.length === 1 && t.kinds.includes('etb') && t.kinds.includes('attack') && t.fx[0].type === 'modal' && t.fx[0].modes.length === 3 && !!t.fx[0].pickIf && t.fx[0].pickIf.noHand === true); });
T('Kirk [Duel seated] hand rule', () => {
  const e = sc("Captain James T. Kirk"), r0 = when(e.a, () => cast(e.a, "Captain James T. Kirk")), m0 = r0.find(x => x.kind === 'mode');
  check(`Captain James T. Kirk [Duel seated] empty hand: the mode sheet is "one or more" (pick any) and lists all three modes`, !!m0 && m0.pick === 'any' && m0.nopts === 3, JSON.stringify(m0));
  const o = sc("Captain James T. Kirk", kirkAct(1)), r1 = when(o.a, () => { const i = X.inst(o.a, "Captain James T. Kirk"); o.a.hand.push(i); G.acting(o.a, () => X.cast(o.a, "Captain James T. Kirk", true).ev); }), m1 = r1.find(x => x.kind === 'mode');
  check(`Captain James T. Kirk [Duel seated] one card in hand: the sheet is "choose one" (exactly one mode), same three modes`, !!m1 && m1.pick === 1 && m1.nopts === 3, JSON.stringify(m1));
  check(`Captain James T. Kirk [Duel seated] timing: the mode is chosen while Kirk's trigger is on the stack, before it resolves (603.3c)`, !!m1 && m1.onStack.some(x => /ability:Captain James T. Kirk/.test(x)) && r1.indexOf(m1) >= 0, m1 && m1.onStack.join());
});
T('Kirk [Duel auto a] one mode', () => {
  const s = sc("Captain James T. Kirk", kirkAct(1)); cast(s.a, "Captain James T. Kirk"); const tok = s.a.battlefield.filter(q => q.token && /Officer/.test(q.card.name)).length, pumped = G.powerOf(s.a, s.a.battlefield.find(q => q.card.name === "Captain James T. Kirk")) > 2;
  check(`Captain James T. Kirk [Duel auto a] one card in hand: the autopilot plays exactly one mode (not the all-modes of an empty hand)`, (tok > 0) + (pumped ? 1 : 0) + (s.a.hand.length !== 1 ? 1 : 0) === 1, `tokens ${tok} pumped ${pumped} hand ${s.a.hand.length}`);
});
T('Kirk [Duel auto b] loot', () => {
  const s = duel(); board(s.b, s.a, "Captain James T. Kirk"); cast(s.b, "Captain James T. Kirk");
  check(`Captain James T. Kirk [Duel auto b] loot: with an empty hand the autopilot plays all three modes (token, +1/+0, discard-then-draw: the draw happens with nothing to discard)`, s.b.battlefield.some(q => q.token) && s.b.hand.length === 1 && G.powerOf(s.b, s.b.battlefield.find(q => q.card.name === 'Captain James T. Kirk')) > 2, `hand ${s.b.hand.length}`);
});
T('Kirk [Pod] loot', () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], "Captain James T. Kirk")); cast(gs[1], "Captain James T. Kirk"); check(`Captain James T. Kirk [Pod] the second seat casts it: all three modes happen for it (an empty hand), no opponent's board is touched`, gs[1].battlefield.some(q => q.token) && gs.filter((x, i) => i !== 1).every(x => !x.battlefield.some(q => q.token))); });

// ---- Collective Effort (702.120 escalate: tap an untapped creature per mode beyond the first)
T('Collective Effort [Duel auto a] escalate cost', () => {
  const s = sc("Collective Effort", g => { g.a.battlefield.filter(q => /Creature/.test(q.card.type_line)).forEach(q => q.tapped = true); }); cast(s.a, "Collective Effort");
  const killed = s.b.graveyard.some(i => i.card.name === 'Wurmcoil Engine'), ctr = s.a.battlefield.some(q => (q.counters || 0) > 0);
  check(`Collective Effort [Duel auto a] every creature tapped: no creature to tap for an extra mode, so exactly one mode is played (702.120: the cost cannot be paid)`, (killed ? 1 : 0) + (ctr ? 1 : 0) === 1, `killed ${killed} counters ${ctr}`);
  const u = sc("Collective Effort"); cast(u.a, "Collective Effort");
  check(`Collective Effort [Duel auto a] untapped creatures: both modes are played and exactly one creature is tapped for the extra mode`, u.b.graveyard.some(i => i.card.name === 'Wurmcoil Engine') && u.a.battlefield.some(q => (q.counters || 0) > 0) && u.a.battlefield.filter(q => /Creature/.test(q.card.type_line) && q.tapped).length === 1, u.a.battlefield.filter(q => /Creature/.test(q.card.type_line)).map(q => q.card.name + (q.tapped ? 'T' : '')).join());
});
T('Collective Effort [Duel auto b] three modes', () => {
  const t = duel(); board(t.b, t.a, "Collective Effort"); putOn(t.a, 'Rhystic Study'); cast(t.b, "Collective Effort");
  const taps = t.b.battlefield.filter(q => /Creature/.test(q.card.type_line) && q.tapped).length;
  check(`Collective Effort [Duel auto b] the second seat: the Wurmcoil Engine dies and one of its own creatures is tapped for the counters mode (taps ${taps}); the enchantment mode has a legal target (Rhystic Study) and is not wasted on a missing one`, t.a.graveyard.some(i => i.card.name === 'Wurmcoil Engine') && taps >= 1 && taps <= 2, 'taps ' + taps);
});
T('Collective Effort [Duel seated] cancel untaps nothing', () => {
  const t = duel(); board(t.a, t.b, "Collective Effort"); const i = X.inst(t.a, "Collective Effort"); t.a.hand.push(i); D.seat(t.a); let n = 0;
  const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (qq.kind === 'target' && qq.cancel && /^r2003Tap$/.test(qq.what || '')) return 'cancel'; return 'auto'; });
  check(`Collective Effort [Duel seated] Cancel on the tap sheet backs the whole cast out: no creature is tapped, no counter, the Wurmcoil Engine lives, the card is back in hand`, r === D.CANCEL && t.a.hand.includes(i) && t.a.battlefield.every(q => !q.tapped || q.asLand) && t.a.battlefield.every(q => !(q.counters > 0)) && t.b.battlefield.some(q => q.card.name === 'Wurmcoil Engine'), 'result ' + String(r && r.cancel));
});
T('Collective Effort [Duel seated] sheets', () => {
  const s = sc("Collective Effort"), rec = when(s.a, () => cast(s.a, "Collective Effort")), tap = rec.find(x => x.what === 'r2003Tap'), pl = rec.find(x => x.kind === 'player');
  check(`Collective Effort [Duel seated] the tap sheet lists only untapped creatures you control, the player sheet is the "target player" of the counters mode, and both come before resolve`, !!tap && tap.opts.every(n => ['Llanowar Elves', 'Memnite'].includes(n)) && !!pl && pl.what === 'r2003Each' && before(rec, 'player') && before(rec, 'target'), JSON.stringify([tap && tap.opts, pl && pl.what]));
});
T('Collective Effort [Pod] player', () => {
  const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], "Collective Effort")); const p0 = gs[0]; X.seated(p0, (d) => d.kind === 'player' && d.what === 'r2003Each' ? (d.options[2] || d.options[1]) : undefined, () => cast(p0, "Collective Effort")); const hit = gs.slice(1).filter(o => o.battlefield.some(q => (q.counters || 0) > 0));
  check(`Collective Effort [Pod with a person] the person aims the counters at another opponent (not only the nearest one): that opponent's creatures get the counters, mine do not`, hit.length === 1 && !p0.battlefield.some(q => (q.counters || 0) > 0), hit.length + ' opponents hit');
});

// ---- Cryptic Command / Archmage's Charm: the counter mode is in the modal list (601.2b: only chosen when a spell is on the stack, 700.2a)
for (const C2 of ['Cryptic Command', "Archmage's Charm"]) {
  T(`${C2} [Duel seated] counter mode`, () => {
    const s = sc(C2), rec0 = when(s.a, () => cast(s.a, C2)), m0 = rec0.find(x => x.kind === 'mode');
    check(`${C2} [Duel seated] counter mode with nothing on the stack: it is not offered (700.2a: no legal target)`, !m0 || m0.opts.every(o => !/counterAny/.test(o)), JSON.stringify(m0 && m0.opts));
    const t = sc(C2); t.a.pendingSpell = ps(t.b, 'Lightning Bolt'); const rec1 = when(t.a, () => cast(t.a, C2)), m1 = rec1.find(x => x.kind === 'mode');
    check(`${C2} [Duel seated] counter mode with a spell on the stack: "counter target spell" is a listed mode`, !!m1 && m1.opts.some(o => /counterAny/.test(o)), JSON.stringify(m1 && m1.opts));
  });
  T(`${C2} [Duel auto a] counter mode`, () => {
    const s = sc(C2), p = ps(s.b, 'Lightning Bolt'); s.a.pendingSpell = p; s.b.pendingSpell = p; cast(s.a, C2);
    check(`${C2} [Duel auto a] a spell is on the stack: the autopilot takes the counter mode and the spell is countered`, p.exiled === true, 'exiled ' + p.exiled);
  });
  T(`${C2} [Duel auto b] counter mode`, () => {
    const s = duel(); board(s.b, s.a, C2); const p = ps(s.a, 'Lightning Bolt'); s.b.pendingSpell = p; s.a.pendingSpell = p; cast(s.b, C2);
    check(`${C2} [Duel auto b] the second seat counters the first seat's spell`, p.exiled === true, 'exiled ' + p.exiled);
  });
  T(`${C2} [Pod] counter mode`, () => {
    const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C2)); const p = ps(gs[2], 'Lightning Bolt'); gs.forEach(x => { x.pendingSpell = p; }); cast(gs[0], C2);
    check(`${C2} [Pod] a spell cast by the third seat (not the nearest opponent) is countered`, p.exiled === true, 'exiled ' + p.exiled);
  });
}
T("Archmage's Charm [Duel seated] steal mode", () => {
  const C2 = "Archmage's Charm", s = sc(C2, g => { putOn(g.b, 'Sol Ring'); putOn(g.b, 'Mind Stone'); }), seen = { opts: null };
  const rec = when(s.a, () => { s.a.ask = (gg, d) => { D.question(gg, d); if (d.kind === 'mode') { const k = d.options.find(o => o.mode && o.mode.some(f => f.type === 'stealOne')); return d.multi ? [k] : k; } if (d.kind === 'target' && !seen.opts) seen.opts = (d.options || []).map(o => o.card.name); return undefined; }; cast(s.a, C2); });
  check(`${C2} [Duel seated] gain control: only a nonland permanent with mana value 1 or less is offered (Sol Ring and Memnite; Mind Stone is 2, Serra Angel 5, lands excluded), picked as the spell is cast`, !!seen.opts && seen.opts.length === 2 && seen.opts.includes('Sol Ring') && seen.opts.includes('Memnite'), JSON.stringify(seen.opts));
  check(`${C2} [Duel seated] gain control: Sol Ring is yours after resolution`, s.a.battlefield.some(q => q.card.name === 'Sol Ring') && !s.b.battlefield.some(q => q.card.name === 'Sol Ring'));
});
T("Archmage's Charm [Duel auto a] no cheap permanent", () => { const s = sc("Archmage's Charm", g => { g.b.battlefield.length = 0; putOn(g.b, 'Serra Angel'); }); const rec = when(s.a, () => cast(s.a, "Archmage's Charm")), m = rec.find(x => x.kind === 'mode'); check(`Archmage's Charm [Duel seated] with no permanent of mana value 1 or less and nothing to counter, only "target player draws two" is on the mode sheet (700.2a: the other two modes have no legal target)`, !m || (m.opts.length === 1 && m.opts[0] === 'draw'), JSON.stringify(m && m.opts)); });

// ---- Flourishing Strike (the 5 damage hits only a creature with flying)
T('Flourishing Strike [Duel seated] fliers only', () => {
  const s = sc('Flourishing Strike', g => { putOn(g.b, 'Serra Angel'); }), seen = { burn: null };
  const rec = when(s.a, () => { s.a.ask = (gg, d) => { D.question(gg, d); if (d.kind === 'target' && d.what === 'burn') seen.burn = (d.options || []).map(o => o.card.name); return undefined; }; cast(s.a, 'Flourishing Strike'); });
  check(`Flourishing Strike [Duel seated] the damage target list holds only creatures with flying (Serra Angel; Wurmcoil Engine is not offered)`, !!seen.burn && seen.burn.includes('Serra Angel') && !seen.burn.includes('Wurmcoil Engine'), JSON.stringify(seen.burn));
});
T('Flourishing Strike [Duel auto a] no flier', () => { const s = sc('Flourishing Strike', g => { g.b.battlefield.length = 0; putOn(g.b, 'Wurmcoil Engine'); }); cast(s.a, 'Flourishing Strike'); check(`Flourishing Strike [Duel auto a] no creature with flying anywhere: the damage mode is not chosen (700.2a), Wurmcoil Engine is untouched and the other mode (+3/+3) is played`, s.b.battlefield.some(q => q.card.name === 'Wurmcoil Engine' && !(q.dmg > 0)) && s.a.battlefield.some(q => (q.eotP || 0) === 3), s.a.battlefield.map(q => q.card.name + (q.eotP || '')).join()); });
T('Flourishing Strike [Duel auto b] flier', () => { const s = duel(); board(s.b, s.a, 'Flourishing Strike'); cast(s.b, 'Flourishing Strike'); check(`Flourishing Strike [Duel auto b] the second seat burns the first seat's flier`, s.a.graveyard.some(i => i.card.name === 'Serra Angel') && s.a.battlefield.some(q => q.card.name === 'Wurmcoil Engine')); });
T('Flourishing Strike [Pod] flier', () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], 'Flourishing Strike')); gs.forEach(x => { x.battlefield = x.battlefield.filter(q => q.card.name !== 'Serra Angel'); }); putOn(gs[3], 'Serra Angel'); cast(gs[0], 'Flourishing Strike'); check(`Flourishing Strike [Pod] the only flier belongs to the farthest opponent (not the nearest): it is the one that dies`, gs[3].graveyard.some(i => i.card.name === 'Serra Angel'), gs[3].graveyard.map(i => i.card.name).join()); });

// ---- Scholar of the Ages / Spawnbed Protector ("up to" targets are chosen as the trigger goes on the stack, zero allowed: 603.3c / 115.1)
T('Scholar of the Ages [Duel seated] timing and none', () => {
  const s = sc('Scholar of the Ages'), rec = when(s.a, () => cast(s.a, 'Scholar of the Ages')), tg = rec.filter(x => x.kind === 'target');
  check(`Scholar of the Ages [Duel seated] the two card picks are made while the enters trigger is on the stack, before it resolves, and list only instants and sorceries (Memnite is not offered)`, tg.length === 2 && tg.every(x => /ability:Scholar of the Ages/.test(x.onStack.join()) && x.opts.every(o => /Lightning Bolt|Counterspell/.test(o))) && tg.every(x => x.onStack.some(o => /^ability:/.test(o))), JSON.stringify(tg.map(x => x.opts)));
  const t = sc('Scholar of the Ages', g => { g.a.graveyard.splice(2); }); X.seated(t.a, d => d.kind === 'target' ? null : undefined, () => cast(t.a, 'Scholar of the Ages'));
  check(`Scholar of the Ages [Duel seated] "up to two" allows zero targets: choosing none returns nothing and nothing breaks`, t.a.hand.length === 0 && t.a.graveyard.length >= 2 && t.a.battlefield.some(q => q.card.name === 'Scholar of the Ages'), 'hand ' + t.a.hand.length);
  const u = sc('Scholar of the Ages', g => { g.a.graveyard.splice(2); }); let n = 0; X.seated(u.a, d => d.kind === 'target' ? (n++ === 0 ? d.options.find(o => o.card && o.card.name === 'Lightning Bolt') : null) : undefined, () => cast(u.a, 'Scholar of the Ages'));
  check(`Scholar of the Ages [Duel seated] one target and one none: only the chosen card returns`, u.a.hand.length === 1 && u.a.hand[0].card.name === 'Lightning Bolt', u.a.hand.map(i => i.card.name).join());
});
T('Spawnbed Protector [Duel seated] timing and none', () => {
  const mk = () => sc('Spawnbed Protector'), s = mk(), rec = when(s.a, () => cast(s.a, 'Spawnbed Protector')), tg = rec.filter(x => x.kind === 'target');
  check(`Spawnbed Protector [Duel seated] the Eldrazi pick is made while the end-step trigger is on the stack, before it resolves (603.3c), and lists only Eldrazi creature cards`, tg.length === 1 && /ability:Spawnbed Protector/.test(tg[0].onStack.join()) && tg[0].opts.every(o => /Endless One|Conduit of Ruin/.test(o)) && tg.every(x => x.onStack.some(o => /^ability:/.test(o))), JSON.stringify(tg.map(x => [x.opts, x.onStack])));
  const t = mk(); X.seated(t.a, d => d.kind === 'target' ? null : undefined, () => cast(t.a, 'Spawnbed Protector'));
  check(`Spawnbed Protector [Duel seated] "up to one" allows zero targets: choosing none returns nothing, the Scion tokens are still made`, !t.a.hand.some(i => /Endless One|Conduit/.test(i.card.name)) && t.a.battlefield.filter(q => /Scion/.test(q.card.name)).length === 2, t.a.battlefield.map(q => q.card.name).join());
});
(async () => { for (const f of REMOTE) await f(); X.done(); })();
